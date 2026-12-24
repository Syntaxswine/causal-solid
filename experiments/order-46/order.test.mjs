import assert from 'node:assert/strict'
import test from 'node:test'
import {open} from '../epistemic-46/experiment.mjs'
import {schedule} from './schedule.mjs'
import {futurePlanner} from './planner.mjs'
import {crossing,follow,study} from './study.mjs'

const s=schedule(),q=futurePlanner(s)
const a={id:'A',value:[183]},b={id:'B',value:[5,6]},wait={id:'wait'}
const pair='6-count / 6-skip'
const choice=(x,id)=>x.choices.find(c=>c.id===id)

test('all counts and lengths match the full histories and matched draws independently',()=>{
  const data=open()
  for(const t of s.slots)for(const [i,m] of s.models.entries())for(const aligned of [true,false]){
    const observed=t.components.map(c=>{
      const side=aligned&&c.side==='withheld'?'aligned':c.side
      const cs=data.cases[m.id][side].observed.frames.find(f=>f.step===t.step).crystals
      if(c.target.crystal){
        assert.equal(c.target.crystal,38)
        return Math.round(10*cs.find(x=>x.id===38).length)
      }
      return cs.filter(x=>x.mineral==='ferrimolybdite'&&!x.dissolved&&!x.buried&&x.length>=1&&
        (c.target.cell===null||x.cell===c.target.cell)).length
    })
    assert.deepEqual(t.values[i],observed)
  }
  assert.deepEqual(crossing().map(c=>[c.step,c.lengthMm.toFixed(3),c.detected]),[[139,'0.909',false],[140,'1.085',true]])
})

test('only A then B guarantees identification in the 139 paired fixture, despite the lower immediate score',()=>{
  const r=q.plan()
  const A=choice(r,'A'),B=choice(r,'B')
  assert.deepEqual([r.recommended,r.completePolicies,A.split.length,B.split.length],['A',1,9,14])
  assert.equal(B.best,null)
  assert.equal(A.best.worstCost,16)
  assert(A.best.tree.branches.every(x=>x.next.id==='B'))
  for(const [i,m] of s.models.entries()){
    const {events,answer}=follow(s,A.best,i)
    assert.equal(answer,m.id)
    const forward=q.plan({},events)
    assert.equal(forward.status,'resolved')
    assert.equal(forward.state.spent,16)
    const reverse=q.plan({},[...events].reverse())
    assert.equal(reverse.status,'blocked')
    assert.deepEqual(reverse.reasons,['consumed_kept'])
    assert.equal(reverse.state.spent,14)
    assert.deepEqual(reverse.state.used,['B'])
  }
  assert.equal(q.plan({},[a,b]).answer,'6-count')
  assert.equal(q.plan({},[{id:'A',value:[179]},b]).answer,'6-skip')
})

test('a lost distinction has a last witness, live alternatives and the opposing predictions it erases',()=>{
  const B=q.receipt({},[],'B').action
  const ambiguous=B.outcomes.find(x=>x.remaining.length===2)
  assert.deepEqual(ambiguous.value,[5,6])
  assert.deepEqual(ambiguous.lost.map(x=>x.pair),[pair])
  assert.deepEqual(ambiguous.lost[0].lastWitnesses,['A','C','D'])
  assert.deepEqual(ambiguous.lost[0].predictions.map(x=>x.deltaMm.toFixed(3)),['-3.242','1.669'])
  assert.equal(B.outcomes.flatMap(x=>x.lost).length,1)
  assert.deepEqual(B.foregone,['A','C','D','E','F'])
  assert.deepEqual(B.future.physical,[])
  assert(ambiguous.physicalFrames.every(f=>f.kept===null&&f.withheld===null))
  const stuck=q.plan({budget:null,deadline:157},[b])
  assert.equal(stuck.status,'no_guarantee')
  assert.deepEqual(stuck.before.unreachable,[pair])
  assert.equal(stuck.choices.length,0)
  const cleared=q.receipt({},[a],'B').action
  assert(cleared.outcomes.every(o=>!o.lost.length))
  assert.deepEqual(q.plan({},[a]).state.kept,{condition:'intact',step:139})
})

test('waiting yields no measurement, expires earlier slots and leaves both specimens alive',()=>{
  const design={deadline:140}
  const r=q.plan(design)
  assert.equal(r.recommended,'wait')
  const W=choice(r,'wait')
  assert.deepEqual(W.split,[])
  assert.deepEqual(W.foregone,['A','B'])
  assert.deepEqual(W.outcomes[0].remaining,r.models)
  assert.equal(W.outcomes[0].value,null)
  assert.equal(W.outcomes[0].lost.length,0)
  assert.deepEqual(W.future.admissible,['C'])
  assert.deepEqual(W.future.physical,['C','D','E','F'])
  assert.equal(W.outcomes[0].physicalFrames[0].kept.step,140)
  const next=q.plan(design,[wait])
  assert.deepEqual([next.recommended,next.state.spent,next.state.withheld.step],['C',0,140])
  assert.equal(choice(next,'C').split.length,15)
  assert.deepEqual(q.plan(design,[wait,a]).reasons,['expired'])
  assert.deepEqual(q.plan(design,[{id:'C',value:[5,6]}]).reasons,['wait_required'])
  assert.throws(()=>q.plan(design,[{id:'wait',value:[5]}]))
  assert.equal(q.plan({},[wait]).status,'blocked')
})

