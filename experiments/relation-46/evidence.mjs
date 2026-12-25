import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {open} from '../epistemic-46/experiment.mjs'
import {identity} from '../epistemic-46/review.mjs'
import {fixture} from '../joint-46/questions.mjs'
import {screen} from './challenge/check.mjs'

export const pin='5d68c90e5f5efd4694a6c5451ad7cfd60c4df8369bf27d0d03bfb56dc9c01c5d'
const raw=()=>JSON.parse(readFileSync(new URL('intervention.json',import.meta.url),'utf8'))
export function intervention(data=raw()){
  assert.equal(hash(data),pin,'different intervention evidence')
  const prior=open().cases['6-count']
  const reference=prior.withheld.observed
  const frames=reference.frames.slice(2) // steps 117 through 200
  const length=run=>run.crystals.find(c=>c.id===38).length
  const keptMm=length(prior.kept.observed)
  const arms={}
  for(const arm of ['admit','veto']){
    const {control,observed}=data[arm]
    const {summary,trace}=observed
    assert.deepEqual(summary,control.summary)
    assert.equal(summary.policy,control.executed)
    assert.notEqual(control.executed,observed.executed)
    assert.equal(summary.arm,arm)
    assert.deepEqual(summary.source,reference.origin)
    assert.equal(trace.prefix,hash(frames.slice(0,18)))
    assert.equal(trace.lengths.length,66)
    assert.equal(trace.lengths.at(-1),summary.lengthMm)
    const first=trace.births[0]
    assert.deepEqual(identity(first.proposal),fixture().birth)
    assert.equal(first.registered,arm==='admit')
    assert.deepEqual(summary.after,trace.births.filter(b=>b.registered).map(({proposal:p})=>
      [p.id,p.mineral,p.born,p.cell]))
    if(arm==='admit'){
      for(const k of ['policy','terminal','fluid'])assert.equal(summary[k],reference[k])
      assert.equal(summary.inventory,hash(reference.crystals))
      assert.equal(trace.frames,hash(frames))
      assert.deepEqual(trace.lengths,frames.slice(18).map(length))
    }
    arms[arm]={registered:first.registered,withoutMm:summary.lengthMm,
      deltaMm:summary.lengthMm-keptMm,shorter:summary.lengthMm<keptMm,
      births:summary.after,terminal:summary.terminal,policy:summary.policy}
  }
  const x=data.admit.observed.trace,y=data.veto.observed.trace
  assert.deepEqual(x.births[0].proposal,y.births[0].proposal)
  assert.equal(x.births[0].rng,y.births[0].rng)
  assert.notEqual(arms.admit.policy,arms.veto.policy)
  const first=x.lengths.findIndex((n,i)=>n!==y.lengths[i])
  return immutable({kind:'causal',candidate:'6-count',pin,keptMm,arms,
    action:'With #46 withheld, toggle registration of the same #50 proposal at step 135.',
    prefix:{first:117,last:134,digest:x.prefix},proposal:x.births[0].proposal,proposalRng:x.births[0].rng,
    firstLengthDifference:first<0?null:first+135,changeMm:arms.veto.withoutMm-arms.admit.withoutMm,
    outcomeChanged:arms.admit.shorter!==arms.veto.shorter,
    boundary:'Total effect in the shipped model at one seed. Later registrations and random draws can change.'})
}

function panel(name,rows,source,propositions,parent){
  const body={name,parent:parent?.id??null,source,propositions,
    rows:rows.map(row=>({...row,B:row.withoutMm<row.keptMm}))}
  return {...body,id:hash(body)}
}

let cached
export function evidence(){
  if(cached)return cached
  const f=fixture(),s=f.schedules.section
  const propositions={
    A:{title:'Did #50 form without #46?',definition:'The withheld run registered this ferrimolybdite birth at step 135.',birth:f.birth},
    B:{title:'Did withholding #46 shorten #38?',definition:'At step 200 the c-axis of #38 is strictly shorter in the withheld run than in the original, using unrounded lengths in mm.'}
  }
  const six=s.models.map(({id},i)=>{
    const {keptMm,withoutMm}=s.effects[id]
    const A=f.questions.without.answers[id]
    assert(['yes','no'].includes(A))
    assert.equal(withoutMm<keptMm,f.questions.direction.answers[id]==='shorter')
    return {id,A:A==='yes',keptMm,withoutMm,source:'SIM 286',
      values:Object.fromEntries(s.slots.map(t=>[t.id,t.values[i]]))}
  })
  const five=panel('holdout',six.filter(r=>r.id!=='6-skip'),s.id,propositions)
  const base=panel('archive',six,s.id,propositions,five)
  // A deliberately unobservable late change for falsification only.
  // No data from either actual intervention arm enter this invented row.
  const twin={...six.find(r=>r.id==='6-count'),id:'synthetic-7',source:'invented',withoutMm:34}
  const seven=panel('challenge',[...six,twin],s.id,propositions,base)
  const experiment=intervention()
  const body={schema:'relation-46/inputs-1',scope:f.scope,schedule:s,experiment,
    panels:{holdout:five,archive:base,challenge:seven}}
  cached=immutable({...body,id:hash(body)})
  return cached
}

// What if this submission is admitted? Never change the archive. The
// blind check needs only F and D. Planning across the full schedule also
// needs the other readings. Never borrow them from an archived world.
export function provisional(submission,earlier){
  const result=screen(submission)
  assert(['candidate_counterexample','agreement_preserved'].includes(result.status),'submission failed screening')
  const {id:unused,...base}=evidence(),parent=base.panels.archive
  const values={D:[result.D],E:[result.E],F:[result.F]}
  for(const slot of base.schedule.slots.filter(s=>s.step<157)){
    const v=earlier?.[slot.id]
    assert(Array.isArray(v)&&v.length===slot.components.length&&
      v.every(n=>Number.isSafeInteger(n)&&n>=0),'missing or invalid reading '+slot.id)
    values[slot.id]=[...v]
  }
  const row={id:'submitted-7',source:'provisional',submission:hash({submission,earlier}),
    keptMm:submission.kept.end38Mm,withoutMm:submission.withheld.end38Mm,A:result.A,values}
  const submitted=panel('submitted',[...parent.rows,row],parent.source,parent.propositions,parent)
  const body={...base,panels:{...base.panels,submitted}}
  return immutable({...body,id:hash(body)})
}
