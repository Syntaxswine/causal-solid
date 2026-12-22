import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {input,scene} from '../surface-key/specimen.mjs'
import {stock,why} from '../surface-key/pulse.mjs'
import {dot} from '../hilbert-volume/geometry.mjs'
import {area,survey} from './sites.mjs'
import {allocate,encounter,verifyContributions} from './ledger.mjs'
import {alternatives,minimal,query} from './repairs.mjs'
import {films,initial,one,pulse,replay,whatIf} from './pulse.mjs'
import {study} from './study.mjs'
import {html} from './viewer.mjs'

const data=input(),world=scene(data)
const pair=(...ids)=>({...world,targets:world.targets.filter(t=>ids.includes(t.id))})
const open='F022050',wall='F022567',galena='F070483'
const nested=pair(wall,galena),clear=pair(open,galena)
const before=initial(nested)
const full=pulse(nested,before)
const sorted=films.slice().sort()
const json=x=>JSON.parse(JSON.stringify(x))

test('one key, distinct physical opportunities, one bounded patch and one cell per encounter',()=>{
  const {sites,record}=pulse(clear,initial(clear))
  assert.deepEqual(sites.map(s=>s.owner),['wall',5])
  assert.equal(new Set(sites.map(s=>s.physicalOpportunity)).size,2)
  assert.equal(new Set(sites.map(s=>s.chemistryCell)).size,1)
  for(const s of sites){
    const {normal,tangentU,tangentV}=s.faceFrame
    for(const [a,b] of [[normal,tangentU],[normal,tangentV],[tangentU,tangentV]])
      assert(Math.abs(dot(a,b))<1e-12)
    assert.equal(s.exposedPatch.length,4)
    assert.equal(s.exposedArea,area)
    assert.equal(s.supportChain.length,1)
    assert.equal(s.earlierHostHistory,'unavailable')
    assert.equal(query(record,s.id).outcome.admitted,true)
  }
  assert.equal(query(record,galena).outcome.result,'lost_draw')
  assert.equal(query(record,wall).status,'unavailable')
  assert.equal(query(null,wall).status,'unavailable')
  assert.throws(()=>allocate([record.causes[0],record.causes[0]],[1,4],'P1'),/duplicate opportunity/)
})

test('separate barrier, affinity and transport controls can each change the winner',()=>{
  const run=controls=>pulse(clear,initial(clear),{draw:[1,2],controls}).record
  assert.equal(run({}).outcome.winner,galena)
  for(const controls of [{[galena]:{barrier:1}},{[open]:{affinity:2}},{[open]:{transport:2}}]){
    const r=run(controls)
    assert.equal(r.outcome.winner,open)
    assert(r.causes.every(e=>e.admitted))
    assert(r.causes[0].propensity>r.causes[1].propensity)
  }
  assert.throws(()=>run({[open]:{barrier:null}}),/invalid fixture/)
  assert.throws(()=>run({[open]:{affinty:0}}),/unknown control/)
  assert.throws(()=>run({[wall]:{}}),/unknown control site/)
})

test('two moderate independent sites can jointly outrun a single better site',()=>{
  const controls={[open]:{barrier:2}}
  const single=pulse(clear,initial(clear),{controls,draw:[1,2]})
  assert.equal(single.record.outcome.winner,galena)
  const both=pair(open,wall,galena)
  const r=pulse(both,initial(both,one,films),{controls:{...controls,[wall]:{barrier:2}},draw:[1,2]})
  assert.deepEqual(r.record.causes.map(e=>e.propensity),[3,3,5])
  assert.equal(r.record.outcome.winner,wall)
  assert.equal(r.next.solids.length,1)
})

test('exact intervals, canonical order and draw validation',()=>{
  const a=survey(clear,[]).map(({site})=>encounter(site,one))
  const winner=draw=>allocate(a.slice().reverse(),draw,'P1').winner
  assert.equal(winner([0,1]),open)
  assert.equal(winner([1,2]),galena)
  assert.equal(winner([4503599627370495,9007199254740991]),open)
  for(const draw of [[-1,2],[1,1],[0,0],[1.5,3]])assert.throws(()=>winner(draw))
})

test('one owner can block two independent geometry checks without becoming five repairs',()=>{
  const {outcome,causal,counterfactual}=query(full.record,wall)
  assert.equal(outcome.admitted,false)
  assert.equal(causal.access.firstObservedBlocker,'F245531')
  assert.equal(causal.access.blockers.length,4)
  for(const b of causal.access.blockers){
    assert.equal(b.kind,'coating')
    assert.equal(b.evidence.path.length,1)
    assert.equal(b.evidence.volume.length,5)
    assert.equal(b.removalAloneSufficient,false)
    assert.equal(whatIf(nested,before,{},[b.id]).winner,galena)
  }
  assert.deepEqual(counterfactual.admission.sets,[sorted])
  assert.deepEqual(counterfactual.allocation.sets,[sorted])
  assert.equal(whatIf(nested,before,{},sorted).winner,wall)
  assert.throws(()=>whatIf(nested,before,{},['solid:5']),/unavailable/)
  assert.throws(()=>whatIf(nested,before,{},[films[0],films[0]]),/repeated/)
  assert.equal(full.next.solids[0].surface,galena)
})

test('the same four removals can admit the wall yet leave galena holding P1',()=>{
  const opts={draw:[1,2]}
  const q=query(pulse(nested,before,opts).record,wall)
  assert.deepEqual(q.counterfactual.admission.sets,[sorted])
  assert.equal(q.counterfactual.allocation.status,'unreachable_with_these_edits')
  const repaired=whatIf(nested,before,opts,sorted)
  assert.equal(repaired.winner,galena)
  assert.equal(repaired.outcomes[0].result,'lost_draw')
})