test('a complete plan can preserve both specimens and choose the next cell from the observed length',()=>{
  const d={deadline:157,budget:5,sections:false}
  const start=q.plan(d),choose=q.plan(d,[wait,wait])
  assert.equal(start.recommended,'wait')
  assert.equal(choose.recommended,'D')
  const leaves=choice(choose,'D').best
  assert.deepEqual(leaves.tree.branches.map(b=>[b.value[0],b.next.id??'done']),
    [[228,'done'],[227,'E'],[211,'F'],[210,'done']])
  assert.equal(leaves.worstCost,5)
  for(const [i,m] of s.models.entries()){
    const {events}=follow(s,choice(start,'wait').best,i)
    const final=q.plan(d,events)
    assert.equal(final.answer,m.id)
    assert.equal(final.state.kept.condition,'intact')
    assert.equal(final.state.withheld.condition,'intact')
  }
  const section=q.receipt({deadline:157},[wait],'C').action
  assert.equal(section.best.worstCost,14)
  assert.equal(section.preservingAlternative.tree.id,'wait')
  assert(section.preservingAlternative.ends.every(e=>e.physical.length>0&&e.admissible.length>0))
  assert.equal(q.receipt({deadline:140},[wait],'C').action.preservingAlternative,null)
})

test('a necessary sacrifice is accepted, named and reconsidered when restrictions change',()=>{
  const d={goal:'limit',budget:14}
  const cut=q.receipt(d)
  assert.equal(cut.recommended,'B')
  assert.equal(cut.action.best.worstLost,1)
  assert.equal(cut.action.preservingAlternative,null)
  const final=q.plan(d,[b])
  assert.equal(final.answer,6)
  assert.deepEqual(final.before.unreachable,[pair])
  assert.equal(q.plan({...d,sections:false}).status,'no_guarantee')
  assert.equal(q.plan({...d,goal:'direction'},[b]).status,'no_guarantee')
  const better=q.receipt({...d,budget:16},[],'B')
  assert.equal(better.recommended,'A')
  assert.equal(better.action.preservingAlternative.worstLost,0)
  const limited=q.plan({budget:0})
  assert.equal(limited.status,'no_guarantee')
  assert.equal(limited.before.restricted.length,15)
  assert.equal(limited.before.unreachable.length,0)
  assert.deepEqual(q.plan({budget:2},[b]).reasons,['budget'])
  assert.deepEqual(q.plan({sections:false},[b]).reasons,['section_forbidden'])
})

test('reversing the physical effect alone restores the reverse order',()=>{
  const r=futurePlanner(schedule('preserve'))
  assert.equal(r.plan().recommended,'B')
  for(const [i,m] of s.models.entries()){
    const events=[{id:'A',value:s.slots[0].values[i]},{id:'B',value:s.slots[1].values[i]}]
    assert.equal(r.plan({},events).answer,m.id)
    assert.equal(r.plan({},events.reverse()).answer,m.id)
  }
  assert.deepEqual(r.plan({},[b]).menu.admissible,['A'])
  assert.equal(r.plan({},[b]).before.unreachable.length,0)
})

test('unbundling changes which specimen to section first and can save the other one',()=>{
  const split=schedule('separate'),r=futurePlanner(split),d={budget:14}
  const plan=r.plan(d)
  assert.equal(plan.recommended,'Bw')
  const best=choice(plan,'Bw').best
  assert.deepEqual(best.tree.branches.map(x=>[x.value[0],x.next.id]),[[5,'Bk'],[6,'A'],[7,'Bk']])
  assert.equal(choice(plan,'Bk').best,null)
  for(const [i,m] of split.models.entries()){
    const f=r.plan(d,follow(split,best,i).events)
    assert.equal(f.answer,m.id)
    assert.equal(f.state.spent,m.limit===6?10:14)
    assert.equal(f.state.kept.condition,m.limit===6?'intact':'consumed')
  }
})

test('missing, impossible and blocked evidence stay distinct and receipts reject edited futures',()=>{
  assert.equal(q.plan({},[{id:'B',value:null}]).status,'unavailable')
  assert.equal(q.plan({},[{id:'B',value:[5,4]}]).status,'outside_panel')
  assert.throws(()=>q.plan({},[{id:'B',value:[5]}]))
  assert.throws(()=>q.plan({},[{id:'truth'}]))
  assert.throws(()=>q.plan({goal:'other'}))
  assert.throws(()=>q.plan({bduget:0}))
  const r=q.receipt({},[],'B')
  assert(q.verify(JSON.parse(JSON.stringify(r))))
  for(const mutate of [
    x=>x.action.outcomes[2].lost.pop(),x=>x.action.after.kept.condition='intact',
    x=>x.action.future.physical.push('A'),x=>x.action.price--,x=>x.action.outcomes[0].remaining=[],
    x=>x.recommendedPlan.tree.id='B',x=>x.scope.minimumMm=0,x=>x.context.state.step++
  ]){
    const copy=structuredClone(r)
    mutate(copy)
    assert.throws(()=>q.verify(copy))
  }
  assert.throws(()=>futurePlanner(schedule('preserve')).verify(r))
  const report=study()
  for(const x of report.experiments)assert(futurePlanner(schedule(x.receipt.scope.control)).verify(x.receipt))
})
