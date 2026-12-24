import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {immutable,hash} from '../four-node/plane.mjs'
import {open} from '../epistemic-46/experiment.mjs'
import {panel,histories,floors} from './panel.mjs'
import {planner} from './planner.mjs'

const checks=[
  [0,'samples','e04fb3d5850c7a5f2df2732f53665eacfe9872d31e6d76c64257a0c43875ba26'],
  [0.5,'half-mm','25458a6b292758075baf767e8744b92965ca96b8114cf2b1530121c705b37e0b']
]

// Recompute each recommendation with only the preceding public counts.
// Check how the counts were obtained *after* the final prediction.
export function replay(p,samples){
  const instrument=planner(p),evidence=[],steps=[]
  for(const {observation} of samples){
    const query=instrument.rank({},evidence)
    assert.equal(query.status,'measure')
    const best=query.ranked[0]
    assert.equal(observation.id,best.row.id,'different question')
    assert(Number.isSafeInteger(observation.value))
    evidence.push(observation)
    const after=instrument.rank({},evidence)
    assert(after.models.length>0,'observation outside panel')
    steps.push({receipt:best.receipt,observation,prior:query.models,split:best.split,remaining:after.models})
  }
  const result=instrument.rank({},evidence)
  assert.equal(result.status,'resolved')
  return {steps,identified:result.models[0]}
}

export function validateSamples(p,samples,archive){
  const report=replay(p,samples)
  for(const {observation,origin,executed,seen} of samples){
    const row=p.rows.find(r=>r.id===observation.id)
    const run=archive.cases[report.identified][row.side].observed
    assert.deepEqual(origin,{...run.origin,steps:row.step})
    assert.equal(executed,run.policy)
    const f=run.frames.find(f=>f.step===row.step)
    const expected=f.crystals.filter(c=>c.mineral==='ferrimolybdite'&&!c.buried&&!c.dissolved&&
      c.length>=p.floor&&(row.kind==='census'||row.subject===c.cell))
    assert.deepEqual(seen,expected.map(({id,cell,born,length})=>({id,cell,born,length})))
    assert.equal(seen.length,observation.value)
  }
  return report
}

export function samples(){
  const archive=open()
  return checks.map(([floor,file,pin])=>{
    const raw=JSON.parse(readFileSync(new URL('producer/'+file+'.json',import.meta.url),'utf8'))
    assert.equal(hash(raw),pin,'different observation transcript')
    return {floor,pin,...validateSamples(panel(floor),raw,archive)}
  })
}

// Six masked lookups in the prediction matrix. These check whether the
// strategy discriminates every member, without estimating generalization.
export function challenge(p,options={}){
  const instrument=planner(p)
  return p.hypotheses.map((h,i)=>{
    const evidence=[]
    for(;;){
      const state=instrument.rank(options,evidence)
      assert(state.models.includes(h.id),'eliminated the source')
      if(state.status!=='measure')return {source:h.id,status:state.status,evidence,
        remaining:state.models,directions:state.directions}
      const {row}=state.ranked[0]
      evidence.push(instrument.record(row.id,row.values[i]))
      assert(evidence.length<p.hypotheses.length,'unproductive measurement')
    }
  })
}

export function study(){
  const trials=floors.map(floor=>{
    const p=panel(floor),q=planner(p)
    const stable=p.rows.filter(r=>r.stable).length
    const alternatives=['all',...p.sensorOrder].map(sensor=>{
      const {ranked}=q.rank({sensor})
      const best=ranked[0]
      return {sensor,top:best,ties:ranked.filter(m=>m.split===best.split&&m.worst===best.worst).length}
    })
    const goals=['model','direction'].map(goal=>({
      goal,tree:q.tree({goal}),challenge:challenge(p,{goal})
    }))
    return {floor,id:p.id,total:p.total,constants:p.constants,stable,alternatives,goals}
  })
  const bench=planner(panel(),'bench')
  const choices={budget:6,allowSection:true}
  const cut=bench.record('kept/135/census/all',6)
  const tradeoffs={
    nextOnly:bench.tree({...choices,reserve:false}),
    reserve:bench.tree(choices),
    direction:bench.tree({goal:'direction',budget:4}),
    earlySection:{first:bench.rank({allowSection:true,until:135,reserve:false}).ranked[0].receipt,
      observation:cut,after:bench.tree({allowSection:true,reserve:false},[cut])},
    minimum:floors.flatMap(floor=>['model','direction'].map(goal=>({
      floor,goal,units:planner(panel(floor),'bench').rank({goal,allowSection:true}).minimumUnits
    })))
  }
  const result={schema:'measurement-46/report-2',source:panel().source,tradeoffs,
    equivalent:{kept:histories('kept'),withheld:histories('withheld')},
    trials,replays:samples()}
  return immutable({...result,commitment:hash(result)})
}
