import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {fixture} from './questions.mjs'
import {jointPlanner} from './planner.mjs'

export function study(){
  const f=fixture()
  const planners=Object.fromEntries(Object.keys(f.schedules).map(k=>[k,jointPlanner(f,k)]))
  const recorded='6-count'
  const late={budget:5,deadline:157,sections:false}
  const early={budget:16,deadline:139,sections:true}
  const limited={...early,budget:14}
  const steps=['wait','wait']
  const trials=[
    ['detour',late,[...steps,'F']],
    ['length',late,[...steps,'D','E']],
    ['local',late,[...steps,'E','D']],
    ['funded',{...late,budget:6},[...steps,'F','D','E']],
    ['fortunate',late,[...steps,'F'],'section','7-count'],
    ['section',early,['B']],
    ['beforeCut',early,['A','B']],
    ['preserve',early,['B','A'],'preserve'],
    ['initial',limited,[]],
    ['tomorrow',{...limited,deadline:140},['wait','C']],
    ['separate',limited,['Bw','A'],'separate']
  ]
  function event(s,id,world){
    return {id,value:id==='wait'?null:s.slots.find(t=>t.id===id).values[s.models.findIndex(m=>m.id===world)]}
  }
  const experiments=trials.map(([name,design,ids,control='section',example=recorded])=>{
    const s=f.schedules[control],q=planners[control]
    const receipt=q.trace(design,ids.map(id=>event(s,id,example)))
    assert.equal(receipt.status,'ok')
    assert(q.verify(receipt))
    return {name,example,receipt}
  })
  // Hold the prefix fixed. Walk every prevention tree with each survivor
  // hidden behind the instruments, then check both answers at every leaf.
  const walks=[]
  for(const {name,receipt:r} of experiments){
    if(r.firstLoss===null)continue
    const prefix=r.history.slice(0,r.firstLoss)
    const s=f.schedules[r.control],q=planners[r.control]
    const prior=r.steps[r.firstLoss-1]?.after??r.initial
    for(const a of r.steps[r.firstLoss].prevention)for(const world of prior.models){
      const history=[...prefix]
      let node=a.plan.tree
      while(node.id){
        const e=event(s,node.id,world)
        history.push(e)
        node=node.branches.find(b=>JSON.stringify(b.value)===JSON.stringify(e.value)).next
      }
      const check=q.trace(r.design,history)
      const end=check.steps.at(-1).after
      assert.equal(end.status,'answered')
      assert.equal(check.firstLoss,null)
      assert.deepEqual(node.models,end.models)
      const answers=end.individual.map(i=>i.answer)
      assert.deepEqual(answers,r.design.questions.map(k=>f.questions[k].answers[world]))
      walks.push({name,world,opening:a.id,history,answers,total:end.state.spent})
    }
  }
  const result={schema:'joint-46/report-1',fixture:f.id,scope:f.scope,birth:f.birth,
    questions:f.questions,experiments,walks}
  return immutable({...result,commitment:hash(result)})
}
