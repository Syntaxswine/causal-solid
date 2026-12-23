import assert from 'node:assert/strict'
import test from 'node:test'
import {gzipSync} from 'node:zlib'
import {current,decide,key,models,plan,restore,revise,simulator,trial,unknown} from './assumptions.mjs'
import {compare,effect,frozen,open,sensitivity,underUnknown,why} from './experiment.mjs'
import {verify} from './review.mjs'
import {display} from './display.mjs'

const data=open()
const sim=simulator(),provisional=trial(),other=trial(5,false)
const change=(book,slot,value)=>revise(book,slot,{state:'provisional',value,basis:'test a different value'})
const remove=(book,slot)=>revise(book,slot,{state:'unknown'})
const noPolicy=remove(sim,'countBuried')
const rows=Object.values(data.cases)
const scenarios=['kept','withheld','aligned']

test('unknown has no payload, provisional has a reason, established is scoped to SIM 286',()=>{
  for(const slot of ['limit','countBuried']){
    const q=current(unknown(),slot)
    assert.equal(Object.hasOwn(q,'value'),false)
    assert(q.missing&&q.replaceWhen)
    for(const value of [null,0,false,6,undefined])
      assert.throws(()=>revise(sim,slot,{state:'unknown',value}))
    assert.throws(()=>revise(sim,slot,{state:'provisional',value:6}))
  }
  for(const n of [0,-1,NaN,1.5,true,'6'])assert.throws(()=>change(sim,'limit',n))
  assert.throws(()=>revise(sim,'limit',{state:'established',value:5}))
  assert.throws(()=>change(sim,'countBuried',0))
  assert.equal(plan(trial(6,false)).inputs.countBuried,false)
  assert.equal(plan(unknown()).status,'unresolved')
  assert.equal(why(data,trial(9),'kept',200,38).status,'untested')
})

test('revision history survives round trip and immutable forks have distinct IDs',()=>{
  const five=change(provisional,'limit',5),seven=change(provisional,'limit',7)
  const back=change(five,'limit',6)
  assert.equal(current(provisional,'limit').value,6)
  assert.equal(current(back,'limit').parent,five.heads.limit)
  assert.notEqual(five.heads.limit,seven.heads.limit)
  assert.equal(five.heads.countBuried,seven.heads.countBuried)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(back))),back)
  assert.throws(()=>{current(five,'limit').basis='measured'})
  const broken=structuredClone(back)
  delete broken.receipts[five.heads.limit]
  assert.throws(()=>restore(broken),/broken receipt/)
  const mutable=structuredClone(back)
  mutable.receipts[five.heads.limit].basis='unjustified'
  assert.throws(()=>restore(mutable))
  assert.throws(()=>plan(mutable))
})

test('repeating a run or returning to six does not confer established status',()=>{
  const r=change(change(provisional,'limit',5),'limit',6)
  for(const book of [r,provisional]){
    assert.equal(plan(book).model,plan(sim).model)
    assert.notEqual(plan(book).witness,plan(sim).witness)
    const a=why(data,book,'kept',200,38),b=why(data,sim,'kept',200,38)
    assert.equal(a.capture,b.capture)
    assert.deepEqual(a.crystal,b.crystal)
    assert.notEqual(a.testimony,b.testimony)
    assert.deepEqual(a.ancestry.map(x=>x.receipt.state),['provisional','provisional'])
    for(const side of scenarios){
      const comparison=compare(data,sim,book,side)
      assert(comparison.sameTrace&&comparison.sameTerminal)
      assert.deepEqual(comparison.changedValues,[])
      assert.equal(comparison.firstDecision,null)
    }
  }
})

