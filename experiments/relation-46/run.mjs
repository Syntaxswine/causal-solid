import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {futurePlanner} from '../order-46/planner.mjs'
import {reachability} from '../joint-46/reach.mjs'
import {relationalPlanner} from './planner.mjs'
import {evidence} from './evidence.mjs'
import {study} from './study.mjs'

const dest=resolve(process.argv[2]??'runs/relation-46')
mkdirSync(dest,{recursive:true})
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const report=study(),data=JSON.parse(read('intervention.json'))
const lengths=Object.fromEntries(['admit','veto'].map(k=>[k,data[k].observed.trace.lengths]))
const histories=Object.fromEntries(['start','early','other','first','late','isolated'].map(k=>[k,report.cases[k].history]))
const inputs={evidence:evidence(),histories,lengths,commitment:report.commitment}
const page=read('viewer.html.in')
  .replace('/*PLANNERS*/',()=>[futurePlanner,reachability,relationalPlanner].map(fn=>fn.toString().replaceAll('\r\n','\n')).join('\n'))
  .replace('/*VIEW*/',()=>read('viewer.mjs'))
  .replace('/*INPUTS*/',()=>JSON.stringify(inputs).replaceAll('<','\\u003c'))
writeFileSync(join(dest,'relation.html'),page)
const save=(k,data)=>writeFileSync(join(dest,k+'.json'),JSON.stringify(data,null,2)+'\n')
save('results',report)
save('agreement',report.cases.late)
save('revision',report.challenge)
save('effect',report.cases.effect)
console.log('Worst-case prices',Object.fromEntries(Object.entries(report.cases.start.costs).map(([k,p])=>[k,p.minimum])))
console.log('Veto minus admission',inputs.evidence.experiment.changeMm,'mm')
console.log(report.commitment)
