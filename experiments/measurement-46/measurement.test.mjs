import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {open} from '../epistemic-46/experiment.mjs'
import {panel,floors,histories} from './panel.mjs'
import {planner} from './planner.mjs'
import {replay,validateSamples,challenge,study} from './study.mjs'

const p=panel(),q=planner(p),data=open()
const first='kept/139/census/all',local='withheld/135/cell/843'
const five=q.record(first,5)
const twin=['5-skip','6-count']
const best=(opt={},e=[])=>q.rank(opt,e).ranked[0]

// Dense enumeration, independent of the sparse cell union in panel.mjs.
// No administrative, step-200 or truth-labelled feature is eligible.
test('all 334,390 instrument locations are covered, with lossless pruning of constants',()=>{
  const rows=new Map(p.rows.map(r=>[r.id,r]))
  let count=0,pruned=0
  for(const side of ['kept','withheld'])for(let step=115;step<200;step++){
    const runs=p.hypotheses.map(h=>data.cases[h.id][side].observed)
    const samples=runs.map(run=>run.frames.find(f=>f.step===step))
    const counts=samples.map(f=>{
      const c=new Uint16Array(1920)
      for(const x of f.crystals)if(!x.buried&&!x.dissolved&&x.mineral==='ferrimolybdite')c[x.cell]++
      return c
    })
    function check(kind,id,values){
      count++
      if(values.every(n=>n===values[0])){pruned++;return}
      const name=[side,step,kind,id].join('/')
      assert.deepEqual(rows.get(name).values,values)
      rows.delete(name)
    }
    for(let cell=0;cell<1920;cell++)check('cell',cell,counts.map(c=>c[cell]))
    check('census','all',counts.map(c=>c.reduce((a,b)=>a+b,0)))
    check('host',10,runs.map(r=>r.enclosures.find(e=>e.step<=step&&e.guest_crystal_id===10)?.host_crystal_id??'none'))
    for(let id=1;id<=45;id++)
      check('length',id,samples.map(f=>Math.round(f.crystals.find(c=>c.id===id).length*10)))
  }
  assert.deepEqual([count,pruned,rows.size],[334390,332752,0])
  assert.equal(p.total,count)
  assert.equal(p.constants,pruned)
})

test('every score matches direct enumeration of disagreeing pairs for both goals',()=>{
  for(const goal of ['model','direction']){
    const scores=q.rank({goal,robust:false})
    for(const row of p.rows){
      let edges=0,split=0
      for(let i=0;i<6;i++)for(let j=0;j<i;j++){
        if(goal==='direction'&&p.hypotheses[i].direction===p.hypotheses[j].direction)continue
        edges++
        if(row.values[i]!==row.values[j])split++
      }
      assert.equal(scores.before,edges)
      const receipt=scores.ranked.find(r=>r.row.id===row.id)
      assert.equal(receipt?.split??0,split)
      if(receipt){
        const conflicts=receipt.outcomes.map(g=>{
          const selected=p.hypotheses.filter(h=>g.models.includes(h.id))
          const n=selected.length,k=selected.filter(h=>h.direction==='shorter').length
          return goal==='model'?n*(n-1)/2:k*(n-k)
        })
        assert.equal(receipt.worst,Math.max(...conflicts))
      }
    }
  }
})

test('the first intact census attains the information ceiling on one run',()=>{
  const intact=histories('kept'),intervention=histories('withheld')
  assert.deepEqual(intact,[['5-count'],twin,['6-skip','7-count'],['7-skip']])
  assert.deepEqual(intervention,[['5-count','5-skip'],['6-count','6-skip'],['7-count','7-skip']])
  const score=best()
  assert.equal(score.row.id,first)
  assert.deepEqual(score.outcomes.map(g=>g.models),intact)
  assert.deepEqual(score.row.values,[4,5,5,6,6,7])
  assert.equal(score.split,13)
  assert.equal(score.maxLeft,2)
  assert.equal(score.bits.toFixed(6),'1.918296')
  assert.equal(best({access:'withheld'}).split,12)
  assert.equal(best({until:138}).split,11)
  assert.equal(q.rank({until:129}).status,'indistinguishable')
  assert.equal(best({sensor:'length'}).row.id,'kept/157/length/38')
  assert.equal(best({sensor:'length'}).split,13)
  assert.equal(best({sensor:'cell'}).row.id,'kept/135/cell/843')
})

