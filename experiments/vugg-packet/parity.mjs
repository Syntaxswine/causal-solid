// Read the decisions already made in Vugg. No gate, sigma, kinetic
// function, allocation or mineral formula is implemented in this module.
import assert from 'node:assert/strict'
import {checkManifest} from './manifest.mjs'

export const schema='vugg-mvt-cell/1'
const digest=s=>assert.match(s,/^[0-9a-f]{64}$/)
const keys=x=>Object.keys(x).sort()

function checkBudget(a,fluid){
  const zone=a.produced
  digest(a.preBudget.fingerprint)
  assert.equal(zone.verdict,'zone_appended')
  assert(zone.acceptedUm>0&&Number.isFinite(zone.acceptedUm))
  const reservoirs=keys(zone.inventoryPerUm)
  assert.deepEqual(a.capacity.map(c=>c.reservoir).sort(),reservoirs)
  assert.deepEqual(a.debits.map(d=>d.reservoir).sort(),reservoirs)
  for(const d of a.debits){
    const s=d.reservoir
    const c=a.capacity.find(x=>x.reservoir===s)
    assert(Number.isFinite(c.supportedUm)&&zone.acceptedUm<=c.supportedUm,'finite capacity')
    assert.equal(c.available,a.preBudget.fluid[s],'wrong pre-debit pool')
    assert.equal(d.before,c.available)
    assert.equal(d.before,fluid[s],'debit sequence')
    assert(d.after>=0&&d.amount>=0)
    assert.equal(d.amount,d.before-d.after,'changed debit')
    // Audit the observed subtraction against the untouched zone booking.
    // This division checks units only. Never multiply an allocation by a
    // guessed formula to replace the observed consumption.
    assert.equal(d.amount/zone.acceptedUm,zone.inventoryPerUm[s],'booking mismatch')
    fluid[s]=d.after
  }
}

export function parity(packet,control){
  assert.equal(packet.schema,schema)
  assert.deepEqual(packet.origin,control.origin,'different Vugg run')
  assert.equal(packet.terminal,control.terminal,'terminal fingerprint mismatch')
  return projectCell(packet,control.production.map(zone=>({id:zone.id,mineral:zone.mineral,zone})))
}

