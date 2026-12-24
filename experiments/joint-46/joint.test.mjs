import test from 'node:test'
import assert from 'node:assert/strict'
import {hash} from '../four-node/plane.mjs'
import {fixture} from './questions.mjs'
import {jointPlanner} from './planner.mjs'
import {study} from './study.mjs'

const f=fixture(),q=jointPlanner(f)
const results=study()
const get=name=>results.experiments.find(x=>x.name===name).receipt
const end=r=>r.steps.at(-1)?.after??r.initial
const answers=r=>end(r).individual.map(i=>i.answer)
const detour=get('detour'),trail=detour.history
const waits=trail.slice(0,2),last=detour.steps.at(-1)
const extra=(id,n)=>q.trace({},[...trail,{id,value:[n]}])

test('a registered birth has the same identity on either side of the #46 intervention',()=>{
  assert.deepEqual([f.birth.mineral,f.birth.position,f.birth.born,f.birth.cell],
    ['ferrimolybdite','on molybdenite #22',135,843])
  assert.deepEqual(Object.values(f.questions.with.answers),['no','no','no','yes','yes','yes'])
  assert.deepEqual(Object.values(f.questions.without.answers),['no','no','yes','yes','yes','yes'])
  assert.deepEqual(f.schedules.section.slots.slice(-3).map(t=>t.values.flat()),
    [[228,227,227,211,211,210],[2,2,3,3,3,3],[0,0,0,0,1,1]])
  const {commitment,...report}=results
  assert.equal(hash(report),commitment)
})

test('the cell 840 choice, not either wait, loses a guarantee on the observed branch',()=>{
  assert.equal(detour.firstLoss,2)
  assert.deepEqual(detour.steps.map(t=>[t.action.id,t.risked,t.lost]),
    [['wait',false,false],['wait',false,false],['F',true,true]])
  assert.deepEqual(last.action.outcomes.map(b=>[b.value,b.status]),[[[0],'joint_only_loss'],[[1],'answered']])
  const a=last.after
  assert.equal(a.remaining,2)
  assert.deepEqual([last.action.setup,last.action.price],[2,3])
  assert.deepEqual([a.state.kept.condition,a.state.withheld.condition],['intact','intact'])
  assert.deepEqual(a.individual.map(i=>[i.plan.tree.id,i.plan.furtherCost]),[['D',2],['E',1]])
  assert.equal(a.joint,null)
  assert.deepEqual(a.models,['5-count','5-skip','6-count','6-skip'])
  const {conflicts,allPairs}=last.diagnosis
  assert.equal(allPairs.individual.length,6)
  assert.deepEqual([allPairs.achievableSets,allPairs.totalSets],[40,64])
  assert.deepEqual(conflicts.map(c=>c.map(x=>[x.pair,x.separates,x.questions])),[
    [['5-skip / 6-count',['E'],['without']],['6-count / 6-skip',['D'],['with']]]])
})

test('the lost guarantee can be rescued by luck, but never for the shipped model on this branch',()=>{
  assert.deepEqual(last.after.possibleIn,['5-count','5-skip','6-skip'])
  const d=extra('D',227),e=extra('E',3)
  assert.deepEqual(end(d).models,['5-skip','6-count'])
  assert.deepEqual(answers(d),['no',null])
  assert.deepEqual(end(e).models,['6-count','6-skip'])
  assert.deepEqual(answers(e),[null,'yes'])
  for(const r of [d,e]){
    assert.equal(r.firstLoss,2)
    assert.equal(end(r).status,'individual_loss')
    assert.equal(r.currentProblem.extraBudget,1)
  }
  const lucky=extra('E',2)
  assert.equal(lucky.firstLoss,2)
  assert(lucky.steps.at(-1).restored)
  assert.deepEqual(answers(lucky),['no','no'])
  assert.equal(lucky.currentProblem,null)
  const other=get('fortunate')
  assert.equal(other.firstLoss,null)
  assert(other.steps.at(-1).risked)
  assert.deepEqual(answers(other),['yes','yes'])
  assert.deepEqual(last.action,other.steps.at(-1).action)
})

test('both replacements preserve the prefix and succeed across every outcome for five units',()=>{
  assert.deepEqual(last.prevention.map(x=>x.id),['D','E'])
  assert.deepEqual(last.prevention,q.trace({},waits).available.filter(c=>c.plan))
  const [length,scan]=last.prevention.map(c=>c.plan.tree)
  assert.deepEqual(length.branches.map(b=>b.next.id??null),[null,'E',null,null])
  assert.deepEqual(scan.branches.map(b=>b.next.id??null),[null,'D'])
  const walks=results.walks.filter(x=>x.name==='detour')
  assert.equal(walks.length,12)
  assert.equal(new Set(walks.map(w=>w.opening+w.world)).size,12)
  for(const w of walks){
    assert.deepEqual(w.history.slice(0,2),waits)
    assert(w.total<=5)
  }
  for(const name of ['length','local']){
    const r=get(name)
    assert.deepEqual(answers(r),['no','yes'])
    assert.equal(end(r).state.spent,5)
    assert.equal(r.firstLoss,null)
  }
  // Two worlds still agree on both questions. Identifying one is unnecessary.
  const tie=q.trace({},[...waits,{id:'D',value:[211]}])
  assert.deepEqual(end(tie).models,['6-skip','7-count'])
  assert.deepEqual(answers(tie),['yes','yes'])
})

