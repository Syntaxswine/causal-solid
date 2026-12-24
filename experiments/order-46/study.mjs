import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {open} from '../epistemic-46/experiment.mjs'
import {schedule} from './schedule.mjs'
import {futurePlanner} from './planner.mjs'

// Walk a completed tree with one named model hidden behind the instrument.
// No branch is chosen from the truth label until the policy is fixed.
export function follow(s,policy,index){
  const events=[]
  let node=policy.tree
  while(node.id){
    const id=node.id
    const value=id==='wait'?null:s.slots.find(a=>a.id===id).values[index]
    const branch=node.branches.find(b=>JSON.stringify(b.value)===JSON.stringify(value))
    assert(branch,'missing contingent branch')
    events.push({id,value})
    node=branch.next
  }
  assert(node.models.includes(s.models[index].id))
  return {events,answer:node.answer}
}

// Examine actual crystal histories only after fixing the plans. This
// threshold crossing explains why waiting changes the paired result.
export function crossing(){
  const data=open()
  return [139,140].map(step=>{
    const c=data.cases['6-skip'].kept.observed.frames.find(f=>f.step===step).crystals.find(x=>x.id===50)
    assert(c.mineral==='ferrimolybdite'&&!c.buried&&!c.dissolved)
    return {model:'6-skip',side:'kept',step,crystal:c.id,cell:c.cell,lengthMm:c.length,detected:c.length>=1}
  })
}

export function study(){
  const experiments=[
    ['first',{},'section'],
    ['oneStep',{deadline:140},'section'],
    ['intact',{deadline:157,budget:5,sections:false},'section'],
    ['sacrifice',{goal:'limit',budget:14},'section'],
    ['direction',{goal:'direction'},'section'],
    ['reversible',{},'preserve'],
    ['separate',{budget:14},'separate']
  ].map(([name,options,control])=>{
    const s=schedule(control),q=futurePlanner(s)
    const receipt=q.receipt(options)
    const walks=s.models.map((m,i)=>{
      const result=follow(s,receipt.action.best,i)
      const final=q.plan(options,result.events)
      assert.equal(final.status,'resolved')
      assert.equal(final.answer,result.answer)
      return {world:m.id,...result,spent:final.state.spent}
    })
    return {name,receipt,walks}
  })
  const s=schedule(),planner=futurePlanner(s)
  const reverse=planner.receipt({},[],'B')
  const comparison=planner.receipt({deadline:157},[{id:'wait'}],'C')
  const result={schema:'order-46/report-1',experiments,reverse,comparison,crossing:crossing()}
  return immutable({...result,commitment:hash(result)})
}
