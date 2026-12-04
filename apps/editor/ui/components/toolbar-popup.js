// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Posicionamiento y ciclo de vida compartido de los paneles flotantes de la barra de herramientas.
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

export function useToolbarPopup(enabled = ref(true)) {
  const open = ref(false)
  const trigger = ref(null)
  const panel = ref(null)
  const pos = ref({ visibility: 'hidden' })
  const margin = 4
  let frame = null, observer = null

  function close(restoreFocus = false) {
    open.value = false
    if (restoreFocus && trigger.value?.isConnected && !trigger.value.disabled) trigger.value.focus({ preventScroll: true })
  }
  function position() {
    const anchor = trigger.value, content = panel.value
    if (!open.value || !enabled.value || !anchor?.isConnected || !content?.isConnected) return close()
    const r = anchor.getBoundingClientRect()
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight
    let left = Math.max(0, r.left), right = Math.min(w, r.right), top = Math.max(0, r.top), bottom = Math.min(h, r.bottom)
    // El botón puede quedar recortado por un ancestro desplazable aunque siga dentro de la ventana.
    for (let parent = anchor.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const style = getComputedStyle(parent), bounds = parent.getBoundingClientRect()
      if (style.overflowX !== 'visible') { left = Math.max(left, bounds.left); right = Math.min(right, bounds.right) }
      if (style.overflowY !== 'visible') { top = Math.max(top, bounds.top); bottom = Math.min(bottom, bounds.bottom) }
    }
    if (right <= left || bottom <= top) return close()
    const width = content.getBoundingClientRect().width
    const height = content.scrollHeight + content.offsetHeight - content.clientHeight
    const below = Math.max(0, h - bottom - 2 * margin), above = Math.max(0, top - 2 * margin)
    const down = height <= below || below >= above
    const available = down ? below : above
    const maxHeight = Math.min(height, available)
    if (maxHeight <= 0) return close()
    const next = {
      left: `${Math.max(margin, Math.min(left, w - width - margin))}px`,
      top: `${down ? bottom + margin : top - margin - maxHeight}px`,
      maxHeight: `${available}px`, visibility: 'visible',
    }
    if (Object.keys(next).some(key => next[key] !== pos.value[key])) pos.value = next
  }
  function schedule() {
    if (!open.value || frame !== null) return
    frame = requestAnimationFrame(() => { frame = null; position() })
  }
  async function togglePanel() {
    if (open.value) return close()
    if (!enabled.value || !trigger.value) return
    pos.value = { visibility: 'hidden' }
    open.value = true
    await nextTick()
    if (!open.value) return
    position()
    await nextTick()
    if (open.value) panel.value?.querySelector('button:not(:disabled), select:not(:disabled), input:not(:disabled)')?.focus({ preventScroll: true })
  }
  function outside(event) {
    if (open.value && !trigger.value?.contains(event.target) && !panel.value?.contains(event.target)) close()
  }
  function escape(event) {
    if (!open.value || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    close(true)
  }
  watch([enabled, trigger], ([available, anchor]) => { if (!available || !anchor) close() }, { flush: 'post' })
  watch([open, panel], ([active, content]) => {
    observer?.disconnect()
    if (active && content && typeof ResizeObserver === 'function') {
      observer ??= new ResizeObserver(schedule)
      observer.observe(content)
      if (trigger.value) observer.observe(trigger.value)
    }
  }, { flush: 'post' })
  onMounted(() => {
    window.addEventListener('pointerdown', outside, true)
    window.addEventListener('keydown', escape, true)
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', outside, true)
    window.removeEventListener('keydown', escape, true)
    window.removeEventListener('resize', schedule)
    window.removeEventListener('scroll', schedule, true)
    observer?.disconnect()
    if (frame !== null) cancelAnimationFrame(frame)
  })
  return { open, trigger, panel, pos, togglePanel, close }
}
