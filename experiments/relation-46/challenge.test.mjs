import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open} from '../epistemic-46/experiment.mjs'
import {identity} from '../epistemic-46/review.mjs'
import {fixture} from '../joint-46/questions.mjs'
import {screen,template} from './challenge/check.mjs'
import {evidence,provisional} from './evidence.mjs'
import {relationalPlanner} from './planner.mjs'

const spec=JSON.parse(readFileSync(new URL('challenge/case.json',import.meta.url),'utf8'))
const s=fixture().schedules.section,raw=open()
function project(model){
  const data=template()
  // These stand-ins exercise ingestion only, never a submitted mechanism.
  for(const k of Object.keys(data))if(data[k]==='')data[k]='archive replay'
  for(const side of ['kept','withheld']){
    const run=raw.cases[model][side].observed
    const target=c=>c.mineral===spec.mineral
    const frame157=run.frames.find(f=>f.step===157).crystals.filter(target)
      .map(({id,cell,buried,dissolved,length})=>({id,cell,buried,dissolved,lengthMm:length}))
    data[side]={complete:true,births:run.crystals.filter(target).map(identity),frame157,
      end38Mm:run.crystals.find(c=>c.id===38).length}
  }
  data.predictedE=s.slots.find(t=>t.id==='E').values[s.models.findIndex(m=>m.id===model)][0]
  return data
}

test('blind case matches the pinned origins, intervention and both exact instruments',()=>{
  const survivors=[]
  for(const [i,m] of s.models.entries()){
    for(const side of ['kept','withheld']){
      const run=raw.cases[m.id][side].observed
      for(const k of ['seed','shapeSeed','scenario','simVersion','commit'])assert.equal(run.origin[k],spec[k])
      assert.equal(run.frames.at(-1).step,spec.endStep)
      assert.equal(run.frames[0].fingerprint,spec.simPrefixFingerprints.both115)
      assert.equal(run.frames[1].fingerprint,spec.simPrefixFingerprints[side+'116'])
    }
    const r=screen(project(m.id))
    for(const id of ['F','D','E'])assert.equal(r[id],s.slots.find(t=>t.id===id).values[i][0],m.id)
    assert.equal(r.A,fixture().questions.without.answers[m.id]==='yes')
    assert.equal(r.B,s.effects[m.id].deltaMm<0)
    if(r.status==='agreement_preserved')survivors.push(m.id)
    else assert.equal(r.status,'observation_mismatch')
  }
  assert.deepEqual(survivors,['5-skip','6-count'])
})

test('screen distinguishes disagreement from missing evidence, identity drift and bad readings',()=>{
  const example=project('6-count')
  const copy=fn=>{const d=structuredClone(example);fn(d);return screen(d)}
  for(const change of [d=>d.withheld.complete=false,d=>d.withheld.frame157.pop(),
    d=>d.withheld.births.find(c=>c.id===50).anchor='different',d=>d.predictedE++,
    d=>d.withheld.births.push(d.withheld.births[0]),d=>d.kept.end38Mm=null])
    assert.equal(copy(change).status,'invalid_or_incomplete')
  assert.equal(screen(template()).status,'invalid_or_incomplete')
  assert.deepEqual(copy(d=>d.kept.frame157.find(c=>c.id===38).lengthMm=22.75).mismatches,['D'])
  const tied=copy(d=>d.withheld.end38Mm=d.kept.end38Mm)
  assert.equal(tied.status,'candidate_counterexample')
  assert.equal(tied.distinctMechanism,'requires_independent_review')
  const reverse=project('5-skip')
  reverse.withheld.end38Mm=reverse.kept.end38Mm-1
  assert.equal(screen(reverse).status,'candidate_counterexample')
})

test('the floor includes exactly one millimeter and a buried or dissolved crystal is invisible',()=>{
  const d=project('7-count')
  const c=d.withheld.frame157.find(c=>c.cell===840)
  c.lengthMm=1
  assert.equal(screen(d).F,1)
  c.buried=true
  assert.equal(screen(d).F,0)
  c.buried=false
  c.dissolved=true
  assert.equal(screen(d).F,0)
  c.dissolved=false
  c.lengthMm=0.999999
  assert.equal(screen(d).F,0)
})

test('a future submission can challenge an old receipt without changing the trusted archive',()=>{
  const original=evidence(),archive=relationalPlanner(original)
  const prior=archive.query({},[{id:'wait'},{id:'wait'},{id:'F',value:[0]},{id:'D',value:[227]}])
  const d=project('5-skip')
  const earlier={A:[183],B:[5,5],C:[5,5]}
  const agreeing=relationalPlanner(provisional(d,earlier),'submitted')
  assert.equal(agreeing.revisit(prior).weakened,false)
  // Adversarial test data only, never an independent proposed mechanism.
  d.withheld.end38Mm=d.kept.end38Mm-1
  assert.throws(()=>provisional(d),/missing or invalid/)
  const trial=provisional(d,earlier)
  const replay=relationalPlanner(trial,'submitted').revisit(prior)
  assert(replay.weakened)
  assert.deepEqual(replay.newlyAdmitted,['submitted-7'])
  assert.equal(replay.receipt.candidates.at(-1).source,'provisional')
  assert.equal(replay.receipt.invariant,null)
  assert.equal(original.panels.submitted,undefined)
  assert(archive.verify(prior))
  assert.throws(()=>agreeing.verify(replay.receipt),/replay/)
  d.withheld.complete=false
  assert.throws(()=>provisional(d,earlier),/screening/)
})
