import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {hash} from '../four-node/plane.mjs'
import {manifest} from '../vugg-packet/manifest.mjs'
import {open as mvt,whatIf,pins as mvtPins} from '../vugg-packet/adapter.mjs'
import {fixtures,runs} from './cases.mjs'
import {review,balances} from './review.mjs'
import {html,questions} from './report.mjs'
import {open,pins,query,without} from './experiment.mjs'

const raw=JSON.parse(readFileSync(new URL('competition.json',import.meta.url)))
const e=open()
const decision=(fixture,id)=>query(e,fixture,id).actual

test('unmodified baseline and veto-only controls independently match every observed production result',()=>{
  assert.equal(hash(e),pins.projection)
  assert.equal(e.burial.receipt,mvtPins.packet)
  assert.equal(runs.length,5)
  for(const [i,spec] of runs.entries()){
    const {control,observed}=raw.entries[i]
    const view=e[spec.name]
    assert.deepEqual(control.production,observed.production)
    assert.equal(control.terminal,view.terminal)
    assert.equal(control.executed===view.origin.bundleHash,spec.veto===null)
    assert.deepEqual(view.candidates.map(c=>c.crystalId),spec.ids)
    assert.deepEqual(view.engineEntries.map(c=>c.id),spec.ids)
    assert.equal(view.origin.shapeSeed,4)
    assert.equal(view.surfaceEvidence,'unavailable')
    assert(view.manifest.every(t=>t.count===1&&t.adapterApplications===0))
    for(const p of control.production){
      const c=view.candidates.find(c=>c.crystalId===p.id)
      if(p.zone){
        assert.equal(p.zone.acceptedUm,c.acceptedUm)
        assert.deepEqual(p.zone.inventoryPerUm,c.inventoryPerUm)
      }else assert.equal(p.skipReason,c.skipReason)
    }
  }
})

test('MVT #17 gets 100% and grows 12% through burial, with the original debit and frozen boundary',()=>{
  const c=decision('burial',17)
  assert.equal(c.reason,'burial')
  assert.equal(c.grantedFraction,1)
  assert.equal(c.acceptedUm,2.6945363204905792)
  assert.equal(c.amounts[0].debited,0.024231426222907637)
  assert.equal(c.amounts[0].unmet,0)
  assert.equal(without(e,'burial',17,8).status,'outside_frozen_model')
  assert.equal(whatIf(mvt(),17,['remove-neighbor']).status,'outside_frozen_model')
})

test('every formula fits alone in cell 843, only the combined Mo demand exceeds the shared pool',()=>{
  const v=e.molybdenum
  assert.equal(v.origin.steps,116)
  assert.equal(v.chemistryCell,'cell:843')
  assert.equal(new Set(v.candidates.map(c=>c.drive.sigma)).size,1)
  assert.equal(v.manifest.filter(x=>x.id==='ferrimolybdite/competition').length,1)
  assert.equal(v.balances.Mo.available,18.091630308594116)
  assert.equal(v.balances.Mo.requested,19.27695531611416)
  assert(v.balances.Fe.unmet>0) // Mo limits the whole formula, including Fe.
  assert(v.balances.Fe.requested<v.balances.Fe.available)
  for(const c of v.candidates){
    for(const [s,x] of Object.entries(c.allocation.requested_per_species))assert(x<=v.balances[s].available)
  }
  assert.deepEqual(v.candidates.map(c=>c.allocation.scaling),[0.9742931064964033,1,0.8640991045038097])
  assert.deepEqual(v.candidates.map(c=>c.allocation.allocation_rounds),[2,1,2])
  assert.deepEqual(v.candidates.map(c=>c.allocation.limiting_species),['Mo',null,'Mo'])
})

