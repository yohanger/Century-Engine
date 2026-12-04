// Compone las herramientas de autoría para el punto de entrada del Editor.
import { registerTools } from '../../authoring/tools.js'
import * as meshTools from '../../authoring/mesh/session.js'
import * as commandTools from '../../authoring/commands.js'
import * as captureTools from '../../authoring/capture/index.js'
import { cinematicFromTake } from '../../authoring/capture/timeline.js'

export function registerEditorTools() {
  registerTools({ mesh: meshTools, commands: commandTools, capture: { ...captureTools, cinematicFromTake } })
}
