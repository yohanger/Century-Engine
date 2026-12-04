// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Verifica las operaciones editoriales y la persistencia de grafos de animación.
import test from 'node:test'
import assert from 'node:assert/strict'
import { newBlendTree, newBlendNode, normalizeBlendTree, compileBlendExpression, blendTransitionExpression, blendTransitionConditions, blendExpressionHasDuplicates, setBlendTransitionExpression } from '../engine/runtime/anim/blend-tree.js'
import { graphRect, intersectsGraphRect, graphBounds, selectGraphIds, selectedGraphBoxes, translatedGraphPositions, arrangeGraphBoxes, reconnectStateTransition, reconnectGraphWire, duplicateGraphSelection, deleteGraphSelection, graphClipboard, pasteGraphClipboard, applyGraphPositions, graphShortcut, blendTreeEvaluationKey } from '../apps/authoring/anim/graph-authoring.js'
import { graphCableGeometry, moveCableBody, moveCableSegment, addCablePoint, fitGraphCamera } from '../apps/authoring/anim/graph-geometry.js'
const box = (id,x,y,width=50,height=40,kind) => ({id,x,y,width,height,kind})
function graph() {
  const g = newBlendTree()
  for (const id of ['a','b','c']) g.nodes.push({...newBlendNode('animation',g.nodes),id,name:id})
  g.nodes.push({...newBlendNode('blend2',g.nodes),id:'mix',name:'Mix',inputs:['a','b']})
  g.nodes[0].inputs[0]='mix'
  g.editor={annotations:[],cables:{a:{type:'elbow',color:'#123456',points:[{x:100,y:80}]}}}
  return normalizeBlendTree(g)
}
function machineGraph() {
  const g=graph(),m={...newBlendNode('stateMachine',g.nodes),id:'fsm',name:'FSM',states:[{id:'idle',name:'Idle',x:0,y:0},{id:'walk',name:'Walk',x:220,y:0},{id:'talk',name:'Talk',x:220,y:110}],initialState:'idle',inputs:['mix','c',null],transitions:[{from:'idle',to:'walk',fade:.3,mode:'atEnd',conditions:[{condition:'speed',threshold:1},{condition:'talking',operator:'==',threshold:true}],style:{type:'elbow',points:[{x:180,y:40}]}}]}
  g.nodes.push(m);g.nodes[0].inputs=['fsm'];g.parameters=[{id:'speed',name:'Speed',type:'number',default:0},{id:'talking',name:'Talking',type:'bool',default:false}]
  return normalizeBlendTree(g)
}
test('rectángulo independiente del sentido del gesto y selección por intersección',()=>{
 const r=graphRect({x:100,y:70},{x:10,y:20});assert.deepEqual(r,{x:10,y:20,width:90,height:50});assert.equal(intersectsGraphRect(box('a',0,0),r),true);assert.equal(intersectsGraphRect(box('b',100,10),r),false)
})
test('selección reemplaza, añade y alterna sin mutar el conjunto inicial',()=>{
 const s=new Set(['a','b']);assert.deepEqual([...selectGraphIds(s,['b','c'],'toggle')],['a','c']);assert.deepEqual([...selectGraphIds(s,['c'],'add')],['a','b','c']);assert.deepEqual([...selectGraphIds(s,['c'])],['c']);assert.deepEqual([...s],['a','b'])
})
test('grupos anidados y miembros seleccionados se desplazan una vez',()=>{
 const list=[box('g',0,0,400,300,'group'),box('h',20,40,180,180,'group'),box('a',30,80),box('b',250,100),box('outside',500,500)];const members=selectedGraphBoxes(list,['g','a']);assert.deepEqual(members.map(b=>b.id),['g','h','a','b']);assert.deepEqual(translatedGraphPositions(members,20,-10).get('a'),{x:50,y:70})
})
test('movimiento colectivo limitado conserva la distancia entre nodos',()=>{
 const m=translatedGraphPositions([box('a',11800,0),box('b',11900,40)],500,12);assert.equal(m.get('b').x,12000);assert.equal(m.get('b').x-m.get('a').x,100);assert.equal(m.get('b').y-m.get('a').y,40)
})
test('alineación y distribución usan los límites reales',()=>{
 const list=[box('a',0,0),box('b',80,90),box('c',300,20)];assert.deepEqual(graphBounds(list),{x:0,y:0,width:350,height:130});const p=arrangeGraphBoxes(list,'distributeX');assert.equal(p.get('b').x,150);assert.equal(arrangeGraphBoxes(list,'horizontal').get('a').y,45)
})
test('reconectar un destino conserva todas las propiedades de transición',()=>{
 const m=machineGraph().nodes.at(-1);const old=structuredClone(m.transitions[0]);reconnectStateTransition(m,0,'to','talk');assert.deepEqual(m.transitions[0],{...old,to:'talk'});reconnectStateTransition(m,0,'from','walk');assert.deepEqual(m.transitions[0],{...old,from:'walk',to:'talk'})
})
test('extremo inválido, circular o duplicado no pierde la transición original',()=>{
 const m=machineGraph().nodes.at(-1);m.transitions.push({...m.transitions[0],to:'talk'});const before=JSON.stringify(m);for(const dest of ['idle','talk','none']){assert.throws(()=>reconnectStateTransition(m,0,'to',dest));assert.equal(JSON.stringify(m),before)}
})
test('reconexión de origen mueve el estilo y conserva puertos ajenos',()=>{
 const g=graph();const style=g.editor.cables.a;reconnectGraphWire(g,{target:'mix',port:0,source:'a'},{target:'mix',port:0,source:'c'});assert.deepEqual(g.nodes.at(-1).inputs,['c','b']);assert.deepEqual(g.editor.cables.c,style);assert.equal(g.editor.cables.a,undefined);assert.doesNotThrow(()=>normalizeBlendTree(g))
})
test('puerto ocupado no reemplaza una conexión existente',()=>{
 const g=graph(),before=JSON.stringify(g);assert.throws(()=>reconnectGraphWire(g,{target:'mix',port:0,source:'a'},{target:'mix',port:1,source:'a'}));assert.equal(JSON.stringify(g),before)
})
test('trayectorias y estilos sobreviven al normalizador productivo',()=>{
 const g=graph(),copy=normalizeBlendTree(JSON.parse(JSON.stringify(g)));assert.deepEqual(copy.editor.cables.a,g.editor.cables.a);const m=machineGraph();assert.deepEqual(normalizeBlendTree(m).nodes.at(-1).transitions[0].style,m.nodes.at(-1).transitions[0].style)
})
test('segmento ortogonal se mueve sin perder sus extremos',()=>{
 const a={x:0,y:0},b={x:200,y:100};const cable=graphCableGeometry(a,b,{type:'elbow'});assert.equal(cable.segments.length,1);const points=moveCableSegment(cable,cable.segments[0].index,'x',35);const next=graphCableGeometry(a,b,{type:'elbow',points});assert.deepEqual(next.start,a);assert.deepEqual(next.end,b);assert.deepEqual(points,[{x:135,y:0},{x:135,y:100}]);assert.ok(next.route.slice(1).every((p,i)=>p.x===next.route[i].x||p.y===next.route[i].y))
})
test('punto personalizado se inserta en el tramo cercano y mantiene el límite',()=>{
 const cable=graphCableGeometry({x:0,y:0},{x:300,y:0},{type:'straight',points:[{x:100,y:0},{x:200,y:0}]});assert.deepEqual(addCablePoint(cable,{x:150,y:20}),[{x:100,y:0},{x:150,y:20},{x:200,y:0}]);assert.equal(addCablePoint({...cable,points:Array(32).fill({x:0,y:0})},{x:4,y:5}).length,32)
})
test('arrastrar el cuerpo traslada el recorrido y deja ambos puertos anclados', () => {
 const start={x:0,y:0},end={x:210,y:120},waypoint={x:100,y:70}
 const initial=graphCableGeometry(start,end,{type:'curve',points:[waypoint]})
 const points=moveCableBody(initial,30,25)
 const moved=graphCableGeometry(start,end,{type:'curve',points})
 assert.deepEqual(moved.start,start);assert.deepEqual(moved.end,end)
 assert.equal(points.length,3);assert.deepEqual(points[1],{x:130,y:95})
 assert.equal(moveCableBody(graphCableGeometry(start,end),0,20).length,2)
})
test('copiar nodos seleccionados remapea las conexiones internas, no externas',()=>{
 const g=graph();const ids=duplicateGraphSelection(g,['a','mix']);const copies=g.nodes.filter(n=>ids.includes(n.id));assert.equal(copies.length,2);assert.deepEqual(copies[1].inputs,[copies[0].id,null]);assert.notEqual(copies[0].id,'a');assert.doesNotThrow(()=>normalizeBlendTree(g))
})
test('portapapeles conserva la copia después de eliminar el original',()=>{
 const g=graph(),clipboard=graphClipboard(g,['a','b','mix'],'graph');deleteGraphSelection(g,['a','b','mix']);const ids=pasteGraphClipboard(g,clipboard,'graph');assert.equal(ids.length,3);const mix=g.nodes.find(n=>n.id===ids[2]);assert.deepEqual(mix.inputs,ids.slice(0,2));assert.doesNotThrow(()=>normalizeBlendTree(g))
})
test('duplicar estados preserva ramas, transiciones internas y condiciones',()=>{
 const g=machineGraph(),m=g.nodes.at(-1),old=m.transitions[0];const ids=duplicateGraphSelection(g,['idle','walk'],'fsm');assert.equal(ids.length,2);assert.equal(m.states.length,5);assert.deepEqual(m.transitions.at(-1).conditions,old.conditions);assert.equal(m.transitions.at(-1).from,ids[0]);assert.notEqual(m.inputs[3],'mix');assert.doesNotThrow(()=>normalizeBlendTree(g))
})
test('borrar un grupo no borra contenido y salida obligatoria queda protegida',()=>{
 const g=graph();g.editor.annotations=[{id:'group',kind:'group',scope:'graph',x:0,y:0,width:900,height:700}];deleteGraphSelection(g,['group','output']);assert.equal(g.nodes.length,5);assert.equal(g.editor.annotations.length,0);assert.equal(g.nodes[0].id,'output')
})
test('borrar todos los estados conserva un estado válido y elimina transiciones dependientes',()=>{
 const g=machineGraph();deleteGraphSelection(g,['idle','walk','talk'],'fsm');const m=g.nodes.at(-1);assert.equal(m.states.length,1);assert.equal(m.initialState,'idle');assert.deepEqual(m.transitions,[]);assert.doesNotThrow(()=>normalizeBlendTree(g))
})
test('anotaciones en ramas válidas persisten y las huérfanas se descartan',()=>{
 const g=graph();g.editor.annotations=[{id:'a1',kind:'group',scope:'branch:mix',x:0,y:0},{id:'a2',scope:'branch:absent',x:0,y:0}];assert.deepEqual(normalizeBlendTree(g).editor.annotations.map(a=>a.id),['a1'])
})
test('desplazar dos extremos mueve su recorrido manual sin cambiar evaluación',()=>{
 const g=graph(),a=g.nodes.find(n=>n.id==='a'),mix=g.nodes.at(-1),key=blendTreeEvaluationKey(g);applyGraphPositions(g,'graph',new Map([['a',{x:a.x+20,y:a.y+10}],['mix',{x:mix.x+20,y:mix.y+10}]]));assert.deepEqual(g.editor.cables.a.points,[{x:120,y:90}]);assert.equal(blendTreeEvaluationKey(g),key);mix.inputs[1]=null;assert.notEqual(blendTreeEvaluationKey(g),key)
})
test('el identificador semántico ignora anotaciones y estilo pero conserva condiciones',()=>{
 const g=machineGraph(),key=blendTreeEvaluationKey(g);g.nodes.at(-1).states[0].x+=42;g.nodes.at(-1).transitions[0].style={type:'straight'};assert.equal(blendTreeEvaluationKey(g),key);g.nodes.at(-1).transitions[0].conditions[0].threshold=2;assert.notEqual(blendTreeEvaluationKey(g),key)
})
test('atajos respetan el foco de texto y cancelan propagación solo si se gestionan',()=>{
 let calls=0,prevent=0;const event={key:'A',shiftKey:true,target:{closest:()=>null},preventDefault(){prevent++},stopPropagation(){prevent++}};assert.equal(graphShortcut(event,{create(){calls++}}),true);assert.equal(calls,1);assert.equal(prevent,2);assert.equal(graphShortcut({...event,target:{closest:()=>({})}},{create(){calls++}}),false);assert.equal(graphShortcut({...event,key:'Unidentified'},{create(){calls++}}),false);assert.equal(calls,1)
})

