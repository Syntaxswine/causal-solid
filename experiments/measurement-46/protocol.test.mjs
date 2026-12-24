import test from 'node:test'
import assert from 'node:assert/strict'
import {open} from '../epistemic-46/experiment.mjs'
import {panel,floors,histories} from './panel.mjs'
import {planner} from './planner.mjs'
import {samples} from './study.mjs'

const p=panel(), archive=planner(p), bench=planner(p,'bench')
const all='kept/139/census/all', local='withheld/135/cell/843', length='kept/157/length/38'
const reserve={allowSection:true,budget:6}
const next={...reserve,reserve:false}
const twin=['5-skip','6-count']
const archivedFive=archive.record(all,5)
const roundTrip=x=>JSON.parse(JSON.stringify(x))

test('the planned question is portable, separates the count rule from the cap and retains each prediction',()=>{
  const r=archive.rank({},[archivedFive]).ranked[0].receipt
  assert.equal(archive.verify(roundTrip(r)),true)
  assert.deepEqual(r.prior,[archivedFive])
  assert.deepEqual(r.models,twin)
  assert.equal(r.reading.id,local)
  assert.equal(r.reading.birth46,'registration withheld at step 116')
  assert.deepEqual(r.reading.target,{mineral:'ferrimolybdite',region:'chemistry cell',cell:843})
  assert.deepEqual(r.reading.rule,{quantity:'count',unit:'crystals',buried:'exclude',
    dissolved:'exclude',axis:'c',minimumMm:0,inclusive:true})
  assert.deepEqual([r.scope.simVersion,r.scope.seed,r.scope.shapeSeed,r.scope.candidates.length],[286,42,4,6])
  assert.deepEqual([r.consequence.crystal,r.consequence.step],[38,200])
  assert.deepEqual(r.outcomes.map(o=>[o.value,o.remaining,o.eliminated,
    o.predictions[0].deltaMm.toFixed(3)]),[[2,['5-skip'],['6-count'],'1.538'],[3,['6-count'],['5-skip'],'-3.242']])
  for(const replay of samples()){
    const q=planner(panel(replay.floor))
    for(const {receipt,observation,remaining} of replay.steps){
      assert(q.verify(roundTrip(receipt)))
      assert.equal(receipt.reading.rule.minimumMm,replay.floor)
      assert.equal(receipt.reading.id,observation.id)
      assert.equal(receipt.score.rank,1)
      assert.deepEqual(receipt.outcomes.find(o=>o.value===observation.value).remaining,remaining)
    }
  }
})

test('all four instruments report units, partition prior survivors and predict recorded lengths, never an average',()=>{
  const data=open()
  for(const sensor of p.sensorOrder){
    const result=archive.rank({sensor})
    for(const item of [result.ranked[0],result.ranked.at(-1)]){
      const r=item.receipt
      assert(archive.verify(r))
      assert.deepEqual(r.reading.rule.unit,({cell:'crystals',census:'crystals',
        host:'crystal ID or none',length:'0.1 mm'})[sensor])
      assert.equal(r.reading.rule.minimumMm,['cell','census'].includes(sensor)?0:null)
      assert.deepEqual(r.outcomes.flatMap(o=>o.remaining).sort(),[...r.models].sort())
      for(const o of r.outcomes){
        assert.deepEqual(o.eliminated,r.models.filter(id=>!o.remaining.includes(id)))
        assert.deepEqual(o.predictions.map(x=>x.model),o.remaining)
        for(const a of o.predictions){
          const pair=data.cases[a.model]
          const end=side=>pair[side].observed.frames.find(f=>f.step===200).crystals.find(c=>c.id===38).length
          assert.deepEqual([a.keptMm,a.withoutMm,a.deltaMm],[end('kept'),end('withheld'),end('withheld')-end('kept')])
        }
      }
    }
  }
})

