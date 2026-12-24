import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './questions.mjs'
import {jointPlanner} from './planner.mjs'
import {futurePlanner} from '../order-46/planner.mjs'
import {reachability} from './reach.mjs'

const f=fixture()
const keys=Object.keys(f.questions)
const queries=keys.flatMap((k,i)=>keys.slice(i+1).map(l=>[k,l]))

// Independent oracle. No pair masks, planner state, replay, setup flag or
// policy trees. Jump to any remaining appointment, filter incompatibilities
// by specimen, and minimize the cost of making answer tuples constant.
function minimum(s,questions,deadline,sections){
  const label=s.models.map(m=>questions.map(k=>f.questions[k].answers[m.id]).join('|'))
  const side=(t,k)=>t.components.some(c=>c.side===k)
  function solve(ids,slots,setup){
    if(new Set(ids.map(i=>label[i])).size===1)return 0
    let low=Infinity
    for(const t of slots){
      const outcomes=Map.groupBy(ids,i=>t.values[i].join('/'))
      if(outcomes.size===1)continue
      const remaining=slots.filter(u=>u!==t&&u.step>=t.step&&
        !t.components.some(c=>c.consumes&&side(u,c.side)))
      const bill=t.components.reduce((n,c)=>n+(c.target.crystal?2:c.target.cell===null?6:1),0)
      const next=side(t,'withheld')?0:setup
      const bills=Array.from(outcomes.values(),g=>solve(g,remaining,next))
      low=Math.min(low,bill+setup-next+Math.max(...bills))
    }
    return low
  }
  const slots=s.slots.filter(t=>t.step<=deadline&&(sections||!t.components.some(c=>c.consumes)))
  return solve([0,1,2,3,4,5],slots,2)
}

test('independent minimum costs for all ten question pairs across 3,600 designs',()=>{
  let checked=0
  for(const [control,s] of Object.entries(f.schedules)){
    const p=futurePlanner(s).protocol,r=reachability(s,p)
    const q=jointPlanner(f,control)
    for(const deadline of [139,140,157])for(const sections of [false,true])for(const questions of queries){
      const amount=minimum(s,questions,deadline,sections)
      const want=questions.reduce((n,k)=>n|r.required(f.questions[k]),0)
      for(let budget=0;budget<20;budget++){
        const d=p.design({deadline,sections,budget})
        const {state,pool}=p.replay(d,[])
        const n=r.explore(d,state,pool)
        assert.equal(!!r.best(n.plans,want),budget>=amount,JSON.stringify([control,d,questions,amount]))
        checked++
      }
      // At zero funds the repair must report the real minimum budget
      // even if a preferred unconstrained plan would cost more.
      const t=q.trace({deadline,sections,budget:0,questions})
      assert.equal(t.problemAtStart.extraBudget,Number.isFinite(amount)?amount:null)
      assert.equal(t.problemAtStart.unrestricted!==null,true)
    }
  }
  assert.equal(checked,3600)
})

test('at step 139 for 14 units every feasible set is contained in the split from A or B',()=>{
  const s=f.schedules.section,protocol=futurePlanner(s).protocol
  const reach=reachability(s,protocol),d=protocol.design({budget:14})
  const {state,pool}=protocol.replay(d,[])
  const n=reach.explore(d,state,pool)
  let count=0
  for(let set=0;set<32768;set++){
    let index=0,canA=true,canB=true
    for(const i of pool)for(const j of pool)if(i<j&&set&(1<<index++)){
      canA&&=s.slots[0].values[i][0]!==s.slots[0].values[j][0]
      canB&&=s.slots[1].values[i].join('/')!==s.slots[1].values[j].join('/')
    }
    assert.equal(Boolean(reach.best(n.plans,set)),canA||canB)
    if(canA||canB)count++
  }
  assert.equal(count,16640)
})

test('reversing model and slot storage preserves blame, alternatives and the minimum remedy',()=>{
  const s=f.schedules.section,reverse=a=>[...a].reverse()
  const flipped={...s,models:reverse(s.models),slots:reverse(s.slots).map(t=>({...t,values:reverse(t.values)}))}
  const q=jointPlanner(f),other=jointPlanner({...f,schedules:{section:flipped}})
  const history=[{id:'wait'},{id:'wait'},{id:'F',value:[0]}]
  function summary(r){
    return [r.firstLoss,r.initial.status,r.steps.at(-1).after.status,r.currentProblem?.extraBudget,
      r.steps.at(-1).prevention.map(c=>[c.id,c.plan.worstTotal]).sort()]
  }
  for(const questions of queries){
    const a=q.trace({questions},history),b=other.trace({questions:reverse(questions)},history)
    assert.deepEqual(summary(a),summary(b))
  }
})
