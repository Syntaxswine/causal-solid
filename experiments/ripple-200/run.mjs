import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {open,display} from './experiment.mjs'

const data=display(open())
const folder=resolve(process.argv[2]??'runs/ripple-200')
mkdirSync(folder,{recursive:true})
const template=readFileSync(new URL('viewer.html.in',import.meta.url),'utf8')
const json=JSON.stringify(data).replaceAll('<','\\u003c')
writeFileSync(join(folder,'ripple.html'),template.replace('/*OBSERVATIONS*/',()=>json))
const profiles=data.profiles.map(({timeline,...result})=>({
  ...result,timeline:timeline.map(({mo:{bands,...mo},...rest})=>({...rest,mo}))
}))
writeFileSync(join(folder,'results.json'),JSON.stringify({pin:data.pin,dims:data.dims,cuts:data.cuts,profiles},null,2)+'\n')
for(const p of profiles){
  const t=p.timeline.at(-1)
  console.log(p.world,{different:t.different,shared:t.shared,overOneUm:t.overOneUm,any:t.any})
  console.table(p.survivors)
  console.table(t.mo.extent.map(({voxels,hops},i)=>({above:data.cuts[i],voxels,hops})))
}
