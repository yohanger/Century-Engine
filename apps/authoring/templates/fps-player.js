// Recursos de autoría para la plantilla First Person. No participan en el runtime ni crean controladores.
// Cada script es un recurso editable independiente y usa las capacidades públicas del nodo.
const defaults = {
  walk: 4.3, run: 7.5, groundAccel: 50, groundDecel: 40, turnBoost: 1.6,
  slideAccel: 10, slideDecel: 2, airAccel: 20, airDecel: 5, slopeLimit: 50,
  jumpOnSteep: false, stepHeight: .55, jumpAuto: true, jumpHeight: 1.1,
  jumpTime: .3, jump: 7.2, gravity: 24, fallGravity: 1.15, terminalSpeed: 55,
  coyote: .1, jumpBuffer: .15, height: 1.8, radius: .32, eyeHeight: 1.65,
  crouchEnabled: true, crouchToggle: false, crouchAir: false,
  crouchHeight: .6, crouchSpeed: .45, crouchLerp: 12, sensitivity: 1,
}

const editable = keys => keys.map(key => `@editable\nlet ${key} = ${JSON.stringify(defaults[key])}`).join('\n')

const FPS_SCRIPTS = [
  { name: 'FPS-Locomocion.js', code: `// Control por instancia. Jolt conserva la autoridad física.
@header("Movement")
${editable(['walk','run','groundAccel','groundDecel','turnBoost','slideAccel','slideDecel','airAccel','airDecel','slopeLimit','jumpOnSteep','stepHeight'])}
@header("Jump")
${editable(['jumpAuto','jumpHeight','jumpTime','jump','gravity','fallGravity','terminalSpeed','coyote','jumpBuffer'])}
@header("Crouch")
${editable(['height','radius','eyeHeight','crouchEnabled','crouchToggle','crouchAir','crouchHeight','crouchSpeed','crouchLerp'])}
let jumpPending = false
let jumpAge = 0
let timeOffGround = Infinity
let camera = null
let crouching = false
let crouchWanted = false
let appliedGravity = null
let crouchRetry = 0
let eyeTransition = false
let standingEye = eyeHeight

function activeCamera() {
  const active = game.camera.active
  return camera?.is_valid() && active?.kind === 'camera3d' && active.id === camera.id
}

function movementGravity() {
  return (jumpAuto ? 2 * jumpHeight / (jumpTime ** 2) : gravity) * (game.level?.gravityScale ?? 1)
}

function _ready() {
  camera = node.get_node('VistaFPS')
  if (!camera || camera.type !== 'camera') throw new Error('Falta Camera3D hija VistaFPS')
  standingEye = camera.position[1] === ${JSON.stringify(defaults.eyeHeight)} ? eyeHeight : camera.position[1]
  if (standingEye !== camera.position[1]) { const p = camera.position; camera.position = [p[0], standingEye, p[2]] }
  appliedGravity = movementGravity()
  node.configureMotion({ gravity: appliedGravity, maxSlopeAngle: slopeLimit, stepHeight, fallGravity, terminalSpeed })
  if (!node.resizeCapsule(radius, height)) throw new Error('No se puede establecer la cápsula inicial')
}

function _process(delta) {
  const enabled = activeCamera() && game.input.controlMode === 'free'
  if (enabled && game.input.justPressed('jump')) { jumpPending = true; jumpAge = 0 }
  if (!enabled || !crouchEnabled || game.level?.canCrouch === false) crouchWanted = false
  else if (crouchToggle) { if (game.input.justPressed('crouch')) crouchWanted = !crouchWanted }
  else crouchWanted = game.input.pressed('crouch')
  if (activeCamera() && eyeTransition) {
    const p = camera.position
    const shortHeight = Math.min(height, Math.max(2 * radius + .02, height * crouchHeight))
    const eye = crouching ? Math.min(standingEye * shortHeight / height, shortHeight - .05) : standingEye
    const next = p[1] + (eye - p[1]) * (1 - Math.exp(-Math.max(0, delta) * crouchLerp))
    if (Math.abs(eye - next) < .001) { camera.position = [p[0], eye, p[2]]; eyeTransition = false }
    else camera.position = [p[0], next, p[2]]
  }
}

function _physics_process(delta) {
  const level = game.level || {}
  if (!activeCamera()) { jumpPending = false; return }
  const blocked = game.input.controlMode !== 'free'
  const g = movementGravity()
  if (g !== appliedGravity) { node.configureMotion({ gravity: g }); appliedGravity = g }
  const shortHeight = Math.min(height, Math.max(2 * radius + .02, height * crouchHeight))
  const want = !blocked && crouchEnabled && level.canCrouch !== false && crouchWanted && shortHeight < height
  crouchRetry = Math.max(0, crouchRetry - delta)
  if (want !== crouching && !crouchRetry && (!want || crouchAir || node.onFloor)) {
    if (node.resizeCapsule(radius, want ? shortHeight : height)) {
      crouching = want
      eyeTransition = true
      game.emit('crouch', { on: want, nodeId: node.id })
    } else crouchRetry = .12
  }
  const { x, y } = blocked ? { x: 0, y: 0 } : game.input.vector('move_left', 'move_right', 'move_back', 'move_forward')
  const ground = node.ground || (node.onFloor ? 'stable' : 'air')
  const speed = (crouching ? walk * crouchSpeed : level.canRun !== false && game.input.pressed('run') ? run : walk) * (level.speedScale ?? 1)
  const yaw = node.rotation[1] * Math.PI / 180
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  const targetX = (cos * x - sin * y) * speed
  const targetZ = (-sin * x - cos * y) * speed
  const velocity = node.velocity
  const differenceX = targetX - velocity[0], differenceZ = targetZ - velocity[2]
  const distance = Math.hypot(differenceX, differenceZ)
  const current = Math.hypot(velocity[0], velocity[2])
  const target = Math.hypot(targetX, targetZ)
  const accelerating = target >= current
  let rate = ground === 'air' ? (accelerating ? airAccel : airDecel)
    : ground === 'steep' ? (accelerating ? slideAccel : slideDecel)
    : (accelerating ? groundAccel : groundDecel)
  if (accelerating && ground === 'stable' && current > 0.1 && target > 0.1) {
    const alignment = (velocity[0] * targetX + velocity[2] * targetZ) / (current * target)
    rate *= 1 + (turnBoost - 1) * Math.acos(Math.max(-1, Math.min(1, alignment))) / Math.PI
  }
  const change = Math.min(distance, rate * Math.max(0, delta))
  const ratio = distance > 0 ? change / distance : 0
  const nextX = velocity[0] + differenceX * ratio
  const nextZ = velocity[2] + differenceZ * ratio
  const canJumpFromGround = ground === 'stable' || (ground === 'steep' && jumpOnSteep)
  timeOffGround = canJumpFromGround ? 0 : timeOffGround + delta
  if (jumpPending) jumpAge += delta
  if (jumpAge > jumpBuffer || blocked) jumpPending = false
  const jumpSpeed = jumpAuto ? (2 * jumpHeight / (jumpTime ** 2)) * jumpTime : jump
  const jumping = jumpPending && level.canJump !== false && (canJumpFromGround || timeOffGround <= coyote)
  if (jumping) jumpPending = false
  node.velocity = [nextX, jumping ? jumpSpeed : velocity[1], nextZ]
}
` },
  { name: 'FPS-Camara.js', code: `// La orientación se aplica a los nodos; Camera Orchestration conserva la vista.
@header("Look")
${editable(['sensitivity'])}
@editable
let captureMouse = true
const LOOK_SENSITIVITY = 0.126
const PITCH_LIMIT = 85
let camera = null
let capture = false

function _ready() {
  camera = node.get_node('VistaFPS')
  if (!camera || camera.type !== 'camera') throw new Error('Falta Camera3D hija VistaFPS')
}

function _exit_tree() {
  if (capture) game.input.setPointerLock(false)
}

function _process(delta) {
  const active = game.camera.active
  const ownsView = camera?.is_valid() && active?.kind === 'camera3d' && active.id === camera.id
  const nextCapture = !!ownsView && captureMouse
  if (nextCapture !== capture) { capture = nextCapture; game.input.setPointerLock(capture) }
  if (!ownsView || ['frozen','face'].includes(game.input.controlMode)) return
  const { x, y } = game.input.pointerDelta
  const curve = v => Math.abs(v) < .15 ? 0 : Math.sign(v) * ((Math.abs(v) - .15) / .85) ** 2
  const stick = 2.6 * Math.min(delta, .05) * 180 / Math.PI
  const dx = x * LOOK_SENSITIVITY + curve(game.input.axis('PadRX-', 'PadRX+')) * stick
  const dy = y * LOOK_SENSITIVITY + curve(game.input.axis('PadRY-', 'PadRY+')) * stick
  if (!dx && !dy) return
  const yaw = node.rotation
  node.rotation = [yaw[0], yaw[1] - dx * sensitivity, yaw[2]]
  const pitch = camera.rotation
  camera.rotation = [Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch[0] - dy * sensitivity)), pitch[1], pitch[2]]
}
` },
  { name: 'FPS-Interaccion.js', code: `// El objetivo de la interacción decide su comportamiento.
@editable
let interactionDistance = 3
@editable
let actorId = 0
@editable
let throwSpeed = 14
@editable
let slotDistance = 0.5
let camera = null
let interaction = null

function _ready() {
  camera = node.get_node('VistaFPS')
  if (!camera || camera.type !== 'camera') throw new Error('Falta Camera3D hija VistaFPS')
  interaction = game.interaction.open({ actor: node, view: camera, actorId, presentation: true,
    radius: .32, height: 1.8,
    slots: [
      { id: 'right', label: 'Mano derecha', pos: [.28, -.24, -slotDistance] },
      { id: 'left', label: 'Mano izquierda', pos: [-.28, -.24, -slotDistance] },
      { id: 'eyes', label: 'Ojos', pos: [0, 0, -.3] },
    ],
  })
}

function _exit_tree() { interaction?.close() }

function _process() {
  if (!camera?.is_valid() || game.input.controlMode !== 'free') return
  const active = game.camera.active
  if (active?.kind !== 'camera3d' || active.id !== camera.id) return
  const rig = interaction.viewModel
  const held = interaction.heldObject()
  if (game.input.justPressed('gp_use') && held) return interaction.use(held)
  if (game.input.justPressed('gp_store') && held) return interaction.store(held)
  if (game.input.justPressed('gp_draw')) {
    const stored = interaction.storedObject()
    if (stored) return interaction.draw(stored)
  }
  const carried = rig.heldIn('right').at(-1)?.id || rig.held.at(-1)?.id
  if (carried && rig.dropEnabled && game.input.justPressed('drop')) return rig.release(carried)
  if (carried && rig.dropEnabled && game.input.justPressed('throw')) return rig.throw(carried, { speed: throwSpeed })
  if (!game.input.justPressed('interact')) return
  // Una entrada compartida con salto no debe iniciar un evento que cancele ese mismo salto.
  if (game.level?.canJump !== false && game.input.justPressed('jump')) {
    const jumpBindings = game.input.bindings('jump')
    const edges = game.input.bindings('interact').filter(token => game.input.justPressed(token))
    if (edges.length && edges.every(token => jumpBindings.includes(token))) return
  }
  if (interaction.interact()) return
  const hit = game.raycast(camera.worldPosition, camera.worldForward, interactionDistance, { ignore: node })
  const target = hit?.kind === 'solid' ? hit.node : null
  if (target?.is_valid() && target.is_in_group('interactable')) return target.call('interact', node.id)
}
` },
]

