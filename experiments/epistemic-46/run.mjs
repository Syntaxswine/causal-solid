import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {open} from './experiment.mjs'
import {display} from './display.mjs'

const out=resolve(process.argv[2]??'runs/epistemic-46')
const data=display(open())
const json=JSON.stringify(data)
const template=readFileSync(new URL('viewer.html.in',import.meta.url),'utf8')
mkdirSync(out,{recursive:true})
writeFileSync(join(out,'assumptions.html'),template.replace('/*DATA*/',()=>json.replaceAll('<','\\u003c')))
writeFileSync(join(out,'results.json'),JSON.stringify(data,null,2)+'\n')
for(const [lane,{cases}] of Object.entries(data.comparisons)){
  console.log(lane,'minus kept, step 200, mm')
  console.table(cases.map(row=>({rule:row.key,
    '#38':row.final[0].deltaMm,'#44':row.final[1].deltaMm,
    'host of #10':row.timeline.at(-1).hosts.join(' -> ')})))
}
