// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Verifica la preparación cromática del destino de escena y su integración con el compositor y PSX.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeRender, profileSupportsColorGrading } from '../engine/runtime/render/config.js'

const source = readFileSync(new URL('../engine/runtime/render/look.js',import.meta.url),'utf8')
const start = source.indexOf('export class LookPipeline')
const Look = new Function('OutputPass', 'TexturePass', 'profileSupportsColorGrading', 'ShaderPass', 'GradeShader', `return (${source.slice(start).replace('export class LookPipeline','class LookPipeline')})`)(class {}, class {}, profileSupportsColorGrading, class { constructor(shader) { this.shader = shader } }, {})
const linearToSRGB = c => c <= .0031308 ? 12.92*c : 1.055*c**(1/2.4)-.055
function harness({target=null, linear=[.0168,.0307,.0666],alpha=.7}={}) {
  const calls=[]
  let current=target,clear=linear.map(c=>current?c:linearToSRGB(c)),opacity=alpha
  const renderer={
    getRenderTarget:()=>current,
    getClearColor(out){out.value=[...linear];return out},
    getClearAlpha:()=>opacity,
    setRenderTarget(next){calls.push(['bind',next]);current=next},
    setClearColor(color,a){calls.push(['clearColor',current]);clear=color.value.map(c=>current?c:linearToSRGB(c));opacity=a},
    clear(){calls.push(['clear',current,[...clear],opacity])},
  }
  const look=Object.create(Look.prototype)
  look._clearColor={value:[]}
  look.pipeline={renderer,perf:{wrapPass(){},wrapScene(){},time(_name,fn){return fn()}},occlusion:{wrapRenderPass(){}}}
  look.view={}
  look.cfg={look:'clasico'};look.fx=true
  return {look,renderer,calls,linear,alpha}
}

test('La limpieza de pantalla se vuelve lineal después de enlazar un target',()=>{
  const {look,renderer,calls,linear,alpha}=harness(),target={}
  look._prepareSceneTarget(renderer,target);renderer.clear()
  assert.deepEqual(calls,[['bind',target],['clearColor',target],['clear',target,linear,alpha]])
})
test('El destino de pantalla recupera la codificación sRGB y conserva alpha',()=>{
  const target={}, {look,renderer,calls,linear,alpha}=harness({target})
  look._prepareSceneTarget(renderer,null);renderer.clear()
  assert.deepEqual(calls,[['bind',null],['clearColor',null],['clear',null,linear.map(linearToSRGB),alpha]])
})
test('Un destino ya enlazado refresca el color sin volver a enlazar',()=>{
  const target={}, {look,renderer,calls}=harness({target})
  look._prepareSceneTarget(renderer,target)
  assert.deepEqual(calls,[['clearColor',target]])
})
test('La envoltura de RenderPass prepara el destino y el color antes de limpiar',()=>{
  const {look,renderer,calls,linear,alpha}=harness(),target={}
  const pass={constructor:{name:'RenderPass'},renderToScreen:false,render(r,_w,read){assert.equal(r.getRenderTarget(),read);r.clear()}}
  look.renderPass=pass
  look._names(new Map([[{passes:[pass]},new Map([[pass,'Escena']])]]))
  pass.render(renderer,{},target)
  assert.deepEqual(calls,[['bind',target],['clearColor',target],['clear',target,linear,alpha]])
  pass.renderToScreen=true;pass.render=(r)=>r.clear()
  // Se prueba la ruta de pantalla con una nueva envoltura del mismo mecanismo.
  look._names(new Map([[{passes:[pass]},new Map([[pass,'Escena']])]]))
  pass.render(renderer,{},target)
  assert.deepEqual(calls.slice(-3),[['bind',null],['clearColor',null],['clear',null,linear.map(linearToSRGB),alpha]])
})
test('La ruta PSX directa prepara el destino antes de clear y conserva OutputPass',()=>{
  const render=source.slice(source.indexOf('  render(time = 0)'),source.indexOf('  _renderSplit()'))
  assert.match(render,/this\._prepareSceneTarget\(r, this\.psxTarget\)\s+r\.clear\(\)/)
  assert.match(render,/this\.psxOutput\.render\(r, null, this\.psxTarget\)/)
  assert.match(render,/this\.psxCopy\.render\(r, null, this\.composer\.readBuffer\)/)
  assert.match(source,/get usesComposer\(\) \{ return this\.active \|\| this\.split \|\| this\.outlineEnabled \}/)
})


test('El perfil de calidad normalizado conserva gradación solo en Medio y Alto', () => {
  const base = normalizeRender({look:'realista',profile:'medio',temperature:.15,saturation:1.4,liftX:.3,exposure:1.25,tonemap:'lineal'})
  for (const profile of ['bajo','medio','alto']) {
    const config = normalizeRender({...base,profile})
    assert.equal(profileSupportsColorGrading(config.profile), profile !== 'bajo')
    assert.deepEqual({...config,profile:'medio'},base)
  }
})
test('La construcción real de gradación respeta calidad y efectos deshabilitados', () => {
  for (const profile of ['bajo','medio','alto']) for (const fx of [true,false]) {
    const {look} = harness()
    look.cfg = normalizeRender({look:'realista',profile}); look.fx = fx
    const passes = []
    look._addGrade({addPass: pass => passes.push(pass)})
    assert.equal(passes.length, Number(fx && profile !== 'bajo'))
    if (passes.length) assert.equal(look.grade, passes[0])
    else assert.equal(look.grade, undefined)
  }
})
