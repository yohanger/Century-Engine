// Catálogo de QA sin entradas históricas duplicadas en package.json.
// npm run test:suite -- <grupo> | npm run test:suite -- --list
import { spawn } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const registry = JSON.parse(readFileSync(new URL('./qa-suites.json', import.meta.url), 'utf8'))
const catalog = registry.groups
const selected = process.argv[2] || 'smoke'

if (selected === '--list') {
  console.log('Grupos de QA:')
  for (const name of [...Object.keys(catalog), ...Object.keys(registry.profiles??{})].sort()) console.log(`  ${name}`)
} else if (Object.hasOwn(registry.profiles??{},selected)) {
  try {
    const {runProfile}=await import('./qa-profile-runner.mjs')
    process.exitCode=await runProfile({root,profile:registry.profiles[selected],catalog,args:process.argv.slice(3)})
  } catch(error) { console.error(error.stack??error);process.exitCode=1 }
} else if (!Object.hasOwn(catalog, selected)) {
  console.error(`Grupo de QA desconocido: ${selected}. Ejecuta npm run test:suite -- --list.`)
  process.exitCode = 2
} else {
  const visited = new Set()
  let active, interrupted=false
  const interrupt=()=>{interrupted=true;console.log('[QA] Cancelación solicitada; esperando liberación');if(process.platform!=='win32')active?.kill('SIGINT')}
  process.once('SIGINT',interrupt)
  const execute=(command,args,options)=>new Promise(resolve=>{
    const child=spawn(command,args,{...options,stdio:'inherit',detached:process.platform!=='win32'});active=child
    let error
    child.once('error',cause=>{error=cause})
    child.once('close',(status,signal)=>{active=null;resolve({status,signal,error})})
  })
  const runGroup = async (name) => {
    if (visited.has(name)) throw new Error(`Referencia de QA circular: ${name}`)
    const group = catalog[name]
    if (!group) throw new Error(`Grupo de QA no registrado: ${name}`)
    visited.add(name)
    try {
      for (const step of group.steps || [group]) {
        if(interrupted)return 130
        if (step.group) {
          const status = await runGroup(step.group)
          if (status !== 0) return status
        } else {
          if (!Array.isArray(step.files) || !step.files.length || step.files.some(file =>
            !/^scripts\/test-[\w-]+\.mjs$/.test(file) || !existsSync(path.join(root, file)))) {
            throw new Error(`Suite ${name} contiene rutas de prueba inválidas`)
          }
          console.log(`[QA] ${name}: ${step.files.join(', ')}`)
          if (step.files.includes('scripts/test-radiance-integration.mjs')) {
            const npmCli = process.env.npm_execpath
            const command = npmCli ? process.execPath : process.platform === 'win32' ? 'npm.cmd' : 'npm'
            const args = npmCli ? [npmCli, 'run', 'build'] : ['run', 'build']
            const build = await execute(command, args, { cwd: path.join(root, 'modules/century-radiance'), stdio: 'inherit', shell: !npmCli && process.platform === 'win32' })
            if (build.error || build.status !== 0) { console.error('[BLOCKED] QA prerequisite: Century Radiance build failed', build.error?.message || build.status); return build.status || 1 }
          }
          const standalone=step.files.length===1&&step.files[0].endsWith('-electron.mjs')
          const result = await execute(process.execPath, standalone?step.files:['--test', '--test-reporter=tap', ...step.files], { cwd: root, stdio: 'inherit' })
          if(interrupted)return 130
          if (result.error) { console.error(result.error.message); return 1 }
          if (result.status !== 0) return result.status ?? 1
        }
      }
      return 0
    } finally { visited.delete(name) }
  }
  try { process.exitCode = await runGroup(selected) }
  catch (error) { console.error(error.message); process.exitCode = 1 }
  finally {process.removeListener('SIGINT',interrupt)}
}
