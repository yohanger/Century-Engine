// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Presenta eventos de node:test y registra los resultados de cada comprobación.
import { writeFileSync } from 'node:fs'
import { inspect } from 'node:util'

const states = ['FAIL','ENVIRONMENT','TIMEOUT','CANCELLED','BLOCKED']
export function errorStatus(error) {
  for(let current=error; current; current=current.cause) {
    if(states.includes(current.status)) return current.status
    const match=String(current.message??'').match(/^\[(FAIL|ENVIRONMENT|TIMEOUT|CANCELLED|BLOCKED)\]/)
    if(match) return match[1]
    if(['ERR_MODULE_NOT_FOUND','MODULE_NOT_FOUND'].includes(current.code)) return 'ENVIRONMENT'
    if(current.failureType==='cancelledByParent') return 'CANCELLED'
    if(current.failureType==='testTimeoutFailure') return 'TIMEOUT'
  }
  return 'FAIL'
}
export default async function* reporter(events) {
  const cases=[]
  for await(const {type,data} of events) {
    if(type==='test:dequeue' && data.type!=='suite') yield `[INICIO TEST] ${data.name}\n`
    else if(type==='test:pass'||type==='test:fail') {
      if(data.details?.type==='suite') continue
      const status=data.skip||data.todo?'BLOCKED':type==='test:pass'?'PASS':errorStatus(data.details?.error)
      const error=data.details?.error?inspect(data.details.error,{depth:null,colors:false,maxArrayLength:null,maxStringLength:null}):null
      const result={name:data.name,file:data.file,line:data.line,status,skipped:!!data.skip,todo:!!data.todo,durationMs:data.details?.duration_ms??null,error}
      cases.push(result)
      yield `[FIN TEST] ${status} — ${data.name}${result.durationMs===null?'':` (${result.durationMs.toFixed(2)} ms)`}${data.skip?' [SKIP]':''}${data.todo?' [TODO]':''}\n`
      if(error) yield `${error}\n`
    } else if(type==='test:stdout'||type==='test:stderr') yield data.message
    else if(type==='test:diagnostic') yield `[QA] ${data.message}\n`
    else if(type==='test:summary') {
      const report={counts:data.counts,success:data.success,durationMs:data.duration_ms,cases}
      if(process.env.LF_QA_CASE_REPORT) writeFileSync(process.env.LF_QA_CASE_REPORT,JSON.stringify(report,null,2))
    }
  }
}
