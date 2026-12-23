import {key,models,plan,revise,simulator,trial,unknown,current} from './assumptions.mjs'
import {compare,effect,frozen,pin,sensitivity,underUnknown,why} from './experiment.mjs'

function options(slot,choices){
  return Object.fromEntries(Object.entries(choices).map(([id,book])=>[id,current(book,slot)]))
}

function choices(data){
  const limit=options('limit',{sim:simulator(),5:trial(5),6:trial(6),7:trial(7),'?':unknown()})
  const burial=options('countBuried',{sim:simulator(),count:trial(),skip:trial(6,false),'?':unknown()})
  const entries={}
  for(const [left,cap] of Object.entries(limit))for(const [right,rule] of Object.entries(burial)){
    let book=unknown()
    for(const receipt of [cap,rule]){
      const {state,value,basis,slot}=receipt
      if(state!=='unknown')book=revise(book,slot,state==='provisional'?{state,value,basis}:{state,value})
    }
    const binding=plan(book)
    const fixed=['kept','withheld'].map(side=>frozen(data,book,side))
    const ordinary=['kept','withheld'].map(side=>underUnknown(data,book,side,200,38))
    entries[left+'-'+right]={binding,fixed,ordinary,run:binding.inputs?key(binding.inputs):null}
  }
  return {limit,burial,entries}
}

function project(data,m,alternative){
  const book=trial(m.limit,m.countBuried)
  const run=data.cases[key(m)]
  const sides=['kept',alternative]
  const timeline=run.kept.observed.frames.map(({step})=>({
    step,delta:[38,44].map(id=>effect(data,book,id,step,alternative).deltaMm),
    hosts:effect(data,book,10,step,alternative).hosts.map(h=>h?.id??null)
  }))
  const histories=sides.map(side=>{
    const s=run[side].observed
    const gate=why(data,book,side,135,38).gate
    const {firstDecision,firstSample}=compare(data,simulator(),book,side)
    return {terminal:s.terminal,crystals:s.crystals.length,firstDecision,firstSample,
      count:gate.evaluation.count[0],draw:gate.draw??null,blocked:gate.blocked,proposal:gate.proposal??null,
      ids:gate.visited.filter(c=>!c.buried||m.countBuried).map(c=>c.id),
      guests:[8,10,11].map(id=>why(data,book,side,200,id).host)}
  })
  return {key:key(m),...m,histories,timeline,
    final:[38,44].map(id=>effect(data,book,id,200,alternative))}
}

export function display(data){
  const reference=simulator(),twin=trial(5,false)
  const contrast=Object.fromEntries(['kept','withheld','aligned'].map(side=>[side,compare(data,reference,twin,side)]))
  const comparisons={}
  for(const lane of ['withheld','aligned']){
    comparisons[lane]={cases:models.map(m=>project(data,m,lane)),
      early:sensitivity(data,38,116,lane),late:sensitivity(data,38,200,lane)}
  }
  return {pin,origin:data.cases['6-count'].kept.control.origin,choices:choices(data),contrast,comparisons}
}
