// All prices, access assumptions and specimen effects in "bench" are
// invented controls on *which archived readings may be requested*.
// Nothing here simulates a cut, a chemical treatment or a new growth law.
export function protocolFor(panel,name){
  if(!['archive','bench'].includes(name))throw Error('unknown protocol')
  const bench=name==='bench'
  const schedule=bench?{
    cell:{cost:1,method:'local scan',effect:'preserve'},
    length:{cost:2,method:'length scan',effect:'preserve'},
    census:{cost:6,method:'section a fixed snapshot',effect:'consume_after_snapshot'},
    host:{cost:1,method:'chemical preparation',effect:'alter_before_reading'}
  }:Object.fromEntries(panel.sensorOrder.map(k=>[k,{cost:0,method:'read archive',effect:'preserve'}]))
  const rules={name,version:1,basis:bench?'invented constraints in abstract units':'read-only simulator records',
    schedule,withheldSetup:bench?2:0,forwardOnly:bench}
  const empty=()=>({last:null,consumed:false})
  const start=()=>({spent:0,kept:empty(),withheld:empty()})

  function quote(row,state,allowSection){
    const {side,kind,step}=row
    const specimen=state[side]
    const {cost,method,effect}=schedule[kind]
    const setup=side==='withheld'&&specimen.last===null?rules.withheldSetup:0
    const section=effect==='consume_after_snapshot'
    const reasons=[]
    if(effect==='alter_before_reading')reasons.push('unmodeled_chemistry')
    if(section&&!allowSection)reasons.push('section_forbidden')
    if(specimen.consumed)reasons.push('specimen_consumed')
    if(bench&&specimen.last!==null&&step<specimen.last)reasons.push('past_step')
    const total=cost+setup
    const after={...state,spent:state.spent+total,[side]:{last:step,consumed:section}}
    return {method,effect,cost,setup,total,reasons,after}
  }

  function instrument({kind,subject}){
    if(kind==='cell'||kind==='census')return {
      target:{mineral:'ferrimolybdite',region:kind==='cell'?'chemistry cell':'whole vugg',
        cell:kind==='cell'?subject:null},
      rule:{quantity:'count',unit:'crystals',buried:'exclude',dissolved:'exclude',
        axis:'c',minimumMm:panel.floor,inclusive:true}
    }
    if(kind==='length')return {target:{crystal:subject},
      rule:{quantity:'c-axis length',unit:'0.1 mm',rounding:'Math.round(10 * lengthMm)',
        buried:'include',minimumMm:null}}
    if(kind==='host')return {target:{guest:subject,mineral:'arsenopyrite'},
      rule:{quantity:'enclosing host at or before step',unit:'crystal ID or none',minimumMm:null}}
    throw Error('unlisted instrument')
  }

  function receipt(item,base,prior){
    const {row,quote,split,worst,outcomes,reserveUnits,position}=item
    const {models,config,before,resources,rejected}=base
    const obj={schema:'measurement-46/plan-1',panel:panel.id,
      scope:{...panel.scope,countFloorMm:panel.floor,candidates:panel.hypotheses.map(h=>({
        id:h.id,limit:h.limit,countBuried:h.buried
      }))},
      design:config,protocol:rules,prior,models,
      reading:{id:row.id,side:row.side,step:row.step,
        birth46:row.side==='kept'?'original':'registration withheld at step 116',
        ...instrument(row)},
      score:{rank:position,pairs:before,separated:split,worstUnresolved:worst,
        drawStable:row.stable||panel.hypotheses.every((h,i)=>!models.includes(h.id)||row.control[i]===row.values[i])},
      resources:{before:resources,...quote,reserveUnits,minimumUnits:base.minimumUnits},
      strongestRejected:rejected?{id:rejected.row.id,separated:rejected.split,
        reasons:rejected.quote.reasons,price:rejected.quote.total,reserveUnits:rejected.reserveUnits}:null,
      consequence:{crystal:38,step:200,quantity:'c-axis length',unit:'mm',
        contrast:'withheld minus kept, ordinary simulator draws, undisturbed histories'},
      outcomes:outcomes.map(g=>({
        value:g.value,remaining:g.models,eliminated:models.filter(id=>!g.models.includes(id)),
        predictions:g.models.map(id=>({model:id,...panel.effects[id]}))
      }))}
    // A portable receipt must not hand out references to the pricing
    // rules, the active ledger or a sibling's outcome group.
    return structuredClone(obj)
  }
  // Minimum additional cost that guarantees an answer for every exact
  // result. An informative split strictly shrinks the pool on each branch.
  // Keep the earliest reachable instance of a given partition, method
  // and run. It costs the same and leaves at least as much future access.
  function reserve(menu,allowSection){
    const memo=new Map()
    function need(pool,state){
      const {before,entries}=menu(pool)
      if(!before)return 0
      const clock=x=>x.consumed?'x':x.last??'-'
      const key=[pool.join(','),clock(state.kept),clock(state.withheld)].join('/')
      if(memo.has(key))return memo.get(key)
      const seen=new Set()
      let best=Infinity
      for(const entry of entries){
        if(seen.has(entry.group))continue
        const q=quote(entry.row,state,allowSection)
        if(q.reasons.length)continue
        seen.add(entry.group)
        if(q.total>=best)continue
        best=Math.min(best,q.total+remaining(entry,q.after))
      }
      memo.set(key,best)
      return best
    }
    function remaining(entry,after){
      return Math.max(...entry.children.map(pool=>need(pool,after)))
    }
    return remaining
  }
  return {rules,bench,start,quote,instrument,receipt,reserve}
}
