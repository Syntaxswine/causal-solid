import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {open,pins,query} from './adapter.mjs'
import {html} from './report.mjs'

const view=open()
const folder=resolve(process.argv[2]??'runs/vugg-packet')
mkdirSync(folder,{recursive:true})
writeFileSync(join(folder,'projection.json'),JSON.stringify(view,null,2)+'\n')
writeFileSync(join(folder,'growth.html'),html(view))
console.log('Vugg parity',view.parity,pins)
console.table(view.candidates.map(c=>({
  id:c.crystalId,mineral:c.mineral,sigma:c.drive.sigma,
  initiative:query(view,c.crystalId).score.finalInitiative,
  requested:c.requestedUm,grant:c.allocation.scaling,grew:c.acceptedUm
})))