test('one more unit rescues the same specimens after F, without another setup fee',()=>{
  const {extraBudget,funded}=last.diagnosis
  assert.equal(extraBudget,1)
  assert.deepEqual([funded.worstTotal,funded.furtherCost],[6,3])
  assert.equal(end(q.trace({budget:6},trail)).joint.worstTotal,6)
  assert.equal(get('funded').firstLoss,null)
  assert.deepEqual(answers(get('funded')),['no','yes'])
  assert.equal(end(get('funded')).state.spent,6)
  assert.equal(q.trace({budget:4},waits).initial.status,'joint_only_loss')
})

test('physical loss survives unlimited funding, time and permission, and has an earlier remedy',()=>{
  const cut=get('section'),problem=cut.currentProblem
  assert.equal(cut.firstLoss,0)
  assert.equal(end(cut).status,'individual_loss')
  assert.deepEqual(answers(cut),[null,'yes'])
  assert.deepEqual(end(cut).possibleIn,[])
  assert.equal(problem.unrestricted,null)
  assert.equal(problem.extraBudget,null)
  assert.deepEqual(problem.later,[])
  assert.equal(end(q.trace({budget:null,sections:true},cut.history)).status,'individual_loss')
  assert.deepEqual(cut.steps[0].prevention.map(c=>c.id),['A'])
  assert.deepEqual(results.walks.filter(w=>w.name==='section').map(w=>w.total),[16,16,16,2,2,2])
  for(const name of ['beforeCut','preserve'])assert.deepEqual(answers(get(name)),['no','yes'])
})

test('initial constraints are not attributed to the first reading',()=>{
  const r=get('initial')
  assert.equal(r.initial.status,'joint_only_loss')
  const {allPairs,later,extraBudget}=r.problemAtStart
  assert.deepEqual([allPairs.individual.length,allPairs.achievableSets,allPairs.totalSets,
    allPairs.conflicts.length],[15,16640,32768,6])
  assert.equal(extraBudget,2)
  assert.equal(later[0].deadline,140)
  assert.equal(later[0].plan.worstTotal,14)
  const futile=q.trace(r.design,get('section').history)
  assert.equal(futile.firstLoss,null)
  assert.equal(futile.steps[0].risked,false)
  assert.equal(futile.currentProblem.unrestricted,null)
  assert.equal(end(get('tomorrow')).state.spent,14)
  assert.equal(end(get('separate')).state.spent,10)
  assert.equal(jointPlanner(f,'preserve').trace(r.design).initial.joint,null)
})

test('a missing reading, an impossible result and a blocked procedure have no fabricated blame',()=>{
  for(const [event,status] of [[{id:'F'},'unavailable'],[{id:'F',value:[2]},'outside_panel'],[{id:'B'},'blocked']]){
    const r=q.trace({},[...waits,event])
    assert.equal(r.status,status)
    assert.equal(r.index,2)
    assert(!Object.hasOwn(r,'firstLoss'))
    assert(q.verify(r))
  }
  assert.throws(()=>q.trace({},[...waits,{id:'F',value:[]}]),/observation/)
  assert.throws(()=>q.trace({questions:['with','with']}),/query/)
  assert.throws(()=>q.trace({questions:['with','unknown']}),/query/)
  assert.throws(()=>q.trace({budget:-1}),/design/)
  assert.throws(()=>q.trace({goal:'direction'}),/query/)
  assert.throws(()=>jointPlanner(f,'other'),/protocol/)
})

test('verify every full receipt and reject substituted explanations and alternatives',()=>{
  for(const {receipt:r} of results.experiments)
    assert(jointPlanner(f,r.control).verify(JSON.parse(JSON.stringify(r))))
  for(const mutate of [
    r=>r.firstLoss=0,
    r=>r.history[2].value=[1],
    r=>r.steps[2].prevention[0].plan.tree.branches.pop(),
    r=>r.steps[2].diagnosis.conflicts.pop(),
    r=>r.currentProblem.extraBudget=0,
    r=>r.fixture='substitution',
    r=>r.initial.individual[0].plan=null
  ]){
    const copy=structuredClone(detour)
    mutate(copy)
    assert.throws(()=>q.verify(copy),/replay/)
  }
  assert.throws(()=>jointPlanner(f,'preserve').verify(detour),/replay/)
})
