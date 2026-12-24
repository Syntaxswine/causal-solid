import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {schedule} from './schedule.mjs'
import {futurePlanner} from './planner.mjs'
import {study} from './study.mjs'

const folder=resolve(process.argv[2]??'runs/order-46')
const report=study()
const inputs={schedules:['section','separate','preserve'].map(schedule),
  crossing:report.crossing,commitment:report.commitment}
const page=readFileSync(new URL('viewer.html.in',import.meta.url),'utf8')
  .replace('/*ENGINE*/',()=>futurePlanner.toString())
  .replace('/*VIEW*/',()=>readFileSync(new URL('viewer.mjs',import.meta.url),'utf8'))
  .replace('/*INPUTS*/',()=>JSON.stringify(inputs).replaceAll('<','\\u003c'))
mkdirSync(folder,{recursive:true})
writeFileSync(join(folder,'order.html'),page)
function save(name,data){
  writeFileSync(join(folder,name+'.json'),JSON.stringify(data,null,2)+'\n')
}
save('results',report)
save('section-first',report.reverse)
save('wait-or-section',report.comparison)
for(const {name,receipt,walks} of report.experiments){
  console.log(name,receipt.recommended,walks.map(w=>w.events.map(e=>e.id).join('→')).join(' / '))
  save(name,receipt)
}
console.log(report.commitment)
