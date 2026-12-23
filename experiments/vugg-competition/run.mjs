import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {open,pins} from './experiment.mjs'
import {fixtures} from './cases.mjs'
import {html,questions} from './report.mjs'

const e=open()
const folder=resolve(process.argv[2]??'runs/vugg-competition')
mkdirSync(folder,{recursive:true})
const answers=Object.fromEntries(Object.keys(fixtures).map(key=>[key,questions(e,key)]))
writeFileSync(join(folder,'answers.json'),JSON.stringify({pins,answers},null,2)+'\n')
writeFileSync(join(folder,'competition.html'),html(e))
console.table(Object.values(answers).flat().map(a=>({
  cell:a.actual.cell,crystal:a.actual.id,without:a.evidence?.neighbor,
  recordedUm:a.actual.acceptedUm,rerunUm:a.alternate?.acceptedUm,deltaUm:a.deltaUm
})))
