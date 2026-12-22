// Invented positive integer rates for one PbS packet race. No Vugg rate
// or physical affinity is inferred from these controls.
import assert from 'node:assert/strict'
import {decide} from '../coupled/plane.mjs'
import {area,byId,denial} from './sites.mjs'

const unmodeled=['wettingOrEpitaxy','desolvation','orderingOrReconstruction',
  'faceTopology','poisoningOrStrain','electrostatics']

// Compare with the authoritative components, including multiplicity and
// site of application. Checking just the aggregate misses canceling errors.
export function verifyContributions(expected,applied){
  const sorted=terms=>terms.slice().sort((a,b)=>byId(a,b)||byId({id:a.site},{id:b.site}))
  const seen=new Set()
  for(const t of expected){
    const key=JSON.stringify([t.site,t.id])
    assert(t.id&&t.sourceOwner&&t.site&&Number.isFinite(t.value)&&t.count===1&&!seen.has(key),
      'invalid contribution')
    seen.add(key)
  }
  assert.deepEqual(sorted(applied),sorted(expected),'contribution mismatch')
}

export function encounter(site,broth,controls={},edits=[]){
  const {id,physicalOpportunity:op,chemistryCell}=site
  const {barrier,affinity,transport}={barrier:0,affinity:1,transport:1,...controls}
  assert(Object.keys(controls).every(k=>['barrier','affinity','transport'].includes(k)),
    'unknown control')
  assert([barrier,affinity,transport].every(v=>Number.isSafeInteger(v)&&v>=0)&&barrier<5,
    'invalid fixture term')
  const available=broth.packets.length
  const gate=decide({area:1,volume:1,solid:Number(site.occupancy==='covered'),broth:available},broth)
  const access=edits.includes('flow:'+op)?1:transport
  const drive=affinity*broth.drive*available
  assert(Number.isSafeInteger(drive),'drive overflow')
  const term=(id,value,sourceOwner)=>({id,value,sourceOwner,site:op,count:1,evidence:'fixture-only'})
  const barrierLedger={
    contributions:[term('base',5,'rule'),term('interfacial',0-barrier,op),
      term('driveProxy',drive,chemistryCell),term('transport',access,op)],
    unresolved:unmodeled.map(id=>({id,value:null,evidence:'unresolved'}))
  }
  const blockers=site.blockers.slice()
  function block(id,kind,source,field,value){
    blockers.push(denial(id,kind,source,field,{status:'fixture-only',value}))
  }
  if(!gate.predicate_aligned)block('predicate:'+op,'other',id,'predicate_aligned',gate.surface)
  if(!gate.inventory_sufficient)block('stock_exhausted','chemistry',chemistryCell,'inventory_sufficient',available)
  if(!affinity||!broth.drive)block('drive_blocked','chemistry',chemistryCell,'drive_permitted',0)
  if(!access)block('flow:'+op,'transport',op,'transportFactor',0)
  const admitted=!blockers.length
  assert.equal(site.representation.totalMeasure,area)
  const density=admitted?(5-barrier)*drive*access:0
  const propensity=density*site.exposedArea/area
  assert(Number.isSafeInteger(density*site.exposedArea)&&Number.isSafeInteger(propensity))
  return {id,physicalOpportunity:op,mineral:'galena',chemistryCell,
    reaction:{species:'PbS',debit:{Pb:1,S:1,charge:0}},
    affinity:{omega:null,precipitationAffinity:null,proxy:drive,factor:affinity,evidence:'fixture-only'},
    barrierLedger,access:{exposedArea:site.exposedArea,transportFactor:access,
      geometryPermitted:!site.blockers.length,blockers:blockers.sort(byId),
      firstObservedBlocker:site.firstObservedBlocker},
    predicate_aligned:gate.predicate_aligned,inventory_sufficient:gate.inventory_sufficient,
    drive_permitted:gate.drive_permitted==='not_evaluated'?'not_evaluated':gate.drive_permitted&&affinity>0,
    admitted,propensity}
}

// Canonical half-open intervals. Cross-products are exact even for draws
// near the limit of JavaScript's safe integer range.
export function allocate(encounters,draw,packet){
  assert(Array.isArray(draw)&&draw.length===2&&draw.every(Number.isSafeInteger))
  const [n,d]=draw
  assert(n>=0&&n<d,'draw outside [0,1)')
  const bids=encounters.slice().sort((a,b)=>byId({id:a.physicalOpportunity},{id:b.physicalOpportunity}))
  assert(bids.every(e=>Number.isSafeInteger(e.propensity)&&e.propensity>=0&&
    e.admitted===(e.propensity>0)),'invalid bid')
  assert.equal(new Set(bids.map(e=>e.physicalOpportunity)).size,bids.length,'duplicate opportunity')
  assert.equal(new Set(bids.map(e=>e.id)).size,bids.length,'duplicate site')
  const total=bids.reduce((s,e)=>s+e.propensity,0)
  assert(Number.isSafeInteger(total))
  let prefix=0,winner=null
  const outcomes=bids.map(e=>{
    const start=prefix
    prefix+=e.propensity
    const hit=BigInt(start)*BigInt(d)<=BigInt(n)*BigInt(total)&&
      BigInt(n)*BigInt(total)<BigInt(prefix)*BigInt(d)
    if(hit){assert(packet&&!winner);winner=e.id}
    return {site:e.id,admitted:e.admitted,interval:[start,prefix],packet:hit?packet:null,
      result:!e.admitted?'rejected':hit?'allocated':'lost_draw'}
  })
  assert.equal(Boolean(winner),total>0)
  return {draw:draw.slice(),total,winner,outcomes}
}