test('the frozen step-135 comparison isolates one count check without predicting a birth',()=>{
  for(const [book,expected] of [[unknown(),['unresolved','unresolved']],[provisional,['block','pass']],
    [sim,['block','pass']],[trial(5),['block','block']],[trial(7),['pass','pass']],[noPolicy,['unresolved','pass']]]){
    assert.deepEqual(['kept','withheld'].map(s=>frozen(data,book,s).status),expected)
  }
  assert.deepEqual(frozen(data,noPolicy,'kept').count,[5,6])
  assert.deepEqual(frozen(data,noPolicy,'withheld').count,[5,5])
  assert.equal(frozen(data,remove(trial(5),'countBuried'),'kept').status,'block')
  assert.equal(frozen(data,remove(trial(7),'countBuried'),'kept').status,'pass')
  assert.equal(frozen(data,sim,'kept',84).status,'unavailable')
  assert.equal(decide(unknown(),[]).status,'pass')
  assert.equal(decide(sim,null).status,'unavailable')
  assert.throws(()=>decide(sim,[{id:1,buried:false},{id:1,buried:true}]))
})

test('partial knowledge can settle a single observation but leave a contrast unresolved',()=>{
  for(const limit of [5,6,7]){
    const book=remove(trial(limit),'countBuried')
    const without=underUnknown(data,book,'withheld',200,38)
    assert.equal(without.status,'independent')
    assert.deepEqual(without.answers[0].observation,without.answers[1].observation)
    assert.notEqual(without.answers[0].testimony,without.answers[1].testimony)
    assert.equal(underUnknown(data,book,'kept',200,38).status,'depends')
    assert.equal(effect(data,book).status,'unresolved')
    assert.equal(plan(book).status,'unresolved')
  }
  assert.equal(underUnknown(data,unknown(),'withheld',200,38).status,'outside_boolean_test')
  assert.equal(underUnknown(data,noPolicy,'aligned',200,38).status,'outside_boolean_test')
})

test('read, changed decision, changed observation and changed relationship have separate witnesses',()=>{
  const ancestry=side=>why(data,provisional,side,200,10).ancestry.map(a=>[a.slot,a.firstUse])
  assert.deepEqual(ancestry('kept'),[['limit',89],['countBuried',122]])
  assert.deepEqual(ancestry('withheld'),[['limit',89]])
  const d=compare(data,sim,trial(5),'kept')
  assert.deepEqual([d.firstDecision,d.firstProposal,d.firstSample,d.firstFluid],[129,130,130,130])
  assert.equal(frozen(data,trial(5),'kept').count[0],6)
  assert.equal(why(data,trial(5),'kept',135,38).gate.evaluation.count[0],5)
  assert.equal(compare(data,sim,unknown(),'kept').status,'no_comparison')
  assert.equal(compare(data,sim,trial(6,false),'aligned').pairingChanged,true)
})

test('two models fit the whole observed vugg and disagree when #46 is withheld',()=>{
  const ab=compare(data,sim,other,'kept')
  assert.equal(ab.firstTally,122)
  assert.equal(ab.firstDecision,null)
  assert(ab.sameTerminal&&ab.sameTrace)
  assert.deepEqual(ab.changes,[])
  const altered=compare(data,sim,other,'withheld')
  assert.equal(altered.firstDecision,131)
  assert.equal(altered.firstProposal,135)
  assert.equal(altered.firstSample,135)
  assert.equal(altered.changes.find(r=>r.id===38).firstFrame,136)
  assert.equal(altered.sameTrace,false)
  assert.equal(effect(data,sim).deltaMm.toFixed(3),'-3.242')
  assert.equal(effect(data,other).deltaMm.toFixed(3),'1.538')
})

test('the original opportunity for #50 remains queryable after 65 later steps',()=>{
  const q=(book,side,step,id)=>why(data,book,side,step,id)
  assert.equal(q(sim,'withheld',115,46).status,'not_yet_born')
  assert.equal(q(sim,'withheld',116,46).status,'birth_withheld')
  assert.equal(q(sim,'withheld',116,46).birth.proposal,46)
  assert.equal(q(sim,'withheld',134,50).birth,null)
  const missing=q(other,'withheld',200,50)
  assert.equal(missing.status,'absent')
  assert.equal(missing.birth.step,135)
  assert.equal(missing.birth.outcome,'count_blocked')
  assert.equal(missing.crystal,null)
  const newBirth=q(sim,'withheld',200,50)
  assert.equal(newBirth.birth.outcome,'registered')
  assert(newBirth.birth.draw<.18)
  assert.equal(newBirth.crystal.born,135)
  assert.equal(newBirth.crystal.cell,843)
  assert.equal(q(sim,'withheld',200,999).status,'unavailable')
  assert.equal(q(sim,'kept',114,10).status,'unavailable')
  assert.equal(effect(data,sim,50).status,'no_shared_birth')
})

