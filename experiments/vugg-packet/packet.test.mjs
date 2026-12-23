import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash} from '../four-node/plane.mjs'
import {open,pins,query,whatIf} from './adapter.mjs'
import {manifest,checkManifest} from './manifest.mjs'
import {parity} from './parity.mjs'
import {html} from './report.mjs'

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const packet=read('packet.json'),control=read('control.json'),view=open()
const get=id=>query(view,id).candidate
const entry=id=>view.manifest.find(t=>t.id===id)

test('one pinned run, one chemistry cell, four actual production verdicts',()=>{
  assert.equal(view.parity,'matched')
  assert.equal(view.origin.commit,'1b8a9dfadc57ec969d69b5081738cd9c2f081cde')
  assert.deepEqual([view.origin.simVersion,view.origin.seed,view.origin.shapeSeed,view.origin.steps],[286,42,3,200])
  assert.deepEqual(view.address,{vertexIndex:1041,ringIdx:8,cellIdx:81})
  assert.equal(view.chemistryCell,'cell:1041')
  assert.deepEqual(view.candidates.map(c=>c.crystalId),[5,8,17,86])
  assert.equal(view.terminal,control.terminal)
  assert.equal(hash(view),pins.projection)
  for(const p of control.production){
    const c=get(p.id)
    assert.equal(c.verdict,p.verdict)
    assert.equal(c.step,200)
    assert.equal(c.mineral,p.mineral)
    assert.equal(c.acceptedUm,p.acceptedUm)
    assert.equal(c.zoneIndex,p.zoneIndex)
    assert.deepEqual(c.inventoryPerUm,p.inventoryPerUm)
    const {schema,...receipt}=p.allocation
    const {why,...observed}=c.allocation
    assert.deepEqual(observed,receipt)
  }
})

test('the same mineral score can belong to crystals with different growth and debit',()=>{
  const a=get(8),b=get(17)
  assert.equal(Object.keys(view.scores).length,3)
  assert.strictEqual(query(view,8).score,query(view,17).score)
  assert.equal(a.drive.sigma,b.drive.sigma)
  assert.equal(a.drive.omega,null)
  assert.equal(b.drive.affinity,null)
  assert.equal(a.geometry.burialMultiplier,null)
  assert.equal(b.geometry.burialMultiplier,0.12)
  assert.equal(a.allocation.scaling,1)
  assert.equal(b.allocation.scaling,1)
  assert.equal(b.requestedUm,22.454469337421493)
  assert.equal(b.acceptedUm,2.6945363204905792)
  assert.equal(b.geometry.rawUmAfter,0.5389072640981158)
  assert.equal(b.allocation.allocated_per_species.Cd,0.201928551857564)
  assert.equal(b.debits.find(d=>d.reservoir==='Cd').amount,0.024231426222907637)
  assert.equal(b.capacity.find(d=>d.reservoir==='Cd').supportedUm,79.09217962672066)
  assert.equal(b.budgetCap,null)
})

test('diffusion and distinct sequential pre-debit pools survive without invented face evidence',()=>{
  assert.equal(view.transport.step,199)
  assert.equal(view.transport.rate,0.05)
  assert.equal(view.preAllocation.sameVoxelAsDiffusion,true)
  assert.equal(view.transport.beforeDiffusion.Cd,0.6915562199173485)
  assert.equal(view.transport.afterDiffusion.Cd,view.preAllocation.localFluid.Cd)
  const seen=new Set([view.preStep,view.preAllocation.fingerprint])
  const pool={...view.preAllocation.localFluid}
  for(const c of view.candidates){
    seen.add(c.preBudget.fingerprint)
    assert.equal(query(view,c.crystalId).surfaceEvidence,'unavailable')
    for(const d of c.debits){
      assert.equal(c.preBudget.fluid[d.reservoir],pool[d.reservoir])
      assert.equal(d.before,pool[d.reservoir])
      assert.equal(d.before-d.after,d.amount)
      pool[d.reservoir]=d.after
    }
  }
  assert.equal(seen.size,6)
  assert.deepEqual(get(5).debits.map(d=>d.reservoir),['Pb','S_sulfide'])
  assert.deepEqual(get(86).debits.map(d=>d.reservoir),['Ba','S_sulfate'])
})