test('encuadre conserva la pizarra visible al abrir el panel y redimensionar',()=>{
 const items=[box('a',0,0,154,58),box('b',330,200,154,58)]
 const wide=fitGraphCamera(items,1050,520),narrow=fitGraphCamera(items,530,420)
 assert.ok(narrow.zoom<wide.zoom)
 for(const [camera,width,height] of [[wide,1050,520],[narrow,530,420]])for(const item of items){
  assert.ok(camera.x+item.x*camera.zoom>=0);assert.ok(camera.y+item.y*camera.zoom>=0)
  assert.ok(camera.x+(item.x+item.width)*camera.zoom<=width);assert.ok(camera.y+(item.y+item.height)*camera.zoom<=height)
 }
 assert.equal(fitGraphCamera(items,0,0),null)
})

// Las reglas se prueban mediante el normalizador y compilador productivos, sin otro evaluador.
const logicSpecs = [
  {id:'a',type:'bool'}, {id:'b',type:'bool'}, {id:'c',type:'bool'},
  {id:'pulse',type:'trigger'}, {id:'otherPulse',type:'trigger'},
  {id:'speed',type:'number'}, {id:'velocity',type:'vec3'}, {id:'direction',type:'vec2'},
  {id:'count',type:'integer'}, {id:'mode',type:'string'}, {id:'target',type:'node'},
]
const leaf = (condition, threshold=true, operator='==', projection, negated=false) => ({condition,threshold,operator,...(projection?{projection}:{}),...(negated?{negated:true}:{})})
const group = (logic,conditions,negated=false) => ({logic,conditions,...(negated?{negated:true}:{})})
function evaluate(expression,values,trace=null) {
 const witnesses=[];const result=compileBlendExpression(expression,logicSpecs)(id=>values[id],witnesses,trace);return {result,witnesses}
}
for (const [logic, expected] of Object.entries({AND:[false,false,false,true],OR:[false,true,true,true],XOR:[false,true,true,false],NAND:[true,true,true,false],NOR:[true,false,false,false],XNOR:[true,false,false,true]})) test(`Tabla de verdad ${logic}`,()=>{
 const expr=group(logic,[leaf('a'),leaf('b')]);for(const [i,[a,b]] of [[false,false],[false,true],[true,false],[true,true]].entries())assert.equal(evaluate(expr,{a,b}).result,expected[i])
})
test('NOT individual, de grupo y paridad XOR de tres operandos',()=>{
 assert.equal(evaluate(group('AND',[leaf('a',true,'==',undefined,true)]),{a:false}).result,true)
 assert.equal(evaluate(group('OR',[leaf('a'),leaf('b')],true),{a:false,b:false}).result,true)
 for(const [a,b,c] of [[true,true,true],[true,false,false],[true,true,false],[false,false,false]])assert.equal(evaluate(group('XOR',[leaf('a'),leaf('b'),leaf('c')]),{a,b,c}).result,(Number(a)+Number(b)+Number(c))%2===1)
})
test('Precedencia estructural: magnitud y (hablar o radio) y modo permitido',()=>{
 const expr=group('AND',[leaf('velocity',.1,'>','length'),group('OR',[leaf('a'),leaf('b')]),leaf('mode','Walk'),leaf('count',1,'>=')]);
 const trace={};assert.equal(evaluate(expr,{velocity:[0,0,2],a:false,b:true,mode:'Walk',count:2},trace).result,true);assert.equal(trace['root.1.0'],false);assert.equal(trace['root.1.1'],true);assert.equal(trace.root,true)
 assert.equal(evaluate(expr,{velocity:[0,0,0],a:true,b:true,mode:'Walk',count:2}).result,false)
})
for (const [name,vector] of [['direction',[3,4]],['velocity',[3,4,12]]])test(`${name}: igualdad, desigualdad, componentes y magnitudes`,()=>{
 const squared=vector.reduce((sum,v)=>sum+v*v,0),values={[name]:vector}
 for(const [projection,value] of [['x',3],['y',4],...(vector.length===3?[['z',12]]:[]),['length',Math.sqrt(squared)],['lengthSquared',squared]]){
  for(const [op,threshold,expected] of [['==',value,true],['!=',value,false],['>',value-1,true],['<',value+1,true],['>=',value,true],['<=',value,true]])assert.equal(evaluate(group('AND',[leaf(name,threshold,op,projection)]),values).result,expected,`${projection} ${op}`)
 }
 assert.equal(evaluate(group('AND',[leaf(name,[...vector],'==','vector')]),values).result,true)
 const other=[...vector];other[0]+=1;assert.equal(evaluate(group('AND',[leaf(name,other,'!=','vector')]),values).result,true)
})
test('Las referencias de nodo y texto comparan valores sin coerción',()=>{
 assert.equal(evaluate(group('AND',[leaf('target','node-1'),leaf('mode','Run','!=')]),{target:'node-1',mode:'Walk'}).result,true)
 assert.equal(evaluate(group('AND',[leaf('target','node-1')]),{target:1}).result,false)
})
test('Grupos vacíos, referencias y proyecciones inválidas no activan incluso bajo NOT',()=>{
 for(const expression of [group('NOR',[]),group('AND',[group('OR',[],true)],true),group('AND',[leaf('absent')],true),group('OR',[leaf('a'),leaf('direction',0,'>','z')]),group('AND',[leaf('velocity',[1,2],'==','vector')],true),group('AND',[leaf('velocity',-1,'>','length')],true),group('AND',[leaf('velocity',Infinity,'>','length')],true),group('AND',[leaf('count',1.5,'>')],true),group('AND',[leaf('velocity',[0,0,0],'>','vector')],true)])assert.equal(evaluate(expression,{a:true,direction:[1,2],velocity:[1,2,3],count:3}).result,false)
 assert.equal(evaluate(group('AND',[leaf('a',true,'==',undefined,true)]),{}).result,false)
})
test('AND y OR aplican cortocircuito y los testigos de trigger pertenecen a ramas positivas',()=>{
 const values={a:false,b:true,pulse:true,otherPulse:true};let reads=[];const witnesses=[]
 const read=id=>{reads.push(id);return values[id]}
 assert.equal(compileBlendExpression(group('AND',[leaf('a'),leaf('pulse')]),logicSpecs)(read,witnesses),false);assert.deepEqual(reads,['a']);assert.deepEqual(witnesses,[])
 reads=[];assert.equal(compileBlendExpression(group('OR',[leaf('b'),leaf('pulse')]),logicSpecs)(read,witnesses),true);assert.deepEqual(reads,['b']);assert.deepEqual(witnesses,[])
 assert.deepEqual(evaluate(group('OR',[group('AND',[leaf('pulse'),leaf('a')]),leaf('otherPulse')]),values),{result:true,witnesses:['otherPulse']})
 assert.deepEqual(evaluate(group('AND',[leaf('pulse'),leaf('otherPulse')]),values),{result:true,witnesses:['pulse','otherPulse']})
 assert.deepEqual(evaluate(group('XOR',[leaf('pulse'),leaf('a')]),values),{result:true,witnesses:['pulse']})
 assert.deepEqual(evaluate(group('NAND',[leaf('pulse'),leaf('a')]),values),{result:true,witnesses:[]})
 assert.deepEqual(evaluate(group('AND',[leaf('pulse',true,'==',undefined,true)],true),values),{result:true,witnesses:[]})
})
test('Duplicados complejos se señalan y no se activan; AND plano conserva semántica',()=>{
 const expr=group('XOR',[leaf('a'),leaf('a')]);assert.equal(blendExpressionHasDuplicates(expr),true);assert.equal(evaluate(expr,{a:true}).result,false)
 assert.equal(evaluate(group('AND',[leaf('a'),leaf('a')]),{a:true}).result,true)
 assert.equal(blendExpressionHasDuplicates(group('AND',[leaf('speed',1,'>'),leaf('speed',3,'<')])),false)
})
test('Expresión anidada se normaliza, serializa, duplica y reconecta sin perder proyecciones',()=>{
 const g=machineGraph(),m=g.nodes.at(-1);g.parameters.push({id:'velocity',name:'Velocity',type:'vec3',default:[0,0,0]})
 const expression=group('AND',[leaf('velocity',.01,'>','lengthSquared'),group('OR',[leaf('talking'),leaf('speed',2,'>')])],true)
 setBlendTransitionExpression(m.transitions[0],expression)
 const normalized=normalizeBlendTree(g), machine=normalized.nodes.at(-1),original=structuredClone(machine.transitions[0]);assert.deepEqual(normalizeBlendTree(JSON.parse(JSON.stringify(normalized))),normalized)
 assert.equal(blendTransitionConditions(original).length,3);assert.equal(blendTransitionExpression(original).negated,true)
 reconnectStateTransition(machine,0,'to','talk');assert.deepEqual(machine.transitions[0],{...original,to:'talk'})
 const duplicated=duplicateGraphSelection(normalized,['idle','talk'],'fsm');assert.equal(duplicated.length,2);assert.deepEqual(machine.transitions.at(-1).conditions,original.conditions)
 assert.notEqual(blendTreeEvaluationKey(normalized),blendTreeEvaluationKey(g));assert.doesNotThrow(()=>normalizeBlendTree(normalized))
})
test('Normalizador rechaza operadores y dimensiones vectoriales inválidos y límites estructurales',()=>{
 const g=machineGraph(),m=g.nodes.at(-1);g.parameters.push({id:'velocity',name:'Velocity',type:'vec3',default:[0,0,0]},{id:'direction',name:'Direction',type:'vec2',default:[0,0]})
 for(const bad of [leaf('direction',0,'>','z'),leaf('velocity',[1,2],'==','vector'),leaf('velocity',[1,2,3],'>','vector'),leaf('velocity',NaN,'>','length'),leaf('velocity',-1,'>','lengthSquared')]){setBlendTransitionExpression(m.transitions[0],group('AND',[bad]));assert.throws(()=>normalizeBlendTree(g),/vectorial/)}
 setBlendTransitionExpression(m.transitions[0],group('AND',Array.from({length:17},(_,i)=>leaf('speed',i,'>'))));assert.throws(()=>normalizeBlendTree(g),/Límite/)
 let nested=group('AND',[leaf('speed',0,'>')]);for(let i=0;i<9;i++)nested=group('AND',[nested]);setBlendTransitionExpression(m.transitions[0],nested);assert.throws(()=>normalizeBlendTree(g),/límite/)
})
