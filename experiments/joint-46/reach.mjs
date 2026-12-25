// The #46 panels have five to seven worlds (at most 21 pair bits).
// Bit k means that two worlds necessarily reach different leaves of
// ONE policy. OR across incompatible root actions would be unsound.
export function reachability(s,protocol){
  const ids=s.models.map(m=>m.id)
  if(ids.length<5||ids.length>7||new Set(ids).size!==ids.length)throw Error('expected 5 to 7 distinct worlds')
  const pairs=ids.flatMap((a,i)=>ids.slice(i+1).map((b,n)=>({i,j:n+i+1,name:a+' / '+b})))
  const mask=predicate=>pairs.reduce((bits,{i,j},k)=>predicate(i,j)?bits|1<<k:bits,0)
  const names=bits=>pairs.flatMap(({name},k)=>bits&(1<<k)?[name]:[])
  const within=pool=>mask((i,j)=>pool.includes(i)&&pool.includes(j))
  const incident=k=>mask((i,j)=>k===i||k===j)
  const required=q=>mask((i,j)=>q.answers[ids[i]]!==q.answers[ids[j]])
  const contains=(bits,want)=>(bits&want)===want
  const all=pairs.map(p=>p.name)
  const memo=new Map()
  const cmp=(a,b)=>{
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
    return 0
  }
  const order=(a,b)=>cmp(a.rank,b.rank)||(a.key<b.key?-1:a.key>b.key?1:0)
  function policy(bits,tree,ends){
    // Same priority as the original planner. Sorted terminal scores can
    // be compared before adding the same siblings to both alternatives.
    const rank=ends.map(e=>[e.lost,e.consumed,e.total,e.step,e.reads]).sort((a,b)=>cmp(b,a)).flat()
    return {bits,tree,ends,rank,worstTotal:Math.max(...ends.map(e=>e.total)),key:JSON.stringify(tree)}
  }
  function best(plans,want){
    return plans.find(p=>contains(p.bits,want))
  }
  function explore(d,state,pool){
    const key=JSON.stringify([d.deadline,d.budget,d.sections,state,pool])
    if(memo.has(key))return memo.get(key)
    const menu=protocol.availability(state,d)
    const active=within(pool)
    const lost=protocol.distinctions(pool,menu).unreachable.length
    const consumed=['kept','withheld'].filter(k=>state[k].condition==='consumed').length
    const stop=policy(0,{models:pool.map(i=>ids[i])},pool.map(i=>({model:ids[i],total:state.spent,
      lost,consumed,step:state.step,reads:state.used.length})))
    const routes=new Map([[0,stop]]),actions=[]
    for(const move of menu.now){
      const groups=protocol.partition(pool,move.id)
      const split=active&~groups.reduce((bits,g)=>bits|within(g.members),0)
      const after=protocol.transition(state,move)
      // Every move spends a slot or advances the common clock. A constant
      // reading cannot improve the optimum but can be the actual mistake.
      const branches=groups.map(g=>({...g,node:explore(d,after,g.members)}))
      let combinations=[{bits:split,branches:[],ends:[]}]
      for(const {value,node} of branches){
        combinations=combinations.flatMap(c=>node.plans.map(child=>({
          bits:c.bits|child.bits,branches:[...c.branches,{value,next:child.tree}],
          ends:[...c.ends,...child.ends]
        })))
      }
      const choices=combinations.map(c=>policy(c.bits,{id:move.id,step:move.step,
        price:move.price,branches:c.branches},c.ends)).sort(order)
      for(const p of choices){
        const prior=routes.get(p.bits)
        if(!prior||order(p,prior)<0)routes.set(p.bits,p)
      }
      actions.push({move,branches,choices})
    }
    const plans=[...routes.values()].sort(order)
    const maximal=plans.filter(p=>!plans.some(other=>other!==p&&contains(other.bits,p.bits)))
    const node={state,pool,menu,active,plans,maximal,actions}
    memo.set(key,node)
    return node
  }
  function conflicts(node,want){
    // Each returned set is impossible, but deleting any one requirement
    // restores feasibility. Find all inclusion-minimal sets, including
    // singleton losses when an individual distinction has disappeared.
    const possible=x=>node.maximal.some(p=>contains(p.bits,x))
    const minimal=[]
    if(!possible(want))for(let sub=want;sub;sub=(sub-1)&want){
      if(possible(sub))continue
      let bits=sub
      while(bits&&possible(sub^(bits&-bits)))bits&=bits-1
      if(!bits)minimal.push(names(sub))
    }
    return minimal
  }
  function census(node){
    const union=node.maximal.reduce((bits,p)=>bits|p.bits,0)
    let count=0
    for(let sub=node.active;;sub=(sub-1)&node.active){
      if(node.maximal.some(p=>contains(p.bits,sub)))count++
      if(!sub)break
    }
    return {individual:names(union),maximal:node.maximal.map(p=>names(p.bits)),
      achievableSets:count,totalSets:2**names(node.active).length,conflicts:conflicts(node,node.active)}
  }
  return {explore,required,names,all,incident,best,conflicts,census}
}