test('dissolving host #22 returns Mo and S after allocation and before any positive debit',()=>{
  for(const v of [e.molybdenum,e['molybdenum-without-46']]){
    assert.equal(v.returns.length,1)
    const r=v.returns[0]
    assert.deepEqual([r.id,r.mineral,r.thicknessUm],[22,'molybdenite',-20])
    assert.deepEqual(r.inventory,{Mo:0.15351999999999996,S:0.10262400000000002})
    assert.equal(r.before.Mo,v.balances.Mo.available)
    assert.equal(r.after.Mo,18.245150308594116)
    assert.equal(r.after.Mo,v.candidates[0].preBudget.fluid.Mo)
    assert.equal(v.balances.Mo.afterDebits,v.beforeNextDiffusion.Mo)
    assert(v.candidates.every(c=>c.debits.every(d=>d.after>=0&&d.before-d.after===d.amount)))
  }
  assert.equal(e.molybdenum.balances.Mo.afterDebits,0.1535200000000021)
  assert.equal(e['molybdenum-without-46'].balances.Mo.afterDebits,6.437147475451314)
})

test('the same withheld birth changes #38 and leaves #44 at full growth',()=>{
  const a=without(e,'molybdenum',38,46),b=without(e,'molybdenum',44,46)
  assert.equal(a.status,'paired_rerun')
  assert.equal(a.actual.reason,'shared_reagent_limit')
  assert.equal(a.actual.acceptedUm,280.26381588140765)
  assert.equal(a.alternate.acceptedUm,287.6586255333854)
  assert.equal(a.deltaUm,7.394809651977766)
  assert.equal(b.actual.acceptedUm,225.10856367726257)
  assert.equal(b.deltaUm,0)
  assert.equal(b.growthChanged,false)
  assert.deepEqual(a.evidence,b.evidence)
  for(const pair of [a,b]){
    assert.equal(pair.engineRngChanged,false)
    assert.equal(pair.requestChanged,false)
    assert.equal(pair.initiativeChanged,false)
    assert.equal(pair.actual.material.source,'cell_reservoirs')
    assert.equal(pair.actual.material.packetLineage,'unavailable')
    assert.notEqual(pair.actual.receipt,pair.alternate.receipt)
  }
})

test('zero Zn preserves two positive attempts without creating a zone, a budget or a debit',()=>{
  const v=e.zinc
  assert.equal(v.balances.Zn.available,0)
  assert.equal(v.balances.Zn.unmet,v.balances.Zn.requested)
  assert.equal(decision('zinc',16).acceptedUm,116.8158018178329)
  for(const id of [17,18]){
    const c=decision('zinc',id)
    assert.equal(c.reason,'stock_exhausted')
    assert.equal(c.limitingSpecies,'Zn')
    assert.equal(c.verdict,'zero_grant')
    assert.equal(c.material.source,'none')
    assert.equal(c.zoneIndex,null)
    assert(c.amounts.every(a=>a.requested>0&&a.granted===0&&a.debited===0))
    assert.equal(v.manifest.filter(t=>t.id==='crystal:'+id+'/skip').length,1)
    assert(!v.manifest.some(t=>t.id==='crystal:'+id+'/budget'))
  }
})

test('absence can alter initiative and the engine draw while growth stays zero',()=>{
  const a=without(e,'zinc',17,18),b=without(e,'zinc',18,17)
  for(const pair of [a,b]){
    assert.equal(pair.growthChanged,false)
    assert.equal(pair.initiativeChanged,true)
    assert.equal(pair.alternate.initiative-pair.actual.initiative,1)
    assert.equal(pair.alternate.reason,'stock_exhausted')
    assert.equal(pair.alternate.acceptedUm,0)
  }
  assert.equal(a.requestChanged,false)
  assert.equal(a.engineRngChanged,false)
  assert.equal(b.engineRngChanged,true)
  assert.equal(b.requestChanged,true)
  assert.equal(b.alternate.requestedUm,163.41406241627251)
})

test('birth withheld, no evidence, zero grant and unsupported intervention remain distinct',()=>{
  const answer=without(e,'zinc',17,17)
  assert.equal(answer.status,'birth_withheld')
  assert.equal(answer.alternate,undefined)
  assert.equal(answer.deltaUm,undefined)
  assert.equal(query(e,'zinc',17).status,'recorded')
  assert.equal(query(e,'molybdenum',17).status,'unavailable')
  assert.equal(query(e,'zinc','17').status,'unavailable')
  assert.equal(without(e,'zinc',18,999).status,'unavailable')
  assert.equal(without(e,'molybdenum',44,38).status,'outside_frozen_model')
  assert.equal(without(e,'molybdenum',44,38).deltaUm,undefined)
})

