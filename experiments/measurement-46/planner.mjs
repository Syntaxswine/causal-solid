import {protocolFor} from './protocol.mjs'

// The exact same functions run in the offline viewer and in Node.
// Goals compare pairs of explanations. No probabilities enter the rank.
export function planner(panel,protocol='archive'){
  const lab=protocolFor(panel,protocol)
  const {hypotheses,rows,sensorOrder}=panel
  const ids=hypotheses.map(h=>h.id)
  const index=new Map(rows.map(r=>[r.id,r]))
  if(index.size!==rows.length||new Set(ids).size!==ids.length)throw Error('duplicate ID')
  const defaults={goal:'model',access:'both',sensor:'all',until:panel.last,robust:true,
    allowSection:false,budget:null,reserve:lab.bench}
  const chronological=[...rows].sort((a,b)=>a.step-b.step)
  const initial=ids.map((_,i)=>i)
  const names=pool=>pool.map(i=>ids[i])
  const distinct=(a,b,goal)=>goal==='model'||hypotheses[a].direction!==hypotheses[b].direction
  function pairs(pool,goal){
    let count=0
    for(let i=0;i<pool.length;i++)for(let j=0;j<i;j++)
      if(distinct(pool[i],pool[j],goal))count++
    return count
  }
  function assess(row,pool,goal,before){
    const groups=new Map()
    for(const i of pool){
      const v=row.values[i]
      if(!groups.has(v))groups.set(v,[])
      groups.get(v).push(i)
    }
    if(groups.size<2)return null
    let remaining=0,worst=0,bits=0,maxLeft=0
    const outcomes=[]
    for(const [value,members] of groups){
      const left=pairs(members,goal)
      remaining+=left
      worst=Math.max(worst,left)
      maxLeft=Math.max(maxLeft,members.length)
      const p=members.length/pool.length
      bits-=p*Math.log2(p)
      outcomes.push({value,models:names(members),unresolved:left})
    }
    if(remaining===before)return null
    const children=[...groups.values()]
    const group=[row.side,row.kind,...children.map(c=>c.join(','))].join('/')
    return {row,children,group,score:{row,outcomes,split:before-remaining,worst,maxLeft,bits}}
  }
  // A tied score should not earn an unnecessary intervention. After
  // time, favor a cell count and use intrinsic identity for exact ties.
  const order=(a,b)=>b.split-a.split||a.worst-b.worst||
    Number(a.row.side==='withheld')-Number(b.row.side==='withheld')||
    a.row.step-b.row.step||sensorOrder.indexOf(a.row.kind)-sensorOrder.indexOf(b.row.kind)||
    Number(a.row.subject)-Number(b.row.subject)
  function filter(evidence){
    let pool=initial
    let resources=lab.start()
    for(const e of evidence){
      if(e?.panel!==panel.id)throw Error('evidence belongs to a different panel')
      if((e.protocol??'archive')!==protocol)throw Error('different acquisition protocol')
      const row=index.get(e.id)
      if(!row)throw Error('unlisted instrument')
      // Permission is prospective. A previous section remains spent even
      // when a new restriction is placed on the next reading.
      const q=lab.quote(row,resources,true)
      if(q.reasons.length)throw Error('invalid acquisition history: '+q.reasons.join(','))
      resources=q.after
      if(e.value===null||e.value===undefined)return {status:'unavailable',pool,resources}
      // A bounded read may include several possible outcomes. A missed
      // crystal must not turn a lower bound into an exact observation.
      const values=Array.isArray(e.value)?e.value:[e.value]
      const valid=v=>(row.kind==='host'&&v==='none')||(Number.isSafeInteger(v)&&v>=0)
      if(!values.length||!values.every(valid))throw Error('invalid measurement')
      pool=pool.filter(i=>values.includes(row.values[i]))
      if(!pool.length)return {status:'outside_panel',pool,resources}
    }
    return {status:'ok',pool,resources}
  }
  function rank(options={},evidence=[]){
    const config={...defaults,...options}
    const {goal,access,sensor,until,robust,allowSection,budget,reserve}=config
    if(!['model','direction'].includes(goal)||!['both','kept','withheld'].includes(access)||
       !['all',...sensorOrder].includes(sensor)||!Number.isInteger(until)||until<panel.first||
       until>panel.last||[robust,allowSection,reserve].some(x=>typeof x!=='boolean')||
       (budget!==null&&(!Number.isSafeInteger(budget)||budget<0))||
       (!lab.bench&&(reserve||allowSection||budget!==null))||
       Object.keys(options).some(k=>!Object.hasOwn(defaults,k)))throw Error('invalid design')
    const {pool,status,resources}=filter(evidence)
    const before=pairs(pool,goal)
    const base={panel:panel.id,config,models:names(pool),before,resources,blocked:{},
      directions:[...new Set(pool.map(i=>hypotheses[i].direction))],ranked:[]}
    if(status!=='ok')return {...base,status}
    if(!before)return {...base,status:'resolved'}
    const menus=new Map()
    function menu(members){
      const key=members.join(',')
      if(menus.has(key))return menus.get(key)
      const before=pairs(members,goal),entries=[]
      if(before)for(const row of chronological){
        if(row.step>until)break
        if(access!=='both'&&row.side!==access||sensor!=='all'&&row.kind!==sensor)continue
        if(robust&&!row.stable&&members.some(i=>row.values[i]!==row.control[i]))continue
        const item=assess(row,members,goal,before)
        if(item)entries.push(item)
      }
      const result={before,entries}
      menus.set(key,result)
      return result
    }
    const future=reserve?lab.reserve(menu,allowSection):null
    const {entries}=menu(pool)
    const prior=evidence.map(e=>record(e.id,e.value))
    const {ranked,blocked}=base
    let cheapest=Infinity,rejected=null
    for(const entry of entries){
      const quote=lab.quote(entry.row,resources,allowSection)
      const reasons=quote.reasons
      let reserveUnits=null
      if(!reasons.length&&future){
        const extra=future(entry,quote.after)
        if(!Number.isFinite(extra))reasons.push('no_completion')
        else{
          reserveUnits=extra
          cheapest=Math.min(cheapest,quote.total+extra)
          if(budget!==null&&quote.after.spent<=budget&&quote.after.spent+extra>budget)
            reasons.push('followup_budget')
        }
      }
      if(budget!==null&&quote.after.spent>budget)reasons.push('reading_budget')
      if(reasons.length){
        for(const r of reasons)blocked[r]=(blocked[r]??0)+1
        if(!rejected||order(entry.score,rejected)<0)rejected={...entry.score,quote,reserveUnits}
        continue
      }
      ranked.push({...entry.score,quote,reserveUnits})
    }
    ranked.sort(order)
    const decision=ranked.length?'measure':entries.length?'inadmissible':'indistinguishable'
    const result={...base,status:decision,rejected,minimumUnits:Number.isFinite(cheapest)?cheapest:null}
    // All ranked choices can be inspected. Materialize on demand, so
    // an unexamined alternative does not duplicate the full panel.
    ranked.forEach((item,i)=>{
      item.position=i+1
      Object.defineProperty(item,'receipt',{enumerable:true,get(){
        return lab.receipt(item,result,prior)
      }})
    })
    return result
  }
  function record(id,value){
    if(!index.has(id))throw Error('unlisted instrument')
    return Object.freeze({panel:panel.id,id,value:Array.isArray(value)?Object.freeze([...value]):value,
      ...(lab.bench?{protocol}:{})})
  }
  function verify(receipt){
    if(receipt?.panel!==panel.id||receipt.protocol?.name!==protocol)throw Error('different panel or protocol')
    const result=rank(receipt.design,receipt.prior)
    const expected=result.ranked.find(item=>item.row.id===receipt.reading?.id)?.receipt
    const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
    if(!expected||JSON.stringify(canonical(expected))!==JSON.stringify(canonical(receipt)))
      throw Error('measurement receipt differs from replay')
    return true
  }
  function tree(options={},evidence=[]){
    const {status,models,directions,before,ranked,resources,blocked}=rank(options,evidence)
    const item={status,models,directions,before,resources,blocked}
    if(status!=='measure')return item
    const {row,split,outcomes,receipt}=ranked[0]
    return {...item,id:row.id,split,receipt,branches:outcomes.map(({value})=>({
      value,next:tree(options,[...evidence,record(row.id,value)])
    }))}
  }
  return {rank,record,tree,verify}
}
