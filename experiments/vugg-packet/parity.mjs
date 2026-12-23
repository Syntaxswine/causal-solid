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
  const o=packet.observation
  digest(o.preStep)
  digest(o.preAllocation.fingerprint)
  assert.equal(o.cell,'cell:'+o.address.vertexIndex)
  assert.equal(o.transport.step+1,packet.origin.steps)
  assert.equal(o.preAllocation.sameVoxelAsDiffusion,true)
  checkManifest(o,packet.manifest)
  const ids=control.production.map(z=>z.id)
  assert.equal(new Set(ids).size,ids.length)
  assert.deepEqual(o.dry.map(c=>c.id),ids)
  assert.deepEqual(o.runs.map(c=>c.crystal_id),ids)
  assert.deepEqual(o.allocations.map(c=>c.crystal_id),ids)
  assert.deepEqual(o.applications.map(c=>c.id),ids)
  assert.deepEqual(o.preAllocation.activeMinerals,o.dry.map(c=>c.mineral))
  assert.deepEqual(o.scores.map(s=>s.mineral),[...new Set(o.preAllocation.activeMinerals)])
  const fluid={...o.preAllocation.localFluid}
  const candidates=o.applications.map((a,i)=>{
    const {id,mineral,produced}=a
    const run=o.runs[i],dry=o.dry[i],allocation=o.allocations[i]
    assert.deepEqual(produced,control.production[i],'production verdict or booking changed')
    assert.equal(id,produced.id)
    assert.equal(produced.step,packet.origin.steps)
    for(const row of [dry,run,produced])assert.equal(row.mineral,mineral)
    const score=o.scores.find(s=>s.mineral===mineral)
    assert.equal(dry.sigma,run.sigma)
    assert.equal(run.initiative,score.finalInitiative)
    const {why,...granted}=allocation
    const {schema:allocationVersion,...committed}=produced.allocation
    assert.equal(allocationVersion,'graduated-competition-residual-v1')
    assert.deepEqual(granted,committed,'allocation receipt mismatch')
    assert.deepEqual(run.debit_per_species,granted.requested_per_species)
    checkBudget(a,fluid)
    return {
      crystalId:id,mineral,chemistryCell:o.cell,step:produced.step,
      scoreRef:o.cell+'/'+mineral,
      drive:{evidence:'Vugg sigma proxy',sigma:dry.sigma,omega:null,affinity:null,
        temperatureC:dry.localTemperature,engineThicknessUm:dry.engineThicknessUm},
      requestedUm:run.desired_thickness_um,allocation,
      geometry:{scope:'crystal',buried:a.buried,burialMultiplier:a.burialMultiplier,
        rawUmBefore:a.beforeBurialUm,rawUmAfter:a.afterBurialUm,fill:a.fill},
      preBudget:a.preBudget,capacity:a.capacity,debits:a.debits,
      verdict:produced.verdict,acceptedUm:produced.acceptedUm,zoneIndex:produced.zoneIndex,
      inventoryPerUm:produced.inventoryPerUm,budgetCap:produced.budgetCap
    }
  })
  return {origin:packet.origin,preStep:o.preStep,preAllocation:o.preAllocation,terminal:packet.terminal,
    chemistryCell:o.cell,address:o.address,timeScale:o.timeScale,transport:o.transport,
    scores:Object.fromEntries(o.scores.map(s=>[o.cell+'/'+s.mineral,s])),
    manifest:packet.manifest,candidates,surfaceEvidence:'unavailable',parity:'matched'}
}
