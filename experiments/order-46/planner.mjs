// A decision tree is assembled from observable branches. Never minimize
// separately for a hidden world and then splice together its favorite path.
export function futurePlanner(schedule){
  const {slots,models,effects}=schedule
  const clock=[...new Set(slots.map(s=>s.step))].sort((a,b)=>a-b)
  const worlds=models.map((_,i)=>i)
  const names=pool=>pool.map(i=>models[i].id)
  const byId=new Map(slots.map(s=>[s.id,s]))
  const tests=slots.map(({values,...publicFields})=>publicFields)
  const encode=JSON.stringify
  const same=(a,b)=>encode(a)===encode(b)
  const includesAll=(a,b)=>b.every(id=>a.includes(id))
  const diff=(a,b)=>a.filter(id=>!b.includes(id))
  const pairs=worlds.flatMap(i=>worlds.slice(i+1).map(j=>[i,j]))
  const pairName=([i,j])=>models[i].id+' / '+models[j].id
  const differs=(test,[i,j])=>!same(test.values[i],test.values[j])
  function design(options){
    const d={goal:'model',deadline:139,budget:16,sections:true,...options}
    if(!['model','limit','direction'].includes(d.goal)||!clock.includes(d.deadline)||
       !(d.budget===null||Number.isSafeInteger(d.budget)&&d.budget>=0)||
       typeof d.sections!=='boolean'||Object.keys(d).length!==4)throw Error('invalid design')
    return d
  }
  const intact=()=>({condition:'intact',step:clock[0]})
  const start=()=>({step:clock[0],kept:intact(),withheld:intact(),spent:0,used:[],withheldPaid:false})
  function availability(s,d){
    const rows=slots.map(test=>{
      const {id,step,components}=test
      const reasons=[]
      if(s.used.includes(id))reasons.push('already_read')
      if(step<s.step)reasons.push('expired')
      for(const c of components)if(s[c.side].condition==='consumed')reasons.push('consumed_'+c.side)
      const possible=!reasons.length
      const setup=!s.withheldPaid&&components.some(c=>c.side==='withheld')?schedule.withheldSetup:0
      const price=components.reduce((n,c)=>n+c.cost,setup)
      if(step>d.deadline)reasons.push('deadline')
      if(d.budget!==null&&s.spent+price>d.budget)reasons.push('budget')
      if(!d.sections&&components.some(c=>c.consumes))reasons.push('section_forbidden')
      return {id,step,price,setup,possible,reasons}
    })
    const physical=rows.filter(r=>r.possible).map(r=>r.id)
    const admissible=rows.filter(r=>!r.reasons.length).map(r=>r.id)
    const now=rows.filter(r=>!r.reasons.length&&r.step===s.step)
    const next=clock.find(t=>t>s.step)
    if(next<=d.deadline&&rows.some(r=>r.possible&&r.step>=next))
      now.push({id:'wait',step:next,price:0,setup:0})
    return {physical,admissible,now,rows}
  }
  function transition(s,action){
    const after=structuredClone(s)
    if(action.id==='wait'){
      after.step=action.step
      for(const side of ['kept','withheld'])if(after[side].condition==='intact')after[side].step=action.step
    }else{
      after.spent+=action.price
      after.used.push(action.id)
      for(const c of byId.get(action.id).components){
        if(c.side==='withheld')after.withheldPaid=true
        if(c.consumes)after[c.side].condition='consumed'
      }
    }
    return after
  }
  function partition(pool,id){
    if(id==='wait')return [{value:null,members:pool}]
    const groups=new Map()
    for(const i of pool){
      const value=byId.get(id).values[i]
      const k=encode(value)
      if(!groups.has(k))groups.set(k,{value,members:[]})
      groups.get(k).members.push(i)
    }
    return [...groups.values()]
  }
  const answer=(i,goal)=>goal==='model'?models[i].id:models[i][goal]
  const solved=(pool,d)=>new Set(pool.map(i=>answer(i,d.goal))).size===1
  function distinctions(pool,menu){
    const reachable=[],restricted=[],unreachable=[],witnesses={}
    for(const pair of pairs){
      if(!pair.every(i=>pool.includes(i)))continue
      const name=pairName(pair)
      const tests=menu.physical.filter(id=>differs(byId.get(id),pair))
      witnesses[name]=tests
      if(!tests.length)unreachable.push(name)
      else if(tests.some(id=>menu.admissible.includes(id)))reachable.push(name)
      else restricted.push(name)
    }
    return {reachable,restricted,unreachable,witnesses}
  }

  // No irreversible state is inferred from a clock alone. A wait advances
  // only live specimens and cannot return a crystal measurement.
  function replay(d,history){
    let state=start(),pool=worlds
    for(const [i,event] of history.entries()){
      if(!event||typeof event.id!=='string'||Object.keys(event).some(k=>!['id','value'].includes(k)))
        throw Error('invalid event')
      const menu=availability(state,d)
      const move=menu.now.find(x=>x.id===event.id)
      if(!move){
        const info=menu.rows.find(r=>r.id===event.id)
        if(!info&&event.id!=='wait')throw Error('unknown action')
        const reasons=info?.reasons.length?info.reasons:info?['wait_required']:['no_later_window']
        return {status:'blocked',index:i,reasons,state,pool}
      }
      if(event.id==='wait'&&event.value!=null)throw Error('wait has no observation')
      state=transition(state,move)
      if(event.id==='wait')continue
      if(event.value==null)return {status:'unavailable',index:i,state,pool}
      if(!Array.isArray(event.value)||event.value.length!==byId.get(event.id).components.length||
        !event.value.every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('invalid observation')
      const branch=partition(pool,event.id).find(b=>same(event.value,b.value))
      if(!branch)return {status:'outside_panel',index:i,state,pool:[]}
      pool=branch.members
    }
    return {status:'ok',state,pool}
  }

  function terminal(s,pool,d){
    const menu=availability(s,d)
    const {unreachable}=distinctions(pool,menu)
    const lost=['kept','withheld'].filter(k=>s[k].condition==='consumed').length
    const score=[unreachable.length,lost,s.spent,s.step,s.used.length]
    return {tree:{answer:answer(pool[0],d.goal),models:names(pool)},ends:pool.map(i=>({
      model:models[i].id,score,unreachable,physical:menu.physical,admissible:menu.admissible
    }))}
  }
  function combine(id,groups,branches){
    let options=[{tree:{id,branches:[]},ends:[]}]
    for(const [i,children] of branches.entries()){
      options=options.flatMap(o=>children.map(child=>({
        tree:{id,branches:[...o.tree.branches,{value:groups[i].value,next:child.tree}]},
        ends:[...o.ends,...child.ends]
      })))
    }
    return options
  }
  function compareScore(x,y){
    for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i]
    return 0
  }
  // Lexicographic comparison of the worst terminal world, then the
  // second worst and so on. No probabilities or utility weights.
  function rank(plan){
    plan.score=plan.ends.map(e=>e.score).sort((a,b)=>compareScore(b,a)).flat()
    plan.key=encode(plan.tree)
    return plan
  }
  function search(s,pool,d){
    if(solved(pool,d))return [terminal(s,pool,d)]
    const plans=[]
    for(const action of availability(s,d).now){
      const groups=partition(pool,action.id)
      if(action.id!=='wait'&&groups.length===1)continue
      const after=transition(s,action)
      const children=groups.map(g=>search(after,g.members,d))
      if(children.every(c=>c.length))plans.push(...combine(action.id,groups,children))
    }
    return plans
  }

  // Compare the same starting world across the leaves of two policies.
  // More options means set inclusion, not a count of interchangeable tests.
  function preservesMore(a,b){
    let strict=false
    for(const old of b.ends){
      const fresh=a.ends.find(e=>e.model===old.model)
      if(!includesAll(fresh.physical,old.physical)||!includesAll(fresh.admissible,old.admissible)||
         !includesAll(old.unreachable,fresh.unreachable))return false
      if(fresh.physical.length>old.physical.length||fresh.admissible.length>old.admissible.length||
         fresh.unreachable.length<old.unreachable.length)strict=true
    }
    return strict
  }
  function summary(plan){
    if(!plan)return null
    return {tree:plan.tree,ends:plan.ends,worstLost:Math.max(...plan.ends.map(e=>e.score[0])),
      worstCost:Math.max(...plan.ends.map(e=>e.score[2])),finish:Math.max(...plan.ends.map(e=>e.score[3]))}
  }
  function plan(options={},history=[]){
    const d=design(options)
    const {state,pool,status,...failure}=replay(d,history)
    const menu=availability(state,d)
    const before=distinctions(pool,menu)
    const base={design:d,prior:history,state,models:names(pool),menu,before}
    if(status!=='ok')return {...base,status,...failure}
    if(solved(pool,d))return {...base,status:'resolved',answer:answer(pool[0],d.goal)}
    const policies=search(state,pool,d).map(rank).sort((a,b)=>compareScore(a.score,b.score)||
      (a.key<b.key?-1:a.key>b.key?1:0))
    const recommended=policies[0]?.tree.id??null
    const choices=menu.now.map(action=>{
      const {id,price,setup}=action
      const after=transition(state,action)
      const future=availability(after,d)
      const groups=partition(pool,id)
      const split=pairs.filter(([a,b])=>pool.includes(a)&&pool.includes(b)&&
        !groups.some(g=>g.members.includes(a)&&g.members.includes(b))).map(pairName)
      const outcomes=groups.map(({value,members})=>{
        const next=distinctions(members,future)
        const remaining=names(members)
        const lost=diff(next.unreachable,before.unreachable).map(pair=>({
          pair,lastWitnesses:before.witnesses[pair],
          predictions:pair.split(' / ').map(model=>({model,...effects[model]}))
        }))
        // A surviving specimen refers to the corresponding step-end frame
        // in the pinned source. A consumed one has no continuing trajectory.
        const physicalFrames=remaining.map(model=>({model,
          ...Object.fromEntries(['kept','withheld'].map(side=>[side,
            after[side].condition==='consumed'?null:{case:model,side,step:after[side].step}]))}))
        return {value,remaining,eliminated:diff(base.models,remaining),lost,next,physicalFrames,
          predictions:remaining.map(model=>({model,...effects[model]}))}
      })
      // A deliberately inspected but uninformative opening is omitted
      // from the optimum search. Still report any way to finish after it.
      let best=policies.find(p=>p.tree.id===id)
      if(id!=='wait'&&groups.length===1){
        const continuations=search(after,pool,d)
        best=combine(id,groups,[continuations]).map(rank).sort((a,b)=>compareScore(a.score,b.score))[0]
      }
      const alternative=best&&policies.find(p=>preservesMore(p,best))
      const foregone=diff(menu.physical,future.physical).filter(x=>x!==id)
      return {id,price,setup,after,future,foregone,split,outcomes,
        best:summary(best),preservingAlternative:summary(alternative)}
    })
    return {...base,status:recommended?'planned':'no_guarantee',recommended,
      completePolicies:policies.length,choices}
  }

  function receipt(options={},history=[],id){
    const {choices,recommended,...context}=plan(options,history)
    const action=choices?.find(c=>c.id===(id??recommended))
    if(!action)throw Error('no available action')
    const {slots:ignored,effects:predictions,...scope}=schedule
    const recommendedPlan=choices.find(c=>c.id===recommended)?.best??null
    return structuredClone({schema:'order-46/decision-1',scope,tests,context,recommended,recommendedPlan,action})
  }
  function verify(r){
    const expected=receipt(r.context.design,r.context.prior,r.action.id)
    const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
    if(!same(canonical(expected),canonical(r)))throw Error('decision differs from replay')
    return true
  }
  // Share the physical protocol and observation partitions with the
  // joint-question search. Each caller chooses its own stopping rule.
  const protocol={design,availability,transition,partition,replay,distinctions}
  return {plan,receipt,verify,protocol}
}