test('restoring local transport and removing coatings require a joint intervention',()=>{
  const opts={controls:{[wall]:{transport:0}}}
  const q=query(pulse(nested,before,opts).record,wall)
  const edits=[...sorted,'flow:B-coated-wall']
  assert.deepEqual(q.counterfactual.admission.sets,[edits])
  assert.equal(whatIf(nested,before,opts,edits).winner,wall)
  for(const id of edits)
    assert.equal(whatIf(nested,before,opts,edits.filter(x=>x!==id)).outcomes[0].admitted,false)
})

test('inclusion minimality preserves alternatives of different sizes even for a nonmonotone goal',()=>{
  const trials=alternatives(['c','a','b'],changes=>({wins:changes.join('')==='a'||changes.join('')==='bc'||changes.length===3}))
  assert.deepEqual(minimal(trials,t=>t.wins).sets,[['a'],['b','c']])
  assert.throws(()=>alternatives([...Array(13).keys()],()=>({})),/bound/)
})

test('frozen chemistry, predicate, inventory, geometry and local access can fail together',()=>{
  const state=initial(nested,{...one,packets:[],height:1,drive:0})
  const r=pulse(nested,state,{controls:{[wall]:{transport:0}}})
  const q=query(r.record,wall)
  assert.equal(q.causal.inventory_sufficient,false)
  assert.equal(q.causal.access.blockers.length,8)
  assert.equal(q.counterfactual.admission.status,'unreachable_with_these_edits')
  assert.equal(r.record.outcome.winner,null)
  assert.equal(r.next.solids.length,0)
  assert.deepEqual(r.next.broth,state.broth)
  assert.throws(()=>initial(nested,{...one,packets:['P1','P1']}))
})

test('publication spends each packet once, changes remaining drive, and exposes caps next pulse',()=>{
  const start=initial(world,{...stock,packets:['P1','P2']})
  const a=pulse(world,start),b=pulse(world,a.next),c=pulse(world,b.next)
  assert.equal(query(a.record,'G1/1').status,'unavailable')
  assert.equal(query(a.record,galena).causal.affinity.proxy,2)
  assert.equal(query(b.record,galena).causal.affinity.proxy,1)
  assert.equal(query(c.record,galena).causal.affinity.proxy,0)
  assert.equal(query(c.record,galena).causal.drive_permitted,'not_evaluated')
  assert.equal(query(c.record,galena).causal.inventory_sufficient,false)
  assert.equal(query(c.record,galena).causal.access.blockers[0].id,'stock_exhausted')
  assert.equal(b.sites.find(s=>s.id===open).occupancy,'covered')
  assert.equal(a.sites.find(s=>s.id==='F074054').occupancy,'behind-wall')
  assert.equal(a.sites.find(s=>s.id==='F073355').firstObservedBlocker,'F070468')
  assert.deepEqual(a.sites.find(s=>s.id==='F048289').blockers[0].evidence.path,['F051577','F054027'])
  assert.equal(c.record.outcome.winner,null)
  assert.deepEqual(b.next.solids.map(s=>s.packet),['P1','P2'])
  const history=why(b.next,'G2')
  assert.equal(history.material.packet,'P2')
  assert.deepEqual(history.support,b.sites.find(s=>s.id==='G1/1').supportChain)
  assert.equal(history.support.at(-1).surface,open)
})

test('replay rejects changed evidence, unknowns and stale geometry even if packets agree',()=>{
  const r=json(full.record)
  assert.deepEqual(replay(nested,json(before),{reverse:true},r),full.next)
  assert.equal(JSON.stringify(pulse(nested,before,{reverse:true}).record),JSON.stringify(full.record))
  assert(r.causes[0].barrierLedger.unresolved.every(t=>t.value===null&&t.evidence==='unresolved'))
  for(const change of [e=>e.access.blockers.pop(),e=>e.barrierLedger.unresolved.pop(),
    e=>e.access.blockers[0].evidence.volume.pop(),e=>e.access.blockers[0].removalAloneSufficient=true]){
    const edited=json(r)
    change(edited.causes[0])
    assert.throws(()=>replay(nested,before,{},edited),/testimony/)
  }
  const tampered=json(full.next)
  tampered.solids[0].crystal.top[0]+=1
  assert.throws(()=>pulse(nested,tampered),/checkpoint/)
  assert.throws(()=>pulse(clear,before),/different specimen/)
})

test('signed modifier multiset detects cancellation, omissions and changes of owner or site',()=>{
  const terms=['surface-energy','competition'].map((id,i)=>
    ({id,value:i?-1:1,count:1,sourceOwner:'synthetic',site:galena,evidence:'fixture-only'}))
  verifyContributions(terms,terms.slice().reverse())
  for(const bad of [[],[...terms,...terms],terms.map(t=>({...t,count:2})),
    terms.map(t=>({...t,site:wall})),terms.map(t=>({...t,sourceOwner:'other'}))]){
    assert.equal(bad.reduce((s,t)=>s+t.count*t.value,0),0)
    assert.throws(()=>verifyContributions(terms,bad),/contribution/)
  }
  const changed=json(full.record)
  changed.causes[0].barrierLedger.contributions.push(...terms,...terms)
  assert.throws(()=>replay(nested,before,{},changed),/contribution/)
})

test('three layouts, two orders, every coating subset and two draws reproduce the published evidence',()=>{
  const {evidence,lanes}=study(data)
  assert.equal(evidence.casesPerDraw,96)
  assert.deepEqual(evidence,JSON.parse(readFileSync(new URL('evidence.json',import.meta.url))))
  const page=html(evidence,lanes)
  assert(page.includes(JSON.stringify(query(lanes[1].records[15],wall))))
  assert(!page.includes('<script src='))
})