test('receipt verification replays ranking, prior evidence, physics and assumptions from the trusted panel',()=>{
  const r=archive.rank({},[archivedFive]).ranked[0].receipt
  for(const change of [
    x=>x.scope.seed++,x=>x.reading.rule.buried='include',x=>x.reading.rule.minimumMm=.5,
    x=>x.prior[0].value=6,x=>x.score.rank++,x=>x.outcomes[0].eliminated=[],
    x=>x.outcomes[1].predictions[0].deltaMm*=-1,x=>x.protocol.schedule.cell.cost=0.1,
    x=>x.resources.after.withheld.consumed=true,x=>x.scope.candidates.pop()
  ]){
    const copy=roundTrip(r)
    change(copy)
    assert.throws(()=>archive.verify(copy))
  }
  assert.throws(()=>planner(panel(.5)).verify(r))
  assert.throws(()=>bench.verify(r))
  r.protocol.schedule.cell.cost=4
  assert.equal(archive.rank({},[archivedFive]).ranked[0].receipt.protocol.schedule.cell.cost,0)
})

test('a six-unit cap changes the first recommendation if all branches must remain feasible',()=>{
  const greedy=bench.rank(next),safe=bench.rank(reserve)
  const a=greedy.ranked[0],b=safe.ranked[0]
  assert.deepEqual([a.row.id,a.quote.total,a.quote.after.kept.consumed],[all,6,true])
  assert.deepEqual([b.row.id,b.quote.total,b.reserveUnits,b.quote.after.kept.consumed],[length,2,3,false])
  assert.equal(safe.minimumUnits,5)
  assert.equal(a.split,13)
  assert.equal(b.split,13)
  assert.deepEqual(a.outcomes.map(o=>o.models),b.outcomes.map(o=>o.models))
  assert.equal(safe.rejected.row.id,all)
  assert.deepEqual(safe.rejected.quote.reasons,['followup_budget'])
  assert.equal(safe.rejected.reserveUnits,3)
  assert(bench.verify(roundTrip(b.receipt)))
  const trap=bench.rank(next,[bench.record(all,5)])
  assert.equal(trap.status,'inadmissible')
  assert.deepEqual(trap.models,twin)
  assert(trap.blocked.reading_budget>0)
  const follow=bench.rank(reserve,[bench.record(length,227)]).ranked[0]
  assert.equal(follow.row.id,local)
  assert.deepEqual([follow.quote.cost,follow.quote.setup,follow.quote.after.spent],[1,2,5])
  assert.deepEqual(bench.rank(reserve,[bench.record(length,227),bench.record(local,3)]).models,['6-count'])
})

test('consumption is run-local, irrevocable and distinct from a change before the snapshot',()=>{
  const cut=bench.record('kept/135/census/all',6)
  const lost=bench.rank({allowSection:true},[cut])
  assert.equal(lost.status,'inadmissible')
  assert.deepEqual(lost.models,['6-skip','7-count','7-skip'])
  assert(lost.blocked.specimen_consumed>0&&lost.blocked.no_completion>0)
  assert.equal(lost.minimumUnits,null)
  assert(!bench.rank({allowSection:true}).ranked.some(r=>r.row.id===cut.id))
  const other=bench.rank({reserve:false},[cut])
  assert(other.ranked.every(x=>x.row.side==='withheld'))
  assert.equal(other.ranked[0].row.id,'withheld/139/cell/840')
  const stuck=bench.rank({reserve:false},[cut,bench.record(other.ranked[0].row.id,1)])
  assert.deepEqual(stuck.models,['7-count','7-skip'])
  assert(histories('withheld').some(h=>h.join()===stuck.models.join()))
  assert.equal(stuck.status,'inadmissible')
  assert.throws(()=>bench.rank({},[cut,bench.record(all,6)]),/specimen_consumed/)
  const chemistry=bench.rank({sensor:'host',allowSection:true,reserve:false})
  assert.equal(chemistry.status,'inadmissible')
  assert(chemistry.blocked.unmodeled_chemistry>0)
  assert.throws(()=>bench.rank({},[bench.record('kept/169/host/10',38)]),/unmodeled_chemistry/)
  assert.equal(archive.rank({sensor:'host'}).status,'measure')
})

