import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {futurePlanner} from '../order-46/planner.mjs'
import {fixture} from './questions.mjs'
import {reachability} from './reach.mjs'
import {jointPlanner} from './planner.mjs'
import {study} from './study.mjs'

const folder=resolve(process.argv[2]??'runs/joint-46')
const report=study()
const trials=Object.fromEntries(report.experiments.map(({name,example,receipt})=>{
  const {design,control,history}=receipt
  console.log(name,receipt.firstLoss===null?'—':history[receipt.firstLoss].id,
    (receipt.steps.at(-1)?.after??receipt.initial).status)
  return [name,{example,design,control,history}]
}))
const inputs={fixture:fixture(),trials,commitment:report.commitment}
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n')
const page=read('viewer.html.in')
  .replace('/*PLANNERS*/',()=>[futurePlanner,reachability,jointPlanner].map(fn=>fn.toString().replaceAll('\r\n','\n')).join('\n'))
  .replace('/*VIEW*/',()=>read('viewer.mjs'))
  .replace('/*INPUTS*/',()=>JSON.stringify(inputs).replaceAll('<','\\u003c'))
mkdirSync(folder,{recursive:true})
writeFileSync(join(folder,'together.html'),page)
function save(file,obj){ writeFileSync(join(folder,file+'.json'),JSON.stringify(obj,null,2)+'\n') }
save('decision',report.experiments[0].receipt)
save('results',report)
console.log(report.walks.length,'alternative paths verified')
console.log(report.commitment)
