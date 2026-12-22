import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {input} from '../surface-key/specimen.mjs'
import {study} from './study.mjs'
import {html} from './viewer.mjs'

const folder=resolve(process.argv[2]??'runs/surface-initiative')
mkdirSync(folder,{recursive:true})
const save=(name,value)=>writeFileSync(join(folder,name),value)
const {evidence,lanes,detail}=study(input())
save('evidence.json',JSON.stringify(evidence,null,2)+'\n')
save('two-site.json',JSON.stringify(lanes.map(x=>x.records),null,2)+'\n')
save('six-probe.json',JSON.stringify(detail,null,2)+'\n')
save('coatings.html',html(evidence,lanes))
console.table(evidence.nested.map(({mask,blockers,firstObservedBlocker,recipient})=>
  ({mask,blockers:blockers.join(', '),firstObservedBlocker,recipient})))
console.log(evidence.casesPerDraw,'cases per draw',evidence.commitments)
console.log('Six-probe trace',evidence.sixProbeTrace)