test('all 2,088 gate outcomes and registrations agree with direct counting and the finite draw',()=>{
  let n=0
  for(const pair of rows)for(const side of scenarios){
    const obs=pair[side].observed
    const booked=obs.crystals.filter(c=>c.mineral==='ferrimolybdite')
    for(const g of obs.gates){
      const buried=new Set(g.visited.filter(c=>c.buried).map(c=>c.id))
      const eligible=booked.filter(c=>c.born<g.step&&(obs.burial==='count'||!buried.has(c.id)))
      assert.equal(g.blocked,eligible.length>=obs.limit)
      const registered=booked.find(c=>c.born===g.step)?.id
      const proposed=!g.blocked&&g.draw<.18
      assert.equal(registered,proposed&&(g.step!==116||side==='kept')?g.proposal:undefined)
      n++
    }
  }
  assert.equal(n,2088)
})

test('the early benefit survives every trial, the late reversal and three host switches require both assumptions',()=>{
  for(const lane of ['withheld','aligned']){
    const early=sensitivity(data,38,116,lane)
    assert(early.invariantDirection&&early.range[0]===early.range[1])
    assert.equal((early.range[0]*1000).toFixed(5),'7.39481')
    for(const id of [38,44]){
      const late=sensitivity(data,id,200,lane)
      assert.equal(late.invariantDirection,false)
      assert.deepEqual(late.rows.filter(r=>r.deltaMm<0).map(r=>r.model),['6-count'])
      assert.equal(late.rows.filter(r=>r.deltaMm>0).length,5)
      assert.equal(late.differences.length,3)
    }
    for(const m of models)for(const guest of [8,10,11]){
      const [a,b]=effect(data,trial(m.limit,m.countBuried),guest,200,lane).hosts
      assert.equal(a.id!==b.id,key(m)==='6-count')
    }
  }
  assert.equal(sensitivity(data,50).status,'incomplete')
})

test('portable comparisons agree with every source frame and never select a default for unknown',()=>{
  const d=display(data)
  for(const [name,opt] of Object.entries(d.choices.entries))assert.equal(opt.run===null,name.includes('?'))
  for(const [lane,{cases}] of Object.entries(d.comparisons))for(const r of cases){
    const pair=data.cases[r.key]
    for(const t of r.timeline){
      const lengths=side=>pair[side].observed.frames[t.step-115].crystals.filter(c=>[38,44].includes(c.id)).map(c=>c.length)
      const a=lengths('kept')
      assert.deepEqual(t.delta,lengths(lane).map((n,i)=>n-a[i]))
    }
  }
})

test('replay rejects detached receipts, false witnesses and engine substitutions independently of the file pin',()=>{
  const target=rows[0]
  const replace=edit=>{
    const pair=structuredClone(target)
    edit(pair)
    assert.throws(()=>verify({...data,cases:{...data.cases,'5-count':pair}}))
  }
  replace(p=>{p.book.receipts[p.book.heads.limit].value=7})
  replace(p=>{p.kept.observed.gates[50].visited[0].id=99})
  replace(p=>{p.kept.observed.gates[50].blocked=false})
  replace(p=>{p.aligned.observed.frames.at(-1).entries[0].start++})
  replace(p=>{p.withheld.control.terminal='a'.repeat(64)})
  assert.throws(()=>open(gzipSync(JSON.stringify({schema:data.schema}))),/different epistemic evidence/)
  assert.throws(()=>why(structuredClone(data),provisional,'kept',200,38),/verified evidence/)
})
