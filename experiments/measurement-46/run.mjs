import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {panel,floors} from './panel.mjs'
import {planner} from './planner.mjs'
import {protocolFor} from './protocol.mjs'
import {study} from './study.mjs'

const dir=resolve(process.argv[2]??'runs/measurement-46')
const report=study()
const template=readFileSync(new URL('viewer.html.in',import.meta.url),'utf8')
const inputs={panels:floors.map(panel),replays:report.replays,pin:report.commitment}
const page=template.replace('/*PROTOCOL*/',()=>protocolFor.toString())
  .replace('/*PLANNER*/',()=>planner.toString())
  .replace('/*INPUTS*/',()=>JSON.stringify(inputs).replaceAll('<','\\u003c'))
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'measure.html'),page)
writeFileSync(join(dir,'results.json'),JSON.stringify(report,null,2)+'\n')
console.table(report.trials.map(t=>({
  floor:t.floor,model:t.goals[0].tree.id,direction:t.goals[1].tree.id,
  measurements:t.goals[0].challenge.map(r=>r.evidence.length).join(' / ')
})))
for(const {floor,steps,identified} of report.replays){
  const receipt=steps[1].receipt
  const suffix=floor===0?'':'-half-mm'
  planner(panel(floor)).verify(receipt)
  writeFileSync(join(dir,'receipt-843'+suffix+'.json'),JSON.stringify(receipt,null,2)+'\n')
  console.log(floor,'mm',steps.map(s=>[s.observation.id,s.observation.value]),identified)
}
console.log(report.commitment)