/** Genera recursos ordinarios de proyecto, sin instanciar el personaje en la escena. */
export function createFirstPersonResources({ uid, makeObject }) {
  const scripts = FPS_SCRIPTS.map(({ name, code }) => ({ id: uid('sc'), name, folder: 'Assets/Scripts', execution: 'node', code }))
  const prefabRoot = makeObject('node3d', 'node3d', { id: uid(), name: 'Personaje FPS' })
  const body = makeObject('characterbody3d', 'characterbody3d', {
    // CharacterVirtual usa la posición del nodo como pies: la cápsula sube desde ahí.
    id: uid(), name: 'CharacterBody3D', parentId: prefabRoot.id, position: [0, 0, 0],
    scriptIds: scripts.map(script => script.id),
  })
  const capsule = makeObject('collisionshape3d', 'collisionshape3d', {
    id: uid(), name: 'Capsula FPS', parentId: body.id,
    props: { shape: { type: 'CapsuleShape3D', radius: defaults.radius, height: defaults.height }, disabled: false },
  })
  const camera = makeObject('camera', 'camera', {
    id: uid(), name: 'VistaFPS', parentId: body.id, position: [0, defaults.eyeHeight, 0],
    props: { main: true, fov: 90, fovAxis: 'horizontal' },
  })
  const prefab = { id: uid('pf'), name: 'Personaje FPS', folder: 'Assets/Prefabs', rev: 1,
    objects: [prefabRoot, body, capsule, camera], signalConnections: [] }
  return { folders: ['Assets/Prefabs', 'Assets/Scripts'], scripts, prefabs: [prefab] }
}
