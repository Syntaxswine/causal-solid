// Exact, bounded search under a declared menu of physical edits. Evaluate
// whole races again, including rival sites. Do not assume monotonicity of
// the draw, or infer a sufficient repair from the first obstruction.
import assert from 'node:assert/strict'

export function alternatives(moves,evaluate){
  const ids=[...new Set(moves)].sort()
  assert(ids.length<=12,'repair search exceeds the fixture bound')
  let sets=[[]]
  for(const id of ids)sets=sets.concat(sets.map(s=>[...s,id]))
  return sets.sort((a,b)=>a.length-b.length).map(changes=>({changes,...evaluate(changes)}))
}

export function minimal(trials,goal){
  const sets=[]
  for(const trial of trials){
    if(!goal(trial))continue
    if(sets.some(set=>set.every(id=>trial.changes.includes(id))))continue
    sets.push(trial.changes)
  }
  return {status:!sets.length?'unreachable_with_these_edits':!sets[0].length?'already':'repairable',sets}
}

export function editable(encounters){
  return encounters.flatMap(e=>e.access.blockers)
    .filter(b=>b.kind==='coating'||b.kind==='transport').map(b=>b.id)
}
export function explain(encounters,allocation,rerun){
  const trials=alternatives(editable(encounters),changes=>changes.length?rerun(changes):allocation)
  const singles=new Map(trials.filter(t=>t.changes.length===1).map(t=>[t.changes[0],t]))
  const repairs=encounters.map(e=>{
    const admitted=t=>t.outcomes.find(o=>o.site===e.id).admitted
    const allocated=t=>t.winner===e.id
    e.access.blockers=e.access.blockers.map(b=>{
      const alone=singles.get(b.id)
      return {...b,removalAloneSufficient:alone?admitted(alone):null,
        removalAloneWins:alone?allocated(alone):null}
    })
    return {site:e.id,admission:minimal(trials,admitted),allocation:minimal(trials,allocated)}
  })
  return {edits:[...singles.keys()],worlds:trials.length,repairs}
}

// Read one authenticated (or freshly computed) event, keeping the other
// bids in view. A missing encounter is different from a recorded rejection.
export function query(record,site){
  const outcome=record?.outcome?.outcomes.find(e=>e.site===site)
  const cause=record?.causes?.find(e=>e.id===site)
  const repair=record?.counterfactual?.repairs.find(e=>e.site===site)
  if(!outcome||!cause||!repair)return {site,status:'unavailable'}
  const {winner,total,draw,outcomes}=record.outcome
  return {site,status:'recorded',outcome,causal:{...cause,competition:{winner,total,draw,
    bids:outcomes.filter(e=>e.admitted).map(({site,interval})=>({site,interval}))}},
    counterfactual:repair}
}
