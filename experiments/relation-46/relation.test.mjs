import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash} from '../four-node/plane.mjs'
import {evidence,intervention} from './evidence.mjs'
import {relationalPlanner} from './planner.mjs'
import {study} from './study.mjs'

const f=evidence(),q=relationalPlanner(f)
const {cases:c,restored,challenge,...rest}=study()
const seven=relationalPlanner(f,'challenge')
const late=c.late.history
test('a single original-vugg measurement decides agreement by 139 for two units',()=>{
  assert.deepEqual(Object.values(c.start.costs).map(v=>v.minimum),[2,3,5,5])
  const t=c.start.costs.equal.plan
  assert.deepEqual([t.id,t.step,t.price],['A',139,2])
  assert.deepEqual(t.branches.map(b=>[b.value[0],b.next.answer]),[[183,true],[179,false]])
  assert.equal(c.early.invariant,true)
  assert.deepEqual(c.early.operands,{A:null,B:null})
  assert.equal(c.other.invariant,false)
  assert.deepEqual(c.other.operands,{A:true,B:false})
  assert.equal(q.query({deadline:139,budget:2}).costs.equal.plan.id,'A')
  assert.equal(q.query({deadline:139,budget:2}).costs.A.minimum,null)
  const short=q.query({budget:1}).costs.equal
  assert.deepEqual([short.minimum,short.shortfall,short.plan],[2,1,null])
})
test('equality survives even with zero funds, no fixed operand and no executable operand plan',()=>{
  assert.deepEqual(c.late.survivors,['5-skip','6-count'])
  assert.deepEqual(c.late.operands,{A:null,B:null})
  assert.equal(c.late.state.spent,5)
  assert.equal(c.late.invariant,true)
  assert.equal(c.late.costs.equal.minimum,0)
  for(const k of ['A','B','joint']){
    assert.equal(c.late.costs[k].plan,null)
    assert.equal(c.late.costs[k].shortfall,1)
  }
  assert.deepEqual(c.late.path.map(x=>x.invariant),[null,null,null,true])
  assert.equal(c.first.invariant,null)
  assert.equal(c.first.costs.equal.plan.id,'D')
})
test('all discordant candidates and all independent reasons for exclusion are retained',()=>{
  const a=c.late.ancestry
  assert.deepEqual(a.excludedDissenters,['6-skip','7-count','7-skip'])
  assert.deepEqual(a.exclusions.map(e=>[e.model,e.conflicts.map(t=>t.id)]),
    [['5-count',['D']],['6-skip',['D']],['7-count',['F','D']],['7-skip',['F','D']]])
  assert.deepEqual(a.minimalReadingSets,[[3]])
  assert.deepEqual(a.redundant,[2])
  assert.deepEqual(c.lengthOnly.survivors,c.late.survivors)
  const redundant=q.query({},[...c.early.history,...late.slice(0,2),late[3]])
  assert.deepEqual(redundant.ancestry.minimalReadingSets,[[0],[3]])
  assert.deepEqual(q.query({target:'reverse'}).ancestry.minimalReadingSets,[[]])
})
test('both possible is distinct from both established and implication is directional',()=>{
  assert.deepEqual(c.compatibility.possibility,{bothTrue:true,bothFalse:true,AOnly:false,BOnly:false})
  assert.equal(c.bothTrue.invariant,null)
  assert.equal(c.bothFalse.invariant,null)
  assert.equal(c.opposite.invariant,false)
  assert.equal(c.implies.invariant,true)
  assert.equal(c.reverse.invariant,true)
  assert.equal(q.query({target:'implies'}).invariant,null)
  assert.equal(q.query({target:'reverse'}).invariant,true)
  assert.equal(q.query({target:'implies'},c.other.history).invariant,false)
  assert.equal(q.query({target:'opposite'},c.other.history).invariant,true)
})
test('restoring real evidence and introducing a synthetic twin each retract the old guarantee',()=>{
  assert.equal(rest.five.invariant,true)
  assert(restored.weakened)
  assert.deepEqual(restored.newlyAdmitted,['6-skip'])
  assert.equal(restored.receipt.invariant,null)
  assert(challenge.weakened)
  assert.deepEqual(challenge.newlyAdmitted,['synthetic-7'])
  assert.deepEqual(challenge.receipt.history,c.late.history)
  assert.equal(challenge.receipt.invariant,null)
  assert.equal(challenge.receipt.costs.equal.minimum,null)
  assert.deepEqual(challenge.receipt.indistinguishable,[['6-count','synthetic-7']])
  assert.equal(seven.query({budget:null,sections:true}).costs.equal.plan,null)
  assert.equal(seven.query({},c.other.history).invariant,false)
  assert.equal(seven.revisit(c.other).weakened,false)
  assert(q.verify(c.late))
  assert(seven.verify(challenge.receipt))
  assert.throws(()=>seven.verify(c.late),/replay/)
  assert.throws(()=>seven.revisit(rest.five),/revision/)
})
test('the intervention changes B in 6-count, with a delayed replacement and checked controls',()=>{
  const x=f.experiment
  assert.deepEqual([x.kind,x.firstLengthDifference,x.outcomeChanged],['causal',136,true])
  assert.deepEqual(x.arms.admit.births,[[50,'ferrimolybdite',135,843]])
  assert.deepEqual(x.arms.veto.births,[[51,'ferrimolybdite',139,840]])
  assert.equal(x.arms.admit.withoutMm,29.99597610047751)
  assert.equal(x.arms.veto.withoutMm,34.62698580877921)
  assert.equal(x.keptMm,33.23816046463714)
  assert(x.arms.admit.shorter&&!x.arms.veto.shorter)
  const changed=JSON.parse(readFileSync(new URL('intervention.json',import.meta.url),'utf8'))
  changed.veto.observed.trace.births[0].registered=true
  assert.throws(()=>intervention(changed),/different intervention/)
})
test('agreement cannot silently license a causal or statistical claim',()=>{
  assert.equal(c.late.kind,'logical')
  assert.equal(c.partial.coverage,'partial')
  assert.deepEqual(c.partial.untested,['5-skip'])
  assert.equal(c.partial.invariant,null)
  assert.equal(c.effect.coverage,'complete')
  assert.deepEqual(c.effect.survivors,['6-count'])
  assert.equal(c.effect.invariant,true)
  assert.equal(c.effect.kind,'causal')
  const missing=q.query({target:'effect'},c.other.history)
  assert.equal(missing.evidence,null)
  assert.equal(missing.invariant,null)
  assert.equal(c.association.kind,'statistical')
  assert.equal(c.association.invariant,null)
  assert.equal(c.association.reason,'no_sampling_model_or_weights')
})
test('unavailable, contradictory and blocked observations never yield vacuous agreement',()=>{
  for(const [h,status] of [[[...late.slice(0,3),{id:'D'}],'unavailable'],
    [[...late.slice(0,3),{id:'D',value:[210]}],'outside_panel'],[[{id:'D',value:[227]}],'blocked']]){
    const r=q.query({},h)
    assert.equal(r.status,status)
    assert.equal(r.survivors,null)
    assert.equal(r.invariant,null)
    assert(q.verify(r))
  }
  assert.throws(()=>q.query({target:'bogus'}))
  assert.throws(()=>q.query({goal:'limit'}))
})
test('exact replay rejects altered scope, relation, ancestry, controls and labels',()=>{
  for(const change of [r=>r.kind='causal',r=>r.propositions.A.birth.id=51,
    r=>r.ancestry.excludedDissenters.pop(),r=>r.invariant=false,r=>r.survivors.pop(),
    r=>r.history[2].value=[1],r=>r.schedule='other',r=>r.candidates[0].A=true]){
    const copy=structuredClone(c.late)
    change(copy)
    assert.throws(()=>q.verify(copy),/replay/)
    assert.throws(()=>seven.revisit(copy),/replay/)
  }
  const {commitment,...body}=study()
  assert.equal(hash(body),commitment)
})
