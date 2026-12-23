// Audit observed quantities. This module never evaluates Vugg's scoring,
// mineral engines, formula rules or allocator.
import assert from 'node:assert/strict'
import {hash} from '../four-node/plane.mjs'
import {projectCell} from '../vugg-packet/parity.mjs'
import {fixtures,runs} from './cases.mjs'

export const schema='vugg-competition/1'
const digest=s=>assert.match(s,/^[0-9a-f]{64}$/)
const byId=(list,id)=>list.find(c=>c.id===id)
const keys=x=>Object.keys(x).sort()
const positive=x=>Number.isFinite(x)&&x>0

// A sum of independently rounded allocations can exceed its pool by
// one last bit. The allowance applies only to the audit of published
// numbers. No tolerance decides a grant, veto, verdict or delta.
const within=(x,y)=>x<=y+8*Number.EPSILON*Math.max(Math.abs(x),Math.abs(y))
export function balances(view){
  const pool=view.preAllocation.localFluid
  const result={}
  function row(s){
    assert(Number.isFinite(pool[s])&&pool[s]>=0,'missing reservoir '+s)
    return result[s]??={available:pool[s],requested:0,granted:0,returned:0,debited:0,afterDebits:pool[s]}
  }
  for(const r of view.returns??[]){
    for(const [s,amount] of Object.entries(r.inventory)){
      const b=row(s)
      b.returned+=amount
      b.afterDebits=r.after[s]
    }
  }
  for(const c of view.candidates){
    const {scaling,requested_per_species:requests,allocated_per_species:grants,limiting_species:limit}=c.allocation
    assert(positive(c.requestedUm)&&c.requestedUm===c.drive.engineThicknessUm*view.timeScale)
    assert(scaling>=0&&scaling<=1)
    assert.equal(scaling===0,c.verdict==='zero_grant')
    assert.deepEqual(keys(requests),keys(grants))
    if(scaling<1)assert(positive(requests[limit]),'unknown limiting species')
    else assert.equal(limit,null)
    if(scaling===0)assert.equal(pool[limit],0,'only exhausted-pool skips supported')
    else {
      // Verify the recorded units at each stage. These fixtures have
      // no further fill attenuation or last-minute formula cap.
      const g=c.geometry
      assert.equal(g.rawUmBefore,c.drive.engineThicknessUm*scaling)
      assert.equal(g.rawUmAfter,g.rawUmBefore*(g.buried?g.burialMultiplier:1))
      assert.equal(g.fill.multiplier,1)
      assert.equal(c.budgetCap,null)
      assert.equal(g.rawUmAfter*view.timeScale,c.acceptedUm)
      assert.deepEqual(c.debits.map(d=>d.reservoir).sort(),keys(requests))
    }
    for(const [s,q] of Object.entries(requests)){
      assert(positive(q)&&grants[s]>=0&&within(grants[s],q),'invalid request or grant')
      assert.equal(grants[s],q*scaling,'inconsistent grant')
      const b=row(s)
      b.requested+=q
      b.granted+=grants[s]
    }
    for(const d of c.debits){
      const b=row(d.reservoir)
      assert.equal(d.before,b.afterDebits)
      b.debited+=d.amount
      b.afterDebits=d.after
    }
  }
  for(const [s,b] of Object.entries(result)){
    assert(within(b.granted,b.available),'overallocated '+s)
    assert(b.afterDebits>=0&&within(b.debited,b.available+b.returned),'overdrawn '+s)
    if(view.beforeNextDiffusion)assert.equal(b.afterDebits,view.beforeNextDiffusion[s])
    b.unmet=b.requested-b.granted
  }
  return result
}

function identity(c){
  return {id:c.id,mineral:c.mineral,position:c.position,born:c.born,address:c.address}
}

function world(entry,spec,authority){
  const {control,observed,manifest}=entry
  const {observation:o,executed:instrumented,...witness}=observed
  const {executed,...expected}=control
  const {production,origin,terminal,returns}=expected
  assert.deepEqual(witness,expected,'observer changed production')
  assert.equal(expected.name,spec.name)
  assert.deepEqual(origin,{...authority,scenario:'porphyry',shapeSeed:4,steps:spec.step})
  for(const value of [terminal,executed,instrumented])digest(value)
  assert.notEqual(executed,instrumented)
  assert.equal(executed===origin.bundleHash,spec.veto===null,'wrong intervention mode')
  assert.deepEqual(o.address,spec.address)
  assert.deepEqual(production.map(c=>c.id),spec.ids)
  assert.deepEqual(o.engineEntries.map(c=>c.id),spec.ids,'engine calls')
  assert(o.engineEntries.every(e=>Number.isSafeInteger(e.rngState)))
  assert(o.beforeNextDiffusion&&Array.isArray(o.returns))
  const cohort=fixtures[spec.fixture].ids
  const all=[...o.prior,...o.births]
  assert.deepEqual(all.map(c=>c.id),cohort,'incomplete birth record')
  for(const b of o.births){
    assert.equal(b.born,spec.step)
    assert.equal(b.registered,b.id!==spec.veto,'veto did not take effect')
    assert(Number.isSafeInteger(b.rngState))
    digest(b.before)
  }
  for(const c of o.prior){
    assert(c.born<spec.step&&c.zoneCount>0)
    digest(c.zonesDigest)
  }
  for(const p of production){
    assert.deepEqual(identity(p),identity(byId(all,p.id)))
    assert.deepEqual(p.address,o.address)
    digest(p.zonesDigest)
    const n=byId(o.prior,p.id)?.zoneCount??0
    assert.equal(p.zoneCount,n+(p.zone?1:0))
    if(p.zone)assert.equal(p.zone.zoneIndex,n)
  }
  const cell=projectCell({origin,terminal,observation:o,manifest},production,returns)
  const data={...cell,returns:o.returns,beforeNextDiffusion:o.beforeNextDiffusion,
    prior:o.prior,births:o.births,engineEntries:o.engineEntries,
    production,receipt:hash(entry),executed,instrumented,veto:spec.veto}
  return {...data,balances:balances(data)}
}

// Require an actual pair with a common prefix through the proposed
// registration. Later random draws and requests are allowed to diverge.
function pair(base,alt){
  assert.deepEqual(alt.origin,base.origin)
  assert.equal(alt.preStep,base.preStep,'different step history')
  assert.deepEqual(alt.prior,base.prior,'different crystal history')
  const index=base.births.findIndex(b=>b.id===alt.veto)
  assert(index>=0,'no proposed birth')
  assert.deepEqual(alt.births.slice(0,index),base.births.slice(0,index))
  assert.deepEqual(alt.births[index],{...base.births[index],registered:false},'different birth proposal')
  assert.notEqual(alt.terminal,base.terminal)
  assert.deepEqual(alt.production.map(identity),base.production.filter(c=>c.id!==alt.veto).map(identity))
  assert.deepEqual(alt.transport,base.transport)
  assert.deepEqual(alt.preAllocation.localFluid,base.preAllocation.localFluid,'different starting pool')
  assert.deepEqual(alt.returns,base.returns,'different intervening return')
}

export function review(bundle,mvt,mvtReceipt){
  assert.equal(bundle.schema,schema)
  assert.equal(bundle.entries.length,runs.length)
  const experiment={burial:{...mvt,veto:null,receipt:mvtReceipt,balances:balances(mvt)}}
  for(const [i,spec] of runs.entries()){
    const view=world(bundle.entries[i],spec,mvt.origin)
    if(spec.veto!==null)pair(experiment[spec.fixture],view)
    experiment[spec.name]=view
  }
  return experiment
}
