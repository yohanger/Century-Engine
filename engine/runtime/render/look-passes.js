// Pases propios del «look»: gradación de color (con LUT), pase del view model y captura de profundidad. Los monta look.js.
import * as THREE from 'three'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { ThreeVisualAdapter, visualDisplayGradeGLSL } from '../../integrations/radiance/visual-api.ts'

export const GradeShader = {
  name: 'RtGrade',
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
    uVignette: { value: 0 }, uGrain: { value: 0 }, uSat: { value: 1 }, uContrast: { value: 1 }, uTint: { value: 0 }, uChroma: { value: 0 },
    uShadow: { value: new THREE.Vector3(1, 1, 1) }, uHigh: { value: new THREE.Vector3(1, 1, 1) },
    uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3() }, uOffset: { value: new THREE.Vector3() },
    tLut: { value: null }, uLutMode: { value: 0 }, uLutN: { value: 16 }, uLutSize: { value: new THREE.Vector2(256, 16) }, uLutAmt: { value: 1 },
    uTemp: { value: 0 }, uTintG: { value: 0 }, uHue: { value: 0 }, uVib: { value: 0 }, uVigR: { value: 0.5 }, uVigC: { value: new THREE.Vector3() },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: visualDisplayGradeGLSL + /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uAspect, uVignette, uGrain, uSat, uContrast, uTint, uChroma; uniform vec2 uRes;
    uniform vec3 uShadow, uHigh; varying vec2 vUv;
    uniform sampler2D tLut; uniform int uLutMode; uniform float uLutN, uLutAmt; uniform vec2 uLutSize;
    // LUT 3D guardada en 2D. Modo 1: tira de N cortes de N×N (ancho N², cada corte = un valor de azul, filas de arriba a abajo = verde de más a menos).
    // Modo 2: Hald (cuadrada, lado L³ con N = L²; el píxel nº r + g·N + b·N² en orden de lectura). Se interpola en 3D a mano con 8 lecturas exactas.
    vec3 lutAt(vec3 i) {
      vec2 px;
      if (uLutMode == 1) px = vec2(i.b * uLutN + i.r, uLutN - 1.0 - i.g);
      else { float p = i.r + i.g * uLutN + i.b * uLutN * uLutN; px = vec2(mod(p, uLutSize.x), floor(p / uLutSize.x)); }
      return texture2D(tLut, (px + 0.5) / uLutSize).rgb;
    }
    vec3 lutApply(vec3 c) {
      vec3 q = clamp(c, 0.0, 1.0) * (uLutN - 1.0), f = fract(q), b0 = floor(q), b1 = min(b0 + 1.0, uLutN - 1.0);
      vec3 c00 = mix(lutAt(vec3(b0.r, b0.g, b0.b)), lutAt(vec3(b1.r, b0.g, b0.b)), f.r);
      vec3 c10 = mix(lutAt(vec3(b0.r, b1.g, b0.b)), lutAt(vec3(b1.r, b1.g, b0.b)), f.r);
      vec3 c01 = mix(lutAt(vec3(b0.r, b0.g, b1.b)), lutAt(vec3(b1.r, b0.g, b1.b)), f.r);
      vec3 c11 = mix(lutAt(vec3(b0.r, b1.g, b1.b)), lutAt(vec3(b1.r, b1.g, b1.b)), f.r);
      return mix(mix(c00, c10, f.g), mix(c01, c11, f.g), f.b);
    }
    uniform vec3 uLift, uGamma, uGain, uOffset, uVigC; uniform float uTemp, uTintG, uHue, uVib, uVigR;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 c = vUv - 0.5;
      vec3 col;
      if (uChroma > 0.0) col = vec3(texture2D(tDiffuse, vUv + c * uChroma).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - c * uChroma).b);
      else col = texture2D(tDiffuse, vUv).rgb;
      float l;
      col = centuryGradeDisplay(col,uLift,uGamma,uGain,uOffset,uTemp,uTintG,uHue,uShadow,uHigh,uTint,uSat,uVib,uContrast,l);
      float d = length(c * vec2(uAspect, 1.0)) / (0.5 * length(vec2(uAspect, 1.0)));
      col = mix(col, uVigC, uVignette * smoothstep(uVigR * 0.7, uVigR * 0.7 + 0.7, d));
      if (uLutMode > 0 && uLutAmt > 0.0) col = mix(col, lutApply(col), uLutAmt);
      float g = hash(floor(vUv * uRes) + fract(uTime * 0.37) * 523.0) - 0.5;
      col += g * uGrain * 0.4 * (1.15 - l); // 0.4: el grano es sutil incluso en el máximo
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
}

