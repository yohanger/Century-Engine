// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Aplica una corrección localizada y verificable a la gestión de recursos gráficos y controles de Three.js.
import { readFileSync, writeFileSync, renameSync, existsSync, rmSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const version = '0.186.1'
const signatures = {
  'examples/jsm/controls/OrbitControls.js': '3d79d07ecb686b4e5d93232eedab255331c1beef711e13164eaa1f68655a5f2b',
  'examples/jsm/controls/TransformControls.js': '151befe25bb0d68626f9a6b033625b7b0cf6848e39ba71623b7bed8e3df565d6',
  'examples/jsm/objects/Lensflare.js': 'f313c7d783dd25b29194e51aeed046ff9f52716d226b66984dc90aa925d00447',
  'src/renderers/webgl/WebGLTextures.js': 'a1947fd09ac98b3a57e40018dc8eccfce9c40f2cf4b6200b3180a00af5406451',
  'src/renderers/WebGLRenderer.js': '9e8740aad691246b31b3704014e8f3bbd38a8e7bf4b1b4d23868541b023cc63a',
  'src/renderers/webgl/WebGLGeometries.js': 'd04c0ef5e4ccf862867be3a00d5c4a12de1f0939f81e7d5c50c5c4dcb3bc0eff',
  'src/renderers/webgl/WebGLAttributes.js': '9132425f2359093927d6208ceedf7447e8157c1a3325cda45f941428b166fbf2',
  'src/renderers/webgl/WebGLBindingStates.js': '2cff5bf80b72044bfbd952151a5888c173048755039501921063f561261ca210',
}
const digest = text => createHash('sha256').update(text).digest('hex')
function replaceOnce(text, before, after) {
  const count = text.split(before).length - 1
  if (count !== 1) throw Error(`Three.js ${version}: ancla incompatible (${count}): ${before.slice(0,100)}`)
  return text.replace(before, after)
}
const geometryChanges = [
  ['if ( geometries[ geometry.id ] === true ) return geometry;', 'if ( geometries[ geometry.id ] !== undefined ) return geometry;'],
  ['geometries[ geometry.id ] = true;', 'geometries[ geometry.id ] = new WeakRef( geometry );'],
  ['\tfunction getWireframeAttribute( geometry ) {', `\tfunction invalidateContext() {

		// The lost context already invalidated the GPU objects. Detach only this manager's callbacks.
		for ( const id in geometries ) {

			const geometry = geometries[ id ].deref();
			if ( geometry !== undefined ) geometry.removeEventListener( 'dispose', onGeometryDispose );
			delete geometries[ id ];

		}

	}

	function getWireframeAttribute( geometry ) {`],
  ['getWireframeAttribute: getWireframeAttribute','invalidateContext: invalidateContext,\n\t\tgetWireframeAttribute: getWireframeAttribute'],
]
const previousRendererChanges = [["log( 'WebGLRenderer: Context Lost.' );\n\n\t\t\t_isContextLost = true;", "log( 'WebGLRenderer: Context Lost.' );\n\n\t\t\t_isContextLost = true;\n\t\t\tgeometries.invalidateContext();"]]
const textureChanges = [
  ['const _sources = new WeakMap();', `const _contextResources = new Set();
	const _contextRefs = new WeakMap();
	const _contextDepthCallbacks = new Set();
	const _contextFinalizer = new FinalizationRegistry( ref => { _contextResources.delete( ref ); _contextDepthCallbacks.delete( ref ); } );

	function trackContextResource( resource ) {

		if ( _contextRefs.has( resource ) ) return;
		const ref = new WeakRef( resource );
		_contextRefs.set( resource, ref );
		_contextResources.add( ref );
		_contextFinalizer.register( resource, ref, ref );

	}

	function untrackContextResource( resource ) {

		const ref = _contextRefs.get( resource );
		if ( ref !== undefined ) {

			_contextResources.delete( ref );
			_contextFinalizer.unregister( ref );

		}
		_contextRefs.delete( resource );

	}

	function invalidateContext() {

		// GPU allocations are already invalid. Detach this manager without disposing CPU resources.
		for ( const ref of _contextDepthCallbacks ) {

			ref.deref()?.();
			_contextFinalizer.unregister( ref );

		}
		_contextDepthCallbacks.clear();
		for ( const ref of _contextResources ) {

			_contextFinalizer.unregister( ref );
			const resource = ref.deref();
			if ( resource === undefined ) continue;
			if ( resource.isRenderTarget ) {

				resource.removeEventListener( 'dispose', onRenderTargetDispose );
				properties.get( resource ).__depthDisposeCallback?.();

			} else {

				resource.removeEventListener( 'dispose', onTextureDispose );

			}
			_contextRefs.delete( resource );

		}
		_contextResources.clear();
		_htmlTextures.clear();

	}

	const _sources = new WeakMap();`],
  ["texture.removeEventListener( 'dispose', onTextureDispose );", "texture.removeEventListener( 'dispose', onTextureDispose );\n\t\tuntrackContextResource( texture );"],
  ["renderTarget.removeEventListener( 'dispose', onRenderTargetDispose );", "renderTarget.removeEventListener( 'dispose', onRenderTargetDispose );\n\t\tuntrackContextResource( renderTarget );\n\t\tproperties.get( renderTarget ).__depthDisposeCallback?.();"],
  ["texture.addEventListener( 'dispose', onTextureDispose );", "texture.addEventListener( 'dispose', onTextureDispose );\n\t\t\ttrackContextResource( texture );"],
  ["renderTarget.depthTexture.addEventListener( 'dispose', onTextureDispose );", "renderTarget.depthTexture.addEventListener( 'dispose', onTextureDispose );\n\t\t\t\ttrackContextResource( renderTarget.depthTexture );"],
  ["renderTarget.addEventListener( 'dispose', onRenderTargetDispose );", "renderTarget.addEventListener( 'dispose', onRenderTargetDispose );\n\t\ttrackContextResource( renderTarget );"],
  ["const disposeEvent = () => {", "let disposeRef;\n\t\t\t\tconst disposeEvent = () => {\n\n\t\t\t\t\t_contextDepthCallbacks.delete( disposeRef );\n\t\t\t\t\t_contextFinalizer.unregister( disposeRef );"],
  ["depthTexture.addEventListener( 'dispose', disposeEvent );", "disposeRef = new WeakRef( disposeEvent );\n\t\t\t\t_contextDepthCallbacks.add( disposeRef );\n\t\t\t\t_contextFinalizer.register( disposeEvent, disposeRef, disposeRef );\n\t\t\t\tdepthTexture.addEventListener( 'dispose', disposeEvent );"],
  ['this.allocateTextureUnit = allocateTextureUnit;', 'this.invalidateContext = invalidateContext;\n\tthis.allocateTextureUnit = allocateTextureUnit;'],
]
const rendererChanges = [[previousRendererChanges[0][0], previousRendererChanges[0][1]+'\n\t\t\ttextures.invalidateContext();']]
function change(text, changes, undo=false) {
  for (const [before,after] of undo ? [...changes].reverse() : changes) text = replaceOnce(text, undo?after:before, undo?before:after)
  return text
}
export function patchGeometrySource(text) {return patchChecked(text.replace(/\r\n/g,'\n'),geometryChanges,signatures['src/renderers/webgl/WebGLGeometries.js'])}
export function patchTextureSource(text) {return patchChecked(text.replace(/\r\n/g,'\n'),textureChanges,signatures['src/renderers/webgl/WebGLTextures.js'])}
export function patchRendererSource(text) {
  text=text.replace(/\r\n/g,'\n')
  if(text.includes(previousRendererChanges[0][1])&&!text.includes(rendererChanges[0][1]))text=change(text,previousRendererChanges,true)
  return patchChecked(text,rendererChanges,signatures['src/renderers/WebGLRenderer.js'])
}
const checkedCapture = `try {

			this.domElement.setPointerCapture( event.pointerId );

		} catch ( error ) {

			if ( error.name !== 'InvalidStateError' && error.name !== 'NotFoundError' ) throw error;
			console.info( '[Three.js] Pointer capture rejected; gesture not started', { pointerId: event.pointerId, error } );
			return;

		}
		if ( ! this.domElement.hasPointerCapture( event.pointerId ) ) {

			console.info( '[Three.js] Pointer capture not granted; gesture not started', { pointerId: event.pointerId } );
			return;

		}`
const orbitChanges = [
  ['function onPointerDown( event ) {\n\n\tif ( this.enabled === false ) return;', `function onPointerDown( event ) {

	if ( this.enabled === false || this.domElement.isConnected === false || this.domElement.ownerDocument.pointerLockElement ) return;
	if ( event.pointerType !== 'touch' ) {

		const action = [ this.mouseButtons.LEFT, this.mouseButtons.MIDDLE, this.mouseButtons.RIGHT ][ event.button ];
		if ( action !== MOUSE.ROTATE && action !== MOUSE.DOLLY && action !== MOUSE.PAN ) return;
		const modifier = event.ctrlKey || event.metaKey || event.shiftKey;
		if ( action === MOUSE.DOLLY && ! this.enableZoom ) return;
		if ( action === MOUSE.ROTATE && ( modifier ? ! this.enablePan : ! this.enableRotate ) ) return;
		if ( action === MOUSE.PAN && ( modifier ? ! this.enableRotate : ! this.enablePan ) ) return;

	}`],
  ['this.domElement.setPointerCapture( event.pointerId );', checkedCapture],
  ['function onPointerMove( event ) {\n\n\tif ( this.enabled === false ) return;', 'function onPointerMove( event ) {\n\n\tif ( this.enabled === false || ! this._isTrackingPointer( event ) ) return;'],
  ['function onPointerUp( event ) {\n\n\tthis._removePointer( event );', 'function onPointerUp( event ) {\n\n\tif ( ! this._isTrackingPointer( event ) ) return;\n\tif ( this.domElement.hasPointerCapture( event.pointerId ) ) this.domElement.releasePointerCapture( event.pointerId );\n\tthis._removePointer( event );'],
  ['\t\tcase 0:\n\n\t\t\tthis.domElement.releasePointerCapture( event.pointerId );\n\n\t\t\tthis.domElement.ownerDocument.removeEventListener', '\t\tcase 0:\n\n\t\t\tthis.domElement.ownerDocument.removeEventListener'],
  ['\t\tthis._pointers.length = 0;', '\t\tfor ( const id of this._pointers ) {\n\t\t\tif ( this.domElement.hasPointerCapture( id ) ) this.domElement.releasePointerCapture( id );\n\t\t}\n\t\tthis._pointers.length = 0;'],
]
const transformChanges = [
  ['\t\tthis._onPointerUp = onPointerUp.bind( this );', '\t\tthis._onPointerUp = onPointerUp.bind( this );\n\t\tthis._activePointerId = null;'],
  ["this.domElement.addEventListener( 'pointerup', this._onPointerUp );", "this.domElement.addEventListener( 'pointerup', this._onPointerUp );\n\t\tthis.domElement.addEventListener( 'pointercancel', this._onPointerUp );"],
  ["this.domElement.removeEventListener( 'pointerup', this._onPointerUp );", "this.domElement.removeEventListener( 'pointerup', this._onPointerUp );\n\t\tthis.domElement.removeEventListener( 'pointercancel', this._onPointerUp );\n\t\tif ( this._activePointerId !== null ) this._onPointerUp( { pointerId: this._activePointerId, type: 'pointercancel' } );"],
  [`function onPointerDown( event ) {

	if ( ! this.enabled ) return;

	if ( ! document.pointerLockElement ) {

		this.domElement.setPointerCapture( event.pointerId );

	}

	this.domElement.addEventListener( 'pointermove', this._onPointerMove );

	this.pointerHover( this._getPointer( event ) );
	this.pointerDown( this._getPointer( event ) );`, `function onPointerDown( event ) {

	if ( ! this.enabled || this.object === undefined || this.dragging || event.button !== 0 || this._activePointerId !== null || this.domElement.isConnected === false || this.domElement.ownerDocument.pointerLockElement ) return;
	this.pointerHover( this._getPointer( event ) );
	if ( ! this.enabled || this.axis === null ) return;
	${checkedCapture}
	this._activePointerId = event.pointerId;
	this.domElement.addEventListener( 'pointermove', this._onPointerMove );
	this.pointerDown( this._getPointer( event ) );`],
  [`function onPointerMove( event ) {

	if ( ! this.enabled ) return;`, `function onPointerMove( event ) {

	if ( ! this.enabled || event.pointerId !== this._activePointerId ) return;`],
  [`function onPointerUp( event ) {

	if ( ! this.enabled ) return;

	this.domElement.releasePointerCapture( event.pointerId );

	this.domElement.removeEventListener( 'pointermove', this._onPointerMove );

	this.pointerUp( this._getPointer( event ) );`, `function onPointerUp( event ) {

	if ( event.pointerId !== this._activePointerId ) return;
	this._activePointerId = null;
	this.domElement.removeEventListener( 'pointermove', this._onPointerMove );
	if ( this.domElement.hasPointerCapture( event.pointerId ) ) this.domElement.releasePointerCapture( event.pointerId );
	if ( event.type === 'pointercancel' && this.dragging && this.object !== undefined ) this.reset();
	this.pointerUp( null );`],
]
const flareChanges = [
  ['super( Lensflare.Geometry, new MeshBasicMaterial', 'super( Lensflare.Geometry.clone(), new MeshBasicMaterial'],
  ['const geometry = Lensflare.Geometry;', 'const geometry = this.geometry;'],
  ['\t\tthis.dispose = function () {\n\n\t\t\tmaterial1a.dispose();', '\t\tthis.dispose = function () {\n\n\t\t\tgeometry.dispose();\n\t\t\tthis.material.dispose();\n\t\t\tmaterial1a.dispose();'],
  ['\t\t\tfor ( let i = 0, l = elements.length; i < l; i ++ ) {\n\n\t\t\t\telements[ i ].texture.dispose();\n\n\t\t\t}', '\t\t\tfor ( const texture of new Set( elements.map( element => element.texture ) ) ) texture.dispose();'],
]
// La muestra de oclusión requiere un bloque de 16 px completamente contenido en el viewport.
// El factor de encuadre llega a cero antes del rechazo de ese bloque, sin cambiar la oclusión.
const flareEdgeChanges = [
  ['\t\t\t\t// save current RGB to temp texture', `                // Fade in viewport pixels before the occlusion sample leaves the valid area.
                let fadeWidth = 16;
                for ( const element of elements ) fadeWidth = Math.max( fadeWidth, element.size * 0.5 );
                fadeWidth = Math.min( fadeWidth, Math.max( 1, Math.min( viewport.z, viewport.w ) * 0.5 - 8 ) );
                const edgeDistance = Math.min(
                    screenPositionPixels.x - validArea.min.x, validArea.max.x - screenPositionPixels.x,
                    screenPositionPixels.y - validArea.min.y, validArea.max.y - screenPositionPixels.y
                );
                const edgeT = Math.max( 0, Math.min( 1, edgeDistance / fadeWidth ) );
                const edgeFade = edgeT * edgeT * ( 3 - 2 * edgeT );
                if ( edgeFade === 0 ) return;

\t\t\t\t// save current RGB to temp texture`],
  ["uniforms[ 'color' ].value.copy( element.color );", "uniforms[ 'color' ].value.copy( element.color );\n\t\t\t\t\tif ( edgeFade < 1 ) uniforms[ 'color' ].value.multiplyScalar( edgeFade );"],
]
const flareCompositeChanges = [
  ['new MeshBasicMaterial( { opacity: 0, transparent: true } )', 'new MeshBasicMaterial( { opacity: 0, transparent: true, depthWrite: false } )'],
  ['blending: AdditiveBlending,\n\t\t\ttransparent: true,', 'blending: AdditiveBlending,\n\t\t\t// Lens artifacts are composited after sampling visibility at the source.\n\t\t\tdepthTest: false,\n\t\t\ttransparent: true,'],
]
const addonChanges = {
  'examples/jsm/controls/OrbitControls.js': orbitChanges,
  'examples/jsm/controls/TransformControls.js': transformChanges,
  'examples/jsm/objects/Lensflare.js': [...flareChanges, ...flareEdgeChanges, ...flareCompositeChanges],
}
export function patchAddonSource(path, text) {
  const changes=addonChanges[path]
  if(!changes)throw Error(`Three.js: addon no autorizado: ${path}`)
  text = text.replace(/\r\n/g,'\n')
  if(path.endsWith('/Lensflare.js') && text.includes('super( Lensflare.Geometry.clone(),') && !text.includes('Lens artifacts are composited')) {
    const previous = text.includes('const edgeFade =') ? [...flareChanges, ...flareEdgeChanges] : flareChanges
    text = change(text, previous, true)
  }
  return patchChecked(text,changes,signatures[path])
}
function patchChecked(text,changes,expected) {
  // Se valida el original incluso cuando la instalación ya contiene el parche.
  if (digest(text)===expected) return change(text,changes)
  const original=change(text,changes,true)
  if(digest(original)!==expected) throw Error('Three.js: el contenido instalado no coincide con la fuente auditada')
  return text
}
export function patchBundle(text) {
  function patchBody(signature,changes,marker) {
    const start=text.indexOf(signature)
    if(start<0 || start!==text.lastIndexOf(signature))throw Error(`Three.js: función ausente o ambigua: ${signature}`)
    const end=text.indexOf('\n}',start)+2
    if(end<=start)throw Error(`Three.js: fin de función no localizado: ${signature}`)
    const body=text.slice(start,end)
    const original=body.includes(marker)?change(body,changes,true):body
    text=text.slice(0,start)+change(original,changes)+text.slice(end)
  }
  patchBody('function WebGLGeometries( gl, attributes, info, bindingStates ) {',geometryChanges,'invalidateContext: invalidateContext')
  patchBody('function WebGLTextures( _gl, extensions, state, properties, capabilities, utils, info ) {',textureChanges,'this.invalidateContext = invalidateContext;')
  const [original,current]=rendererChanges[0]
  const previous=previousRendererChanges[0][1]
  const end='\n\n\t\t}'
  const states=[original,previous,current].filter(state=>text.includes(state+end))
  if(states.length!==1)throw Error('Three.js: secuencia de invalidación de contexto incompatible')
  return replaceOnce(text,states[0]+end,current+end)
}
export function prepareThreeContextOwnership(root) {
  const dir=join(root,'node_modules','three')
  const pkg=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'))
  if(pkg.version!==version)throw Error(`Three.js: versión ${pkg.version}; se requiere ${version}`)
  const pending=[]
  for(const [path,expected] of Object.entries(signatures)){
    const file=join(dir,path), original=readFileSync(file,'utf8'), text=original.replace(/\r\n/g,'\n')
    const patch=addonChanges[path]?(source=>patchAddonSource(path,source)):path.endsWith('WebGLGeometries.js')?patchGeometrySource:path.endsWith('WebGLRenderer.js')?patchRendererSource:path.endsWith('WebGLTextures.js')?patchTextureSource:null
    const next=patch?patch(text):text
    if(!patch&&digest(text)!==expected)throw Error(`Three.js: fuente no auditada: ${path}`)
    if(next!==text)pending.push([file,next])
  }
  for(const path of ['build/three.module.js','build/three.cjs']){
    const file=join(dir,path)
    if(!existsSync(file))throw Error(`Three.js: falta ${path}`)
    const text=readFileSync(file,'utf8'), normalized=text.replace(/\r\n/g,'\n')
    if(path.endsWith('.cjs')&&!normalized.includes('function WebGLGeometries(')){
      if(!/module\.exports\s*=\s*require\(\s*['"]\.\/three\.module\.js['"]\s*\)/.test(normalized))throw Error('Three.js: entrada CommonJS no reconocida')
      continue
    }
    const next=patchBundle(normalized)
    if(next!==normalized)pending.push([file,next])
  }
  // Todas las entradas se validan antes de modificar una instalación.
  for(const [file,content] of pending){const temp=`${file}.century-tmp`;try{writeFileSync(temp,content);renameSync(temp,file)}finally{rmSync(temp,{force:true})}}
  return pending.length
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const count=prepareThreeContextOwnership(fileURLToPath(new URL('..',import.meta.url)))
  console.log(`[Three.js] ${version}: propiedad de recursos gráficos verificada; ${count} archivos actualizados`)
}
