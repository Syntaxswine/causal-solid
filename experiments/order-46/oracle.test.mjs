import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule} from './schedule.mjs'
import {futurePlanner} from './planner.mjs'
import {follow} from './study.mjs'

// Independent feasibility oracle. A state is just a set of surviving
// worlds and a multiset of unused tests. Jump directly to any remaining
// appointment and drop incompatible tests. Charge the second run once.
// It ignores the planner's preservation objectives and only asks whether
// a complete strategy exists under a cap.
function minimum(s,goal,deadline,sections){
  const destructive=t=>t.components.some(c=>c.consumes)
  const uses=(t,side)=>t.components.some(c=>c.side===side)
  function solve(ids,menu,started){
    const answers=ids.map(i=>s.models[i][goal==='model'?'id':goal])
    if(answers.every(x=>x===answers[0]))return 0
    let best=Infinity
    for(const t of menu){
      const classes=new Map()
      for(const i of ids){
        const key=t.values[i].join(',')
        if(!classes.has(key))classes.set(key,[])
        classes.get(key).push(i)
      }
      if(classes.size<2)continue
      const nextMenu=menu.filter(other=>other!==t&&other.step>=t.step&&
        !t.components.some(c=>c.consumes&&uses(other,c.side)))
      const second=uses(t,'withheld')
      const price=t.components.reduce((n,c)=>n+(c.target.crystal?2:c.target.cell===null?6:1),0)
      const worst=Math.max(...[...classes.values()].map(group=>solve(group,nextMenu,started||second)))
      best=Math.min(best,price+(second&&!started?2:0)+worst)
    }
    return best
  }
  return solve(s.models.map((_,i)=>i),s.slots.filter(t=>t.step<=deadline&&(sections||!destructive(t))),false)
}

test('independent minimum cost bounds agree across 1,080 designs, including every masked funded route',()=>{
  let checked=0
  for(const mode of ['section','preserve','separate']){
    const s=schedule(mode),planner=futurePlanner(s)
    for(const goal of ['model','limit','direction'])for(const deadline of [139,140,157])
    for(const sections of [true,false]){
      const price=minimum(s,goal,deadline,sections)
      for(let budget=0;budget<20;budget++){
        const d={goal,deadline,sections,budget}
        const r=planner.plan(d)
        assert.equal(r.status==='planned',budget>=price,JSON.stringify([mode,d,price]))
        checked++
        if(!r.recommended)continue
        const policy=r.choices.find(x=>x.id===r.recommended).best
        assert(policy.worstCost>=price&&policy.worstCost<=budget&&policy.finish<=deadline)
        for(const [i,m] of s.models.entries()){
          const {events,answer}=follow(s,policy,i)
          assert.equal(answer,goal==='model'?m.id:m[goal])
          const final=planner.plan(d,events)
          assert.equal(final.status,'resolved')
          assert.equal(final.answer,answer)
          assert(final.state.spent<=budget)
        }
      }
    }
  }
  assert.equal(checked,1080)
})

test('reading order in storage does not decide the physical order of the experiments',()=>{
  for(const mode of ['section','separate','preserve']){
    const s=schedule(mode)
    const reverse=xs=>[...xs].reverse()
    const flipped={...s,models:reverse(s.models),slots:reverse(s.slots).map(t=>({...t,values:reverse(t.values)}))}
    for(const deadline of [139,140,157])for(const goal of ['model','limit','direction']){
      const summary=r=>[r.recommended,r.completePolicies,
        r.choices.map(c=>[c.id,c.split.length,c.best?.worstCost,c.best?.worstLost]).sort()]
      assert.deepEqual(summary(futurePlanner(s).plan({goal,deadline})),summary(futurePlanner(flipped).plan({goal,deadline})))
    }
  }
})