/** Consume los buffers del compositor; Radiance no vuelve a rasterizar la escena. */
export class RadianceVisualPass extends Pass {
  constructor(look) { super(); this.look = look; this.owner = null }
  render(renderer, writeBuffer, readBuffer, deltaTime) {
    const owner = this.look.view.radiance
    if (!owner) throw Error('Radiance visual session unavailable')
    if (this.owner && this.owner !== owner) this.owner.releaseVisual()
    this.owner = owner
    const c = this.look.cfg
    const adapter = owner.visualAdapter(r => new ThreeVisualAdapter(r))
    // El visor de autoría dibuja a demanda. Cada vista muestra la exposición de
    // equilibrio del mismo encuadre con el que se inicializa la exposición de Play.
    if (!this.look.view.playing && c.autoExposure > 0) adapter.resetExposure()
    adapter.composeHDR(readBuffer, writeBuffer, {
      exposure:c.exposure, autoExposure:c.autoExposure, adaptationSpeed:c.aeSpeedUp,
      bloomStrength:c.bloom, bloomThreshold:c.bloomThreshold, saturation:1, contrast:1, aoStrength:0, aoRadius:c.aoRadius,
    }, {key:c.aeKey, minEv:c.aeMin, maxEv:c.aeMax, speedUp:c.aeSpeedUp, speedDown:c.aeSpeedDown, bloomRadius:c.bloomRadius}, deltaTime)
  }
  reset() { this.owner?.resetVisualExposure() }
  dispose() { this.owner?.releaseVisual(); this.owner = null }
}

/** Pase del view model: dibuja lo que cuelga de la cámara (capa aparte) encima de la escena, con la profundidad vaciada.
 *  Así una linterna en la mano no se hunde en la pared que tienes delante. Lo pone el modo Jugar en `vp.vmView`. */
export class ViewModelPass extends Pass {
  constructor(look) { super(); this.look = look; this.needsSwap = false }
  render(renderer, writeBuffer, readBuffer) { this.look.drawViewModel(renderer, readBuffer) }
}


/** Copia la profundidad de la escena antes de que SSR, niebla y AO reutilicen los dos buffers del compositor. */
export class CaptureDepthPass extends Pass {
  constructor(look) {
    super()
    this.look = look
    this.needsSwap = false
    const type = look.pipeline.renderer.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      format: THREE.RedFormat, type, depthBuffer: false,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    })
    this.material = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D tDepth; void main() { gl_FragColor = vec4(texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r, 0.0, 0.0, 1.0); }',
    })
    this.quad = new FullScreenQuad(this.material)
  }
  render(renderer, writeBuffer, readBuffer) {
    const depth = readBuffer.depthTexture
    this.look.depthTex = null
    if (!depth) return
    this.target.setSize(readBuffer.width, readBuffer.height)
    this.material.uniforms.tDepth.value = depth
    const previous = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(this.target)
      this.quad.render(renderer)
      this.look.depthTex = this.target.texture
    } finally { renderer.setRenderTarget(previous) }
  }
  dispose() { this.target.dispose(); this.material.dispose(); this.quad.dispose() }
}