// Shared checks for the original all-positive packet and the competition
// experiment. A Vugg null sentinel is meaningful only when the positive
// request, zero allocation and independent production skip all agree.
export function projectCell(packet,production,returns=[]){
  const o=packet.observation
  digest(o.preStep)
  digest(o.preAllocation.fingerprint)
  assert.equal(o.cell,'cell:'+o.address.vertexIndex)
  assert.equal(o.transport.step+1,packet.origin.steps)
  assert.equal(o.preAllocation.sameVoxelAsDiffusion,true)
  checkManifest(o,packet.manifest)
  const ids=production.map(z=>z.id)
  assert.equal(new Set(ids).size,ids.length)
  assert.deepEqual(o.dry.map(c=>c.id),ids)
  assert.deepEqual(o.runs.map(c=>c.crystal_id),ids)
  assert.deepEqual(o.allocations.map(c=>c.crystal_id),ids)
  assert.deepEqual(o.applications.map(c=>c.id),production.filter(p=>p.zone).map(p=>p.id))
  assert.deepEqual((o.skips??[]).map(c=>c.id),production.filter(p=>!p.zone).map(p=>p.id))
  assert.deepEqual(o.preAllocation.activeMinerals,o.dry.map(c=>c.mineral))
  assert.deepEqual(o.scores.map(s=>s.mineral),[...new Set(o.preAllocation.activeMinerals)])
  const fluid={...o.preAllocation.localFluid}
  // These witnesses only allow dissolution before the first growth
  // debit. Its return cannot retroactively enlarge the allocation pool.
  assert.deepEqual((o.returns??[]).map(({before,after,...r})=>r),returns,'unmatched dissolution')
  for(const r of o.returns??[]){
    assert(r.thicknessUm<0)
    assert.deepEqual(r.before,fluid,'pre-return fluid')
    for(const [s,amount] of Object.entries(r.inventory)){
      assert(Number.isFinite(amount)&&amount>0)
      assert.equal(r.before[s],fluid[s],'pre-return balance')
      assert.equal(r.after[s],r.before[s]+amount,'return mismatch')
      fluid[s]=r.after[s]
    }
    assert.deepEqual(r.after,fluid,'post-return fluid')
  }
  const candidates=production.map(({id,mineral,zone,skipReason,zoneCount},i)=>{
    const run=o.runs[i],dry=o.dry[i],allocation=o.allocations[i]
    for(const row of [dry,run])assert.equal(row.mineral,mineral)
    const score=o.scores.find(s=>s.mineral===mineral)
    assert.equal(dry.sigma,run.sigma)
    assert.equal(run.initiative,score.finalInitiative)
    const {why,...granted}=allocation
    assert.deepEqual(run.debit_per_species,granted.requested_per_species)
    const common={
      crystalId:id,mineral,chemistryCell:o.cell,step:packet.origin.steps,
      scoreRef:o.cell+'/'+mineral,
      drive:{evidence:'Vugg sigma proxy',sigma:dry.sigma,omega:null,affinity:null,
        temperatureC:dry.localTemperature,engineThicknessUm:dry.engineThicknessUm},
      requestedUm:run.desired_thickness_um,allocation
    }
    if(zone===null){
      const skip=o.skips.find(s=>s.id===id)
      assert.deepEqual(skip,{id,mineral,step:common.step,storedZone:null,priorZones:0})
      assert.equal(zoneCount,0)
      assert(run.desired_thickness_um>0&&granted.scaling===0&&granted.limiting_species)
      assert.deepEqual(keys(granted.requested_per_species),keys(granted.allocated_per_species))
      assert(Object.values(granted.allocated_per_species).every(v=>v===0))
      assert.equal(why,skipReason,'production skip mismatch')
      return {...common,verdict:'zero_grant',acceptedUm:0,debits:[],zoneIndex:null,skipReason}
    }
    const a=o.applications.find(c=>c.id===id)
    const {produced}=a
    assert.deepEqual(produced,zone,'production verdict or booking changed')
    assert.equal(a.mineral,mineral)
    assert.equal(produced.mineral,mineral)
    assert.equal(id,produced.id)
    assert.equal(produced.step,common.step)
    const {schema:allocationVersion,...committed}=produced.allocation
    assert.equal(allocationVersion,'graduated-competition-residual-v1')
    assert.deepEqual(granted,committed,'allocation receipt mismatch')
    if(o.beforeNextDiffusion)assert.deepEqual(a.preBudget.fluid,fluid,'pre-budget fluid')
    checkBudget(a,fluid)
    return {
      ...common,
      geometry:{scope:'crystal',buried:a.buried,burialMultiplier:a.burialMultiplier,
        rawUmBefore:a.beforeBurialUm,rawUmAfter:a.afterBurialUm,fill:a.fill},
      preBudget:a.preBudget,capacity:a.capacity,debits:a.debits,
      verdict:produced.verdict,acceptedUm:produced.acceptedUm,zoneIndex:produced.zoneIndex,
      inventoryPerUm:produced.inventoryPerUm,budgetCap:produced.budgetCap
    }
  })
  if(o.beforeNextDiffusion)assert.deepEqual(fluid,o.beforeNextDiffusion,'closing fluid balance')
  return {origin:packet.origin,preStep:o.preStep,preAllocation:o.preAllocation,terminal:packet.terminal,
    chemistryCell:o.cell,address:o.address,timeScale:o.timeScale,transport:o.transport,
    scores:Object.fromEntries(o.scores.map(s=>[o.cell+'/'+s.mineral,s])),
    manifest:packet.manifest,candidates,surfaceEvidence:'unavailable',parity:'matched'}
}