test('the manifest distinguishes original scopes and one application from two references',()=>{
  assert.equal(entry('greenockite/surface-energy').scope,'mineral')
  assert.equal(entry('greenockite/surface-energy').value,0)
  assert.equal(entry('greenockite/competition').scope,'mineral-in-cell')
  assert.equal(entry('greenockite/competition').owner,'cell:1041/greenockite')
  assert.equal(entry('allocation').scope,'chemistry-cell')
  assert.equal(entry('crystal:17/burial').scope,'crystal')
  assert.equal(entry('crystal:17/fill').scope,'cavity')
  assert.equal(entry('diffusion').scope,'voxel-grid')
  assert.equal(entry('transport/cell:1041').scope,'chemistry-cell')
  assert(view.manifest.every(t=>t.count===1&&t.adapterApplications===0))
  assert.equal(view.manifest.filter(t=>t.id==='greenockite/surface-energy').length,1)
})

test('the actual +2 and −2 cancellation cannot hide double counting or omission',()=>{
  const o=packet.observation
  const pair=[entry('greenockite/temperature'),entry('greenockite/competition')]
  assert.deepEqual(pair.map(x=>x.value),[2,-2])
  const sum=entries=>entries.filter(t=>t.id.startsWith('greenockite/')).reduce((s,t)=>s+t.value,0)
  checkManifest(o,view.manifest.slice().reverse())
  for(const list of [[...view.manifest,...pair],view.manifest.filter(t=>!pair.includes(t))]){
    assert.equal(sum(list),sum(view.manifest))
    assert.throws(()=>checkManifest(o,list),/multiset/)
  }
  for(const change of [{count:2},{scope:'surface'},{adapterApplications:1},{owner:'F022567'}]){
    const list=structuredClone(view.manifest)
    Object.assign(list.find(e=>e.id==='greenockite/surface-energy'),change)
    assert.throws(()=>checkManifest(o,list),/multiset/)
  }
  const altered=structuredClone(o)
  const mods=altered.scores.find(s=>s.mineral==='greenockite').modifiers
  mods.push(...mods.filter(m=>['temperature','competition'].includes(m.source)))
  assert.throws(()=>manifest(altered),/initiative terms/)
})

test('untrusted edits fail even if a matching local manifest is supplied',()=>{
  for(const edit of [p=>p.origin.seed++,p=>p.origin.commit='other',p=>p.observation.preStep='0'.repeat(64),
    p=>p.observation.applications[0].preBudget.fluid.Pb++,p=>p.observation.scores[1].sigma++,
    p=>p.observation.applications[2].debits[0].amount++,p=>p.observation.cell='cell:1042',
    p=>p.observation.transport.rate++,p=>p.observation.applications.reverse()]){
    const bad=structuredClone(packet)
    edit(bad)
    bad.manifest=manifest(bad.observation)
    assert.throws(()=>open(JSON.stringify(bad)),/untrusted frozen packet/)
  }
  const fake=structuredClone(control)
  fake.production[0].acceptedUm=0
  assert.throws(()=>open(undefined,JSON.stringify(fake)),/untrusted production control/)
  assert.throws(()=>parity(packet,fake),/production verdict/)
})

test('domain checks independently reject substituted budgets, overdraw and altered grants',()=>{
  for(const change of [o=>o.applications[0].debits[0].amount++,
    o=>o.applications[2].capacity[0].supportedUm=0,
    o=>o.allocations[3].scaling=0,
    o=>o.applications[2].preBudget.fluid.Cd++,
    o=>o.dry[1].mineral='galena']){
    const bad=structuredClone(packet)
    change(bad.observation)
    bad.manifest=manifest(bad.observation)
    assert.throws(()=>parity(bad,control))
  }
})

test('read-only queries separate absent evidence from edits outside the frozen model',()=>{
  const before=hash(view)
  assert.deepEqual(whatIf(view,17),query(view,17))
  assert.equal(query(view,999).status,'unavailable')
  assert.equal(query(view,'greenockite').status,'unavailable')
  for(const change of ['unbury','remove-coating','lower-temperature','move-cell','add-cadmium','change-draw']){
    assert.equal(whatIf(view,17,[change]).status,'outside_frozen_model')
    assert.equal(whatIf(view,17,[change]).candidate,undefined)
  }
  assert.throws(()=>query(structuredClone(view),17),/verified/)
  assert.throws(()=>get(17).debits[0].amount=1,TypeError)
  assert.throws(()=>query(view,8).score.modifiers.pop(),TypeError)
  assert.equal(hash(view),before)
  assert.equal(JSON.stringify(open()),JSON.stringify(view))
})

test('the offline report exposes every original receipt without a live solver',()=>{
  const page=html(view)
  assert(!page.includes('<script'))
  assert.equal(page.match(/<details>/g).length,7)
  for(const c of view.candidates){
    assert(page.includes(c.preBudget.fingerprint))
    for(const d of c.debits)assert(page.includes(String(d.amount)))
  }
  assert(page.includes('0.20193 mg/kg'))
  assert(page.includes('0.02423 mg/kg'))
})