test('a paired question is answered exclusively from the verified baseline and the corresponding rerun',()=>{
  for(const [name,spec] of Object.entries(fixtures)){
    for(const id of spec.ids)for(const neighbor of spec.ids){
      const a=without(e,name,id,neighbor)
      if(!spec.newborns.includes(neighbor))assert.equal(a.status,'outside_frozen_model')
      else if(id===neighbor)assert.equal(a.status,'birth_withheld')
      else {
        const control=raw.entries.find(r=>r.control.name===name+'-without-'+neighbor).control
        const target=control.production.find(c=>c.id===id)
        assert.equal(a.alternate.acceptedUm,target.zone?.acceptedUm??0)
        assert.equal(a.deltaUm,a.alternate.acceptedUm-a.actual.acceptedUm)
        assert.equal(a.actual.id,id)
      }
    }
  }
  assert.throws(()=>query(structuredClone(e),'zinc',17),/verified/)
  assert.throws(()=>decision('zinc',17).amounts.pop(),TypeError)
  assert.throws(()=>e.molybdenum.balances.Mo.available++,TypeError)
  assert.equal(hash(e),pins.projection)
})

test('counterfeits fail even after updating the contribution manifest',()=>{
  for(const [index,mutate] of [
    [0,o=>o.returns[0].inventory.Mo*=2],
    [0,o=>o.returns[0].before.Mo++],
    [0,o=>o.returns[0].after.Mo++],
    [0,o=>o.applications[0].debits[1].amount++],
    [0,o=>o.beforeNextDiffusion.Mo++],
    [1,o=>o.preStep='a'.repeat(64)],
    [1,o=>o.births[0].before='b'.repeat(64)],
    [1,o=>o.prior[0].zonesDigest='a'.repeat(64)],
    [1,o=>o.births[0].registered=true],
    [2,o=>o.skips.pop()],
    [2,o=>o.skips[0].storedZone={}],
    [2,o=>o.allocations[1].allocated_per_species.Zn=1],
    [2,o=>o.allocations[1].why='unavailable'],
    [2,o=>o.engineEntries.pop()],
    [3,o=>o.births[1].rngState++]
  ]){
    const fake=structuredClone(raw)
    const entry=fake.entries[index],o=entry.observed.observation
    mutate(o)
    entry.manifest=manifest(o)
    assert.throws(()=>open(JSON.stringify(fake)),/untrusted/)
    assert.throws(()=>review(fake,mvt(),mvtPins.packet))
  }
})

test('production substitutions, relabeled interventions and overdraw fail independently of trust pins',()=>{
  for(const change of [
    b=>b.entries.reverse(),
    b=>b.entries[0].control.production[0].zone.acceptedUm++,
    b=>b.entries[1].control.executed=b.entries[0].control.executed,
    b=>b.entries[2].control.production[1].skipReason='unknown',
    b=>b.entries[2].manifest.push(b.entries[2].manifest.at(-1))
  ]){
    const fake=structuredClone(raw)
    change(fake)
    assert.throws(()=>review(fake,mvt(),mvtPins.packet))
  }
  const edited=structuredClone(e.molybdenum)
  edited.preAllocation.localFluid.Mo-=1e-8
  assert.throws(()=>balances(edited),/overallocated/)
  edited.candidates[0].allocation.allocated_per_species.Mo+=1e-8
  assert.throws(()=>balances(edited),/inconsistent grant/)
})

test('the offline page presents six paired comparisons and four frozen decisions',()=>{
  const answers=Object.keys(fixtures).flatMap(key=>questions(e,key))
  assert.equal(answers.filter(a=>a.status==='paired_rerun').length,6)
  assert.equal(answers.filter(a=>a.status==='recorded').length,4)
  const page=html(e)
  assert.equal(page.match(/<article /g).length,answers.length)
  for(const a of answers)assert(page.includes(JSON.stringify(a,null,2)))
  assert(page.includes('+7.395 µm'))
  assert(page.includes(e.burial.receipt))
  assert(!/\bfetch\(|<script src|<iframe/.test(page))
})
