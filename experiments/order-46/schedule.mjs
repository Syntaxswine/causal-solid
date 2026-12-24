// This bounded schedule is invented. Every component reading comes from
// the verified SIM 286 projections and survives the paired-draw control.
import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {panel} from '../measurement-46/panel.mjs'
import {protocolFor} from '../measurement-46/protocol.mjs'

export function schedule(control='section'){
  assert(['section','preserve','separate'].includes(control))
  const p=panel(1),lab=protocolFor(p,'bench')
  const rows=new Map(p.rows.map(r=>[r.id,r]))
  const slots=[]
  function add(id,label,...ids){
    const sources=ids.map(k=>rows.get(k))
    const step=sources[0].step
    assert(sources.every(r=>r.stable&&r.step===step))
    const components=sources.map(row=>{
      const {cost,effect}=lab.rules.schedule[row.kind]
      const consumes=effect==='consume_after_snapshot'&&control!=='preserve'
      return {id:row.id,side:row.side,cost,consumes,...lab.instrument(row)}
    })
    const values=p.hypotheses.map((_,i)=>sources.map(row=>row.values[i]))
    slots.push({id,label,step,components,values})
  }
  add('A','Length of #38 with #46','kept/139/length/38')
  const pair=['kept/139/census/all','withheld/139/census/all']
  if(control==='separate'){
    add('Bk','Count with #46',pair[0])
    add('Bw','Count without #46',pair[1])
  }else add('B','Count both vuggs',...pair)
  add('C','Count both vuggs','kept/140/census/all','withheld/140/census/all')
  add('D','Length of #38 with #46','kept/157/length/38')
  add('E','Cell 843 without #46','withheld/157/cell/843')
  add('F','Cell 840 without #46','withheld/157/cell/840')
  const spec={version:1,control,source:p.id,scope:p.scope,models:p.hypotheses,effects:p.effects,
    minimumMm:p.floor,withheldSetup:lab.rules.withheldSetup,slots,
    basis:'Invented single-use appointments on two synchronized specimens. Prices in abstract units.',
    contrast:'Step 200 c-axis length of #38 in mm, withheld minus original, undisturbed histories.'}
  return immutable({...spec,id:hash(spec)})
}
