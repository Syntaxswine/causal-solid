// The exact same function runs in the offline viewer and in Node.
// Goals compare pairs of explanations. No probabilities enter the rank.
export function planner(panel){
  const {hypotheses,rows,sensorOrder}=panel
  const ids=hypotheses.map(h=>h.id)
  const index=new Map(rows.map(r=>[r.id,r]))
  if(index.size!==rows.length||new Set(ids).size!==ids.length)throw Error('duplicate ID')
  const defaults={goal:'model',access:'both',sensor:'all',until:panel.last,robust:true}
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
    return {row,outcomes,split:before-remaining,worst,maxLeft,bits}
  }
  // A tied score should not earn an unnecessary intervention. After
  // time, favor a cell count and use intrinsic identity for exact ties.
  const order=(a,b)=>b.split-a.split||a.worst-b.worst||
    Number(a.row.side==='withheld')-Number(b.row.side==='withheld')||
    a.row.step-b.row.step||sensorOrder.indexOf(a.row.kind)-sensorOrder.indexOf(b.row.kind)||
    Number(a.row.subject)-Number(b.row.subject)
  function filter(evidence){
    let pool=initial
    for(const e of evidence){
      if(e?.panel!==panel.id)throw Error('evidence belongs to a different panel')
      const row=index.get(e.id)
      if(!row)throw Error('unlisted instrument')
      if(e.value===null||e.value===undefined)return {status:'unavailable',pool}
      // A bounded read may include several possible outcomes. A missed
      // crystal must not turn a lower bound into an exact observation.
      const values=Array.isArray(e.value)?e.value:[e.value]
      const valid=v=>(row.kind==='host'&&v==='none')||(Number.isSafeInteger(v)&&v>=0)
      if(!values.length||!values.every(valid))throw Error('invalid measurement')
      pool=pool.filter(i=>values.includes(row.values[i]))
      if(!pool.length)return {status:'outside_panel',pool}
    }
    return {status:'ok',pool}
  }
  function rank(options={},evidence=[]){
    const config={...defaults,...options}
    const {goal,access,sensor,until,robust}=config
    if(!['model','direction'].includes(goal)||!['both','kept','withheld'].includes(access)||
       !['all',...sensorOrder].includes(sensor)||!Number.isInteger(until)||until<panel.first||
       until>panel.last||typeof robust!=='boolean')throw Error('invalid design')
    const {pool,status}=filter(evidence)
    const before=pairs(pool,goal)
    const base={panel:panel.id,config,models:names(pool),before,
      directions:[...new Set(pool.map(i=>hypotheses[i].direction))],ranked:[]}
    if(status!=='ok')return {...base,status}
    if(!before)return {...base,status:'resolved'}
    const ranked=[]
    for(const row of rows){
      if(row.step>until||access!=='both'&&row.side!==access||sensor!=='all'&&row.kind!==sensor)continue
      if(robust&&!row.stable&&pool.some(i=>row.values[i]!==row.control[i]))continue
      const result=assess(row,pool,goal,before)
      if(result)ranked.push(result)
    }
    ranked.sort(order)
    return {...base,status:ranked.length?'measure':'indistinguishable',ranked}
  }
  function record(id,value){
    if(!index.has(id))throw Error('unlisted instrument')
    return Object.freeze({panel:panel.id,id,value:Array.isArray(value)?Object.freeze([...value]):value})
  }
  function tree(options={},evidence=[]){
    const {status,models,directions,before,ranked}=rank(options,evidence)
    const item={status,models,directions,before}
    if(status!=='measure')return item
    const {row,split,outcomes}=ranked[0]
    return {...item,id:row.id,split,branches:outcomes.map(({value})=>({
      value,next:tree(options,[...evidence,record(row.id,value)])
    }))}
  }
  return {rank,record,tree}
}