test('once the original history is known, the two twins require an intervention',()=>{
  const evidence=[five]
  assert.deepEqual(q.rank({},evidence).models,twin)
  assert.equal(q.rank({access:'kept'},evidence).status,'indistinguishable')
  assert.equal(q.rank({until:134},evidence).status,'indistinguishable')
  assert.equal(best({},evidence).row.id,local)
  for(const [n,id] of [[2,'5-skip'],[3,'6-count']]){
    const final=q.rank({},[five,q.record(local,n)])
    assert.equal(final.status,'resolved')
    assert.deepEqual(final.models,[id])
    assert.equal(final.ranked.length,0)
  }
  assert.equal(best({},[q.record(first,6)]).row.id,'withheld/139/cell/840')
  assert.equal(q.rank({},[q.record(first,4)]).status,'resolved')
  assert.equal(q.rank({},[q.record(first,7)]).status,'resolved')
})

test('predicting a direction can stop before identifying the rule',()=>{
  const state=q.rank({goal:'direction'})
  const top=state.ranked[0]
  assert.equal(state.before,5)
  assert.equal(top.split,4)
  assert.equal(top.row.id,'kept/135/census/all')
  const six=q.record(top.row.id,6)
  const answer=q.rank({goal:'direction'},[six])
  assert.equal(answer.status,'resolved')
  assert.deepEqual(answer.directions,['longer'])
  assert.equal(answer.models.length,3)
  assert.equal(q.rank({},[six]).status,'measure')
  assert.equal(best({goal:'direction'},[q.record(top.row.id,5)]).row.id,local)
})

test('missing, bounded and contradictory observations cannot invent knowledge',()=>{
  assert.equal(q.rank({},[q.record(first,null)]).status,'unavailable')
  assert.equal(q.rank({},[q.record(first,9)]).status,'outside_panel')
  assert.equal(q.rank({},[five,q.record(first,6)]).status,'outside_panel')
  assert.deepEqual(q.rank({},[five,q.record(local,[2,3])]).models,twin)
  assert.throws(()=>q.record('kept/200/model/truth',6))
  assert.throws(()=>q.rank({},[q.record(first,'5')]))
  assert.throws(()=>q.rank({},[q.record(first,[])]))
  assert.throws(()=>planner(panel(0.5)).rank({},[five]),/different panel/)
  assert.throws(()=>q.rank({until:200}))
  assert.throws(()=>panel(-1))
})

test('the draw check removes brittle readings, with no dependence on row or model order',()=>{
  const normal=q.rank()
  assert.equal(normal.ranked.length,1201)
  assert.equal(p.rows.length-normal.ranked.length,437)
  assert(normal.ranked.every(r=>r.row.stable))
  const reverse=xs=>[...xs].reverse()
  const rr=planner({...p,hypotheses:reverse(p.hypotheses),
    rows:reverse(p.rows).map(r=>({...r,values:reverse(r.values),control:r.control&&reverse(r.control)}))})
  for(const history of [[],[five]]){
    const order=r=>r.ranked.map(e=>[e.row.id,e.split,e.worst])
    assert.deepEqual(order(rr.rank({},history)),order(q.rank({},history)))
  }
})

test('sixty masked challenges finish in one or two readings',()=>{
  let total=0
  for(const floor of floors)for(const goal of ['model','direction']){
    const walks=challenge(panel(floor),{goal})
    assert.deepEqual(walks.map(w=>w.evidence.length),goal==='model'?[1,2,2,2,2,1]:[1,2,2,1,1,1])
    for(const w of walks){
      assert.equal(w.status,'resolved')
      if(goal==='model')assert.deepEqual(w.remaining,[w.source])
      assert.deepEqual(w.directions,[p.hypotheses.find(h=>h.id===w.source).direction])
      total++
    }
  }
  assert.equal(total,60)
})

test('the half-millimeter sensor delays the local test and prevents a false exclusion',()=>{
  const half=panel(0.5),h=planner(half)
  const r=h.rank({},[h.record(first,5)])
  assert.equal(r.ranked[0].row.id,'withheld/137/cell/843')
  assert(!half.rows.some(row=>row.id===local))
  const frames=data.cases['6-count'].withheld.observed.frames
  const lengths=[135,136,137].map(step=>frames[step-115].crystals.find(c=>c.id===50).length)
  assert.deepEqual(lengths.map(n=>n>=0.5),[false,false,true])
  assert.deepEqual(floors.map(f=>planner(panel(f)).rank().ranked[0].row.step),[139,139,140,146,157])
})

test('the four fresh samples identify six/count using counts alone, with separate verification',()=>{
  const report=study()
  assert.deepEqual(report.replays.map(s=>s.identified),['6-count','6-count'])
  for(const check of report.replays)assert.deepEqual(check.steps.map(s=>s.observation.value),[5,3])
  const samples=JSON.parse(readFileSync(new URL('producer/samples.json',import.meta.url),'utf8'))
  assert.equal(replay(p,samples.map(({observation})=>({observation}))).identified,'6-count')
  assert.throws(()=>replay(p,[...samples].reverse()),/different question/)
  assert.throws(()=>replay(p,samples.slice(0,1)))
  samples[1].seen[2].id=49
  assert.throws(()=>validateSamples(p,samples,data))
})
