import {futurePlanner} from '../order-46/planner.mjs'
import {reachability} from '../joint-46/reach.mjs'

// This same function runs in Node and the offline viewer. No model ID
// is passed to the policy search as the actual world.
export function relationalPlanner(input,revision='archive'){
  if(!Object.hasOwn(input.panels,revision))throw Error('unknown panel')
  const panel=input.panels[revision],rows=panel.rows
  const s={...input.schedule,models:rows.map(({id})=>({id})),
    slots:input.schedule.slots.map(t=>({...t,values:rows.map(r=>r.values[t.id])}))}
  const {protocol:p}=futurePlanner(s),reach=reachability(s,p)
  const ids=pool=>pool.map(i=>rows[i].id)
  const truth={
    equal:(a,b)=>a===b,opposite:(a,b)=>a!==b,implies:(a,b)=>!a||b,reverse:(a,b)=>!b||a,
    bothTrue:(a,b)=>a&&b,bothFalse:(a,b)=>!a&&!b,
    A:a=>a,B:(_,b)=>b,joint:(a,b)=>Number(a)+''+Number(b)
  }
  const special={compatibility:'logical',effect:'causal',association:'statistical'}
  const definitions={equal:'A ↔ B',opposite:'A ↔ ¬B',implies:'A → B',reverse:'B → A',
    bothTrue:'A ∧ B',bothFalse:'¬A ∧ ¬B',A:'A',B:'B',joint:'Ordered pair (A,B)',
    compatibility:'Which assignments occur in at least one surviving candidate?',
    effect:'Does withholding registration of the proposed #50 change B with #46 withheld?',
    association:'Are A and B statistically independent?'}
  const values=Object.fromEntries(Object.entries(truth).map(([key,fn])=>
    [key,rows.map(r=>fn(r.A,r.B))]))
  const masks=Object.fromEntries(Object.entries(values).map(([key,v])=>[key,
    reach.required({answers:Object.fromEntries(v.map((x,i)=>[rows[i].id,x]))})]))
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  function uniform(key,pool){
    if(!pool.length)throw Error('empty scope')
    const v=values[key][pool[0]]
    return pool.every(i=>values[key][i]===v)?v:null
  }
  function support(pool){
    return Object.fromEntries(['00','01','10','11'].map(pair=>
      [pair,ids(pool.filter(i=>values.joint[i]===pair))]))
  }

  // A minimum funding cap is different from the preferred policy when
  // unlimited funds would allow a more protective plan.
  function minimum(key,d,state,pool){
    const answer=uniform(key,pool)
    const solve=budget=>{
      const node=reach.explore({...d,budget},state,pool)
      return reach.best(node.plans,masks[key]&node.active)
    }
    if(answer!==null)return {answer,minimum:0,shortfall:0,plan:{models:ids(pool),answer}}
    let best=solve(null)
    if(!best)return {answer,minimum:null,shortfall:null,plan:null}
    let low=state.spent-1,high=best.worstTotal
    while(low+1<high){
      const candidate=solve(Math.floor((high+low)/2))
      if(candidate){best=candidate;high=best.worstTotal}
      else low=Math.floor((high+low)/2)
    }
    const mark=t=>{
      if(t.models)return {...t,answer:values[key][rows.findIndex(r=>r.id===t.models[0])]}
      return {...t,branches:t.branches.map(b=>({value:b.value,next:mark(b.next)}))}
    }
    const shortfall=d.budget===null?0:Math.max(0,high-d.budget)
    return {answer,minimum:high-state.spent,shortfall,plan:shortfall?null:mark(best.tree)}
  }

  // These are evidential supports, not instructions to skip waits or
  // required setup. Test retained readings against the entire panel.
  function ancestry(key,history,pool){
    const tests=history.flatMap((event,index)=>event.id==='wait'?[]:[{...event,index}])
    const exclusions=rows.flatMap((r,i)=>{
      if(pool.includes(i))return []
      const conflicts=tests.filter(t=>!same(r.values[t.id],t.value)).map(t=>
        ({index:t.index,id:t.id,observed:t.value,predicted:r.values[t.id]}))
      return [{model:r.id,truth:values[key]?.[i]??null,conflicts}]
    })
    if(!Object.hasOwn(truth,key))return {exclusions}
    const answer=uniform(key,pool)
    const opposing=answer===null?[]:exclusions.filter(e=>e.truth!==answer)
    const supports=[]
    // Each observation can rule out multiple dissenters. Enumerate
    // inclusion-minimal covers, including the empty cover for a tautology
    // relative to this candidate set.
    if(answer!==null)for(let bits=0;bits<2**tests.length;bits++){
      const chosen=tests.filter((_,i)=>bits&(1<<i)).map(t=>t.index)
      if(supports.some(c=>c.every(i=>chosen.includes(i))))continue
      if(opposing.every(e=>e.conflicts.some(t=>chosen.includes(t.index))))supports.push(chosen)
    }
    return {exclusions,excludedDissenters:opposing.map(e=>e.model),minimalReadingSets:supports,
      redundant:tests.filter(t=>supports.length&&!supports.some(c=>c.includes(t.index))).map(t=>t.index)}
  }

  function query(options={},history=[]){
    const {target='equal',...limits}=options
    if(typeof target!=='string'||(!Object.hasOwn(truth,target)&&!Object.hasOwn(special,target))||
      Object.hasOwn(limits,'goal')||!Array.isArray(history))throw Error('invalid relational query')
    const d=p.design({deadline:157,budget:5,sections:false,...limits})
    const kind=special[target]??'logical'
    const design={target,deadline:d.deadline,budget:d.budget,sections:d.sections}
    const scope={...input.scope,boundary:'This candidate panel only, one seed, no geological calibration.',
      inventedCandidates:rows.filter(r=>r.source==='invented').map(r=>r.id)}
    // Bind the consulted panel. A future sibling must not invalidate an
    // earlier receipt or be needed to replay it.
    const base={schema:'relation-46/receipt-1',schedule:input.schedule.id,scope,revision,panel:panel.id,
      relation:definitions[target],parent:panel.parent,candidates:rows.map(({values,...row})=>row),
      propositions:panel.propositions,kind,design,history}
    const {pool,state,status,...issue}=p.replay(d,history)
    if(status!=='ok')return structuredClone({...base,status,...issue,state,survivors:null,invariant:null})
    const survivors=ids(pool),pairs=support(pool)
    const result={...base,status,state,survivors,assignments:pairs,ancestry:ancestry(target,history,pool),
      operands:{A:uniform('A',pool),B:uniform('B',pool)},invariant:null}
    if(target==='effect'){
      // The policy experiment is external evidence, never an extra
      // observation or a logical implication in the measurement tree.
      const tested=input.experiment
      const included=survivors.includes(tested.candidate)
      result.evidence=included?tested:null
      result.untested=survivors.filter(id=>id!==tested.candidate)
      result.coverage=!included?'none':result.untested.length?'partial':'complete'
      if(result.coverage==='complete')result.invariant=tested.outcomeChanged
    }else if(target==='association'){
      result.reason='no_sampling_model_or_weights'
    }else if(target==='compatibility'){
      // Existential questions about current support have witnesses now.
      // Determining which assignment occurred is a separate query.
      result.possibility={bothTrue:pairs['11'].length>0,bothFalse:pairs['00'].length>0,
        AOnly:pairs['10'].length>0,BOnly:pairs['01'].length>0}
    }else{
      result.invariant=uniform(target,pool)
      result.groups=Object.fromEntries([...new Set(values[target])].map(v=>
        [v,ids(pool.filter(i=>values[target][i]===v))]))
      // A surviving pair with identical readings in every slot is a
      // direct obstruction even with no cost, time or section limits.
      result.indistinguishable=pool.flatMap((i,k)=>pool.slice(k+1).flatMap(j=>
        values[target][i]!==values[target][j]&&s.slots.every(t=>same(t.values[i],t.values[j]))?
          [[rows[i].id,rows[j].id]]:[]))
      const keys=[...new Set([target,'A','B','joint'])]
      result.costs=Object.fromEntries(keys.map(k=>[k,minimum(k,d,state,pool)]))
      result.path=history.map((event,i)=>{
        const prefix=p.replay(d,history.slice(0,i+1))
        return {index:i,id:event.id,step:prefix.state.step,spent:prefix.state.spent,remaining:ids(prefix.pool),
          invariant:uniform(target,prefix.pool)}
      })
    }
    return structuredClone(result)
  }

  function verify(receipt){
    const expected=query(receipt.design,receipt.history)
    const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
    if(!same(canonical(expected),canonical(receipt)))throw Error('relational receipt differs from replay')
    return true
  }
  function revisit(prior){
    if(!panel.parent||prior.panel!==panel.parent)throw Error('unrelated revision')
    relationalPlanner(input,prior.revision).verify(prior)
    if(prior.status!=='ok')throw Error('no established scope')
    const receipt=query(prior.design,prior.history)
    if(receipt.status!=='ok')throw Error('readings outside revised panel')
    return {before:{panel:prior.panel,survivors:prior.survivors,invariant:prior.invariant},
      newlyAdmitted:receipt.survivors.filter(m=>!prior.survivors.includes(m)),
      weakened:prior.invariant!==null&&receipt.invariant===null,receipt}
  }
  return {query,verify,revisit}
}
