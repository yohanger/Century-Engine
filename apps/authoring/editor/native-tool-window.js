import { nextTick, onBeforeMount, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'

import { resolveViewportDockTarget } from './view-dock-session.js'
import { registerNativeTool, unregisterNativeTool } from './native-tool-registry.js'
export { focusNativeTool } from './native-tool-registry.js'
let panelNumber = 0

/** Los destinos dinámicos se resuelven después del parche de los grupos. */
export function useMountedDockTarget(selector, fallback, dependencies) {
  const target = shallowRef('body')
  let generation = 0, disposed = false
  async function refresh() {
    const current = ++generation
    await nextTick()
    if (disposed || current !== generation) return
    target.value = resolveViewportDockTarget(document, selector(), fallback()) || document.body
  }
  watch(() => [selector(), fallback(), ...dependencies()], refresh, { flush: 'post', immediate: true })
  onMounted(refresh)
  onBeforeUnmount(() => { disposed = true; generation++ })
  return target
}

// La vista usa el store del Editor mediante Teleport. No monta otro motor ni
// carga una segunda copia del proyecto para alimentar las ventanas de herramientas.
export function useNativeToolWindow({ kind, enabled, title, width, height, position = () => null, registryId = '', canClose = () => true, onOpen = () => {}, onFailure = () => {}, focusOnOpen = () => false, close }) {
  const target = shallowRef(null)
  let popup, observer, name, retiring, disposed = false, reopen = false, deciding = null

  function closing(event) {
    event.preventDefault()
    event.returnValue = ''
    if (!popup || deciding === popup) return
    const current = popup
    const resolve = (allowed) => {
      if (deciding === current) deciding = null
      if (popup !== current || disposed) return
      if (!allowed) { current.focus?.(); return }
      closeWindow()
      close()
    }
    try {
      const decision = canClose()
      if (decision && typeof decision.then === 'function') {
        deciding = current
        decision.then(resolve, error => { if (deciding === current) deciding = null; if (popup === current && !disposed) onFailure(error, 'close') })
      } else resolve(decision)
    } catch (error) { if (deciding === current) deciding = null; onFailure(error, 'close') }
  }
  function closed() {
    if (!popup) return
    unregisterNativeTool(name, popup)
    if (registryId) unregisterNativeTool(registryId, popup)
    target.value = null
    popup = null
    observer?.disconnect()
    observer = null
    close()
  }

  function openWindow() {
    if (disposed || popup || !window.lf?.isElectron || !enabled()) return
    if (retiring) { reopen = true; return }
    name = kind === 'panel' ? `panel-${++panelNumber}` : kind
    const frameName = ['events', 'shaderEditor', 'shaderGraph'].includes(kind) ? `${name}-${++panelNumber}` : name
    const w = Math.round(width())
    const h = Math.round(height())
    const point = position()
    // Las coordenadas negativas son válidas en escritorios con un monitor a
    // la izquierda/encima del principal.
    const x = Number.isFinite(point?.x) ? Math.round(point.x) : null
    const y = Number.isFinite(point?.y) ? Math.round(point.y) : null
    const location = x !== null && y !== null ? `,left=${x},top=${y}` : ''
    try {
      popup = window.open('about:blank', `lf-tool-${frameName}`, `width=${w},height=${h}${location}`)
      if (!popup || !popup.document.body) throw new Error('No se pudo abrir la ventana nativa')
    } catch (error) {
      const failed = popup; popup = null
      if (failed && !failed.closed) failed.close()
      onFailure(error, 'open')
      return
    }

    const currentPopup = popup
    const doc = currentPopup.document
    doc.title = title()
    doc.documentElement.className = document.documentElement.className
    doc.documentElement.lang = document.documentElement.lang
    const base = doc.createElement('base')
    base.href = document.baseURI
    doc.head.append(base)
    const styles = new Map()
    function syncStyles() {
      if (currentPopup.closed || popup !== currentPopup) return
      const sources = new Set(document.head.querySelectorAll('link[rel="stylesheet"], style'))
      for (const [source, copy] of styles) {
        if (!sources.has(source)) { copy.remove(); styles.delete(source) }
      }
      for (const source of sources) {
        const copy = styles.get(source)
        if (!copy) {
          const element = doc.importNode(source, true)
          styles.set(source, element)
          doc.head.append(element)
        } else if (source.tagName === 'STYLE' && copy.textContent !== source.textContent) {
          copy.textContent = source.textContent
        }
      }
      doc.documentElement.className = document.documentElement.className
      doc.documentElement.style.cssText = document.documentElement.style.cssText
    }
    syncStyles()
    observer = new MutationObserver(syncStyles)
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
    popup.addEventListener('beforeunload', closing)
    popup.addEventListener('pagehide', closed, { once: true })
    registerNativeTool(name, popup)
    if (registryId) registerNativeTool(registryId, popup)
    target.value = doc.body
    const focus = focusOnOpen()
    onOpen(currentPopup)
    if (focus) currentPopup.focus?.()
  }

  function closeWindow() {
    observer?.disconnect()
    observer = null
    if (!popup) { target.value = null; return }
    const current = popup
    if (deciding === current) deciding = null
    popup = null
    unregisterNativeTool(name, current)
    if (registryId) unregisterNativeTool(registryId, current)
    current.removeEventListener('beforeunload', closing)
    current.removeEventListener('pagehide', closed)
    target.value = null
    retiring = current
    void finishClose(current)
  }

  async function finishClose(current) {
    // Se retira primero el registro; los consumidores deben volver a resolver su destino.
    await nextTick()
    window.dispatchEvent(new Event('century:native-dock-changed'))
    await nextTick()
    await nextTick()
    // Salir del despacho de beforeunload antes de solicitar el cierre definitivo.
    await new Promise(resolve => setTimeout(resolve, 0))
    if (!current.closed) current.close()
    if (retiring === current) retiring = null
    const requested = reopen
    reopen = false
    if (requested && !disposed && enabled()) openWindow()
  }

  onBeforeMount(openWindow)
  watch(enabled, (active) => { if (active) openWindow(); else { reopen = false; closeWindow() } }, { flush: 'sync' })
  watch(title, value => { if (target.value && popup && !popup.closed) popup.document.title = value })
  onBeforeUnmount(() => { disposed = true; reopen = false; closeWindow() })
  return target
}