test('both clocks advance independently, setup is paid once and imported evidence cannot cross protocols',()=>{
  const prior=[bench.record('withheld/135/cell/843',3)]
  const after=bench.rank({reserve:false},prior)
  assert.equal(after.resources.spent,3)
  const same=after.ranked.find(x=>x.row.id==='withheld/139/cell/840')
  assert.equal(same.quote.setup,0)
  assert.equal(same.quote.after.spent,4)
  assert.throws(()=>bench.rank({},[bench.record(length,227),bench.record('kept/135/cell/843',2)]),/past_step/)
  assert.throws(()=>bench.rank({},[archivedFive]),/protocol/)
  assert.throws(()=>archive.rank({},prior),/protocol/)
  assert.throws(()=>planner(p,'lab'))
  for(const opt of [{budget:-1},{budget:0.1},{allowSection:'yes'},{reserve:1},{budegt:0}])
    assert.throws(()=>bench.rank(opt))
  assert.throws(()=>archive.rank({budget:3}))
  assert.equal(bench.rank({budget:0}).status,'inadmissible')
  assert.equal(bench.rank({until:129}).status,'indistinguishable')
  assert.equal(bench.rank({},[bench.record(length,null)]).status,'unavailable')
  assert.equal(bench.rank({},[bench.record(length,0)]).status,'outside_panel')
})

// An independent bounded feasibility check. Enumerate each affordable
// raw row, without the planner's partition pruning, menu or pricing code.
// Below six units no sections are affordable. Preparation is excluded.
function feasible(p,goal,units){
  const rows=p.rows.filter(r=>['length','cell'].includes(r.kind))
  const memo=new Map()
  function walk(ids,money,kept,withheld){
    if(ids.length===1||goal==='direction'&&ids.every(i=>p.hypotheses[i].direction===p.hypotheses[ids[0]].direction))
      return true
    if(money<1)return false
    const key=[ids.join(''),money,kept,withheld].join('/')
    if(memo.has(key))return memo.get(key)
    const ok=rows.some(row=>{
      const alt=row.side==='withheld'
      const left=money-(row.kind==='length'?2:1)-(alt&&!withheld?2:0)
      if(left<0||row.step<(alt?withheld:kept))return false
      if(row.control&&ids.some(i=>row.control[i]!==row.values[i]))return false
      const values=[...new Set(ids.map(i=>row.values[i]))]
      return values.length>1&&values.every(v=>walk(ids.filter(i=>row.values[i]===v),
        left,alt?kept:row.step,alt?row.step:withheld))
    })
    memo.set(key,ok)
    return ok
  }
  return walk([0,1,2,3,4,5],units,0,0)
}

test('independent search checks the minimum and every funded path for both goals and five thresholds',()=>{
  for(const floor of floors)for(const [goal,budget] of [['model',5],['direction',4]]){
    const p=panel(floor),q=planner(p,'bench')
    assert(!feasible(p,goal,budget-1))
    assert(feasible(p,goal,budget))
    const impossible=q.rank({goal,budget:budget-1,allowSection:true})
    assert.equal(impossible.status,'inadmissible')
    assert.equal(impossible.minimumUnits,budget)
    const tree=q.tree({goal,budget,allowSection:true})
    for(const [i,h] of p.hypotheses.entries()){
      let n=tree
      while(n.status==='measure'){
        assert(n.receipt.resources.after.spent+n.receipt.resources.reserveUnits<=budget)
        const value=p.rows.find(r=>r.id===n.id).values[i]
        n=n.branches.find(b=>b.value===value).next
      }
      assert.equal(n.status,'resolved')
      assert(n.models.includes(h.id))
      assert.deepEqual(n.directions,[h.direction])
      if(goal==='model')assert.deepEqual(n.models,[h.id])
    }
  }
})
