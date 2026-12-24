import {futurePlanner} from '../order-46/planner.mjs'
import {reachability} from './reach.mjs'

// The input is a sequence of readings. No true model is supplied to this query.
// The same pure implementation also runs in the offline viewer.
export function jointPlanner(fixture,control='section'){
  if(!Object.hasOwn(fixture.schedules,control))throw Error('unknown protocol')
  const s=fixture.schedules[control]
  const {protocol}=futurePlanner(s)
  const reach=reachability(s,protocol)
  const id=i=>s.models[i].id
  const clocks=[...new Set(s.slots.map(t=>t.step))].sort((a,b)=>a-b)
  const policy=(p,node)=>p?{worstTotal:p.worstTotal,furtherCost:p.worstTotal-node.state.spent,
    worstLostPairs:p.rank[0],tree:p.tree}:null

  function trace(options={},history=[]){
    const {questions=['with','without'],...limits}=options
    if(!Array.isArray(questions)||questions.length!==2||new Set(questions).size!==2||
       questions.some(k=>typeof k!=='string'||!Object.hasOwn(fixture.questions,k))||
       Object.hasOwn(limits,'goal')||!Array.isArray(history))throw Error('invalid joint query')
    const d=protocol.design({deadline:157,budget:5,sections:false,...limits})
    const design={questions,deadline:d.deadline,budget:d.budget,sections:d.sections}
    const input={schema:'joint-46/trace-1',fixture:fixture.id,schedule:s.id,scope:s.scope,control,design,history}
    const valid=protocol.replay(d,history)
    if(valid.status!=='ok'){
      const {pool,...error}=valid
      return structuredClone({...input,...error,models:pool.map(id)})
    }

    const labels=questions.map(k=>fixture.questions[k])
    const needs=labels.map(reach.required)
    const target=needs[0]|needs[1]
    const want=node=>target&node.active
    const succeeds=node=>!!reach.best(node.plans,want(node))
    function status(node){
      if(!want(node))return 'answered'
      if(succeeds(node))return 'guaranteed'
      return needs.every(bits=>reach.best(node.plans,bits&node.active))?'joint_only_loss':'individual_loss'
    }
    function inspect(node){
      const {state,pool,menu,active,plans}=node
      const individual=questions.map((name,i)=>{
        const q=labels[i],bits=active&needs[i]
        return {name,title:q.title,answer:bits?null:q.answers[id(pool[0])],
          plan:policy(reach.best(plans,bits),node)}
      })
      // A favorable leaf for i must separate i from every world with a
      // different answer. This weaker, retrospective check is never used
      // to select an action or to certify a guarantee.
      const possibleIn=pool.filter(i=>reach.best(plans,want(node)&reach.incident(i))).map(id)
      return {state,models:pool.map(id),menu,status:status(node),individual,possibleIn,
        remaining:d.budget===null?null:d.budget-state.spent,
        joint:policy(reach.best(plans,want(node)),node)}
    }
    function alternatives(node){
      return node.actions.map(a=>({
        ...a.move,plan:policy(reach.best(a.choices,want(node)),node),
        outcomes:a.branches.map(b=>({value:b.value,models:b.members.map(id),status:status(b.node)}))
      }))
    }

    function explain(node){
      const {state,pool,menu}=node
      const needed=want(node)
      // Keep earlier readings, spent money, consumed samples and missed
      // appointments fixed. Only relax a stated limit, never undo history.
      const retry=(deadline,budget,sections)=>{
        const next=reach.explore({...d,deadline,budget,sections},state,pool)
        return policy(reach.best(next.plans,needed),next)
      }
      // The preferred unconstrained plan may pay more to preserve evidence.
      // Search the feasible budget boundary separately.
      let funded=retry(d.deadline,null,d.sections)
      if(funded&&d.budget!==null){
        let low=d.budget,high=funded.worstTotal
        while(high>low+1){
          const cap=Math.floor((low+high)/2)
          const plan=retry(d.deadline,cap,d.sections)
          if(plan){high=plan.worstTotal;funded=plan}
          else low=cap
        }
      }
      const later=clocks.filter(t=>t>d.deadline).map(deadline=>({
        deadline,plan:retry(deadline,d.budget,d.sections)
      })).filter(x=>x.plan)
      const unrestricted=retry(clocks.at(-1),null,true)
      const conflicts=reach.conflicts(node,needed).map(core=>core.map(pair=>{
        const bit=1<<reach.all.indexOf(pair)
        const [a,b]=pair.split(' / ')
        const separates=s.slots.filter(t=>menu.admissible.includes(t.id)&&
          JSON.stringify(t.values[s.models.findIndex(m=>m.id===a)])!==
          JSON.stringify(t.values[s.models.findIndex(m=>m.id===b)])).map(t=>t.id)
        return {pair,separates,questions:questions.filter((_,i)=>needs[i]&bit),
          alone:policy(reach.best(node.plans,bit),node)}
      }))
      return {conflicts,allPairs:reach.census(node),funded,
        extraBudget:funded&&d.budget!==null?Math.max(0,funded.worstTotal-d.budget):null,
        later,unrestricted}
    }

    const start=protocol.replay(d,[])
    let node=reach.explore(d,start.state,start.pool)
    const initial=inspect(node)
    const problemAtStart=!initial.joint?explain(node):null
    const steps=[]
    for(const [index,event] of history.entries()){
      const choices=alternatives(node)
      const action=choices.find(a=>a.id===event.id)
      const selected=node.actions.find(a=>a.move.id===event.id)
      const after=selected.branches.find(b=>JSON.stringify(b.value)===JSON.stringify(event.value??null)).node
      const lost=succeeds(node)&&!succeeds(after)
      const restored=!succeeds(node)&&succeeds(after)
      steps.push({index,action,value:event.value??null,risked:succeeds(node)&&!action.plan,
        lost,restored,after:inspect(after),prevention:lost?choices.filter(c=>c.plan):[],
        diagnosis:lost?explain(after):null})
      node=after
    }
    return structuredClone({...input,status:'ok',initial,problemAtStart,steps,
      firstLoss:steps.find(t=>t.lost)?.index??null,available:alternatives(node),
      currentProblem:!succeeds(node)?explain(node):null})
  }

  function verify(receipt){
    const expected=trace(receipt.design,receipt.history)
    const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
    if(JSON.stringify(canonical(expected))!==JSON.stringify(canonical(receipt)))throw Error('trace differs from replay')
    return true
  }
  return {trace,verify}
}
