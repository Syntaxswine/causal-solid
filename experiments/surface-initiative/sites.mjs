// One declared footprint per opportunity. Source faces are locators, and
// Hilbert cells are observations. Neither supplies a vote in the race.
import assert from 'node:assert/strict'
import {immutable} from '../four-node/plane.mjs'
import {sub} from '../hilbert-volume/geometry.mjs'
import {cube,eps,length,locate,overlaps,ray,shape,support,surfaces} from '../surface-key/geometry.mjs'
import {cutNewFaces,tube} from '../surface-key/specimen.mjs'

export const opportunities=immutable({
  F022050:'A-wall', F022567:'B-coated-wall', F070483:'C-galena',
  F073355:'D-self-shadow', F074054:'E-buried', F048289:'F-calcite'
})
export const area=(shape.edge*1000)**2 // square micrometres
export const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
export const coating=owner=>'coating:'+owner

// Reconcile *supported* fragments to the exact footprint. Round successive
// cumulative shares in canonical order. Only totalMeasure enters allocation.
function representation(refinement,crystal,patches){
  const check=support(crystal,patches)
  const pieces=patches.map(f=>({id:f.cell??'source',fraction:support(crystal,[f]).fraction}))
    .filter(x=>x.fraction>0).sort(byId)
  assert.equal(new Set(pieces.map(f=>f.id)).size,pieces.length,'duplicate fragment')
  let sum=0,used=0
  const fragments=pieces.map(({id,fraction},i)=>{
    sum+=fraction
    const end=i===pieces.length-1?area:Math.round(area*sum/check.fraction)
    const measure=check.supported?end-used:null
    used=end
    return {id,measure}
  })
  return {refinement,unit:'um2',totalMeasure:area,fragments,
    coverage:check.fraction,gapMm:check.gap,supported:check.supported}
}

export function denial(id,kind,source,affectedTerm,evidence){
  return {id,kind,source,affectedTerm,effect:'denies-admission',evidence,
    removalAloneSufficient:null}
}

// An owner may intersect both the ray and the proposed cube, and may have
// several faces at either contact. Keep all the witnesses for that one cause.
function obstructions(patches,{site,f,t,direction},seed,crystal,rep){
  const owners=new Map(),blockers=[]
  let first=null
  for(const g of patches){
    if(g.id===site.id||g.buried)continue
    const d=ray(g,seed,direction)
    const path=d<t-eps,collision=overlaps(crystal,g.v)
    if(!path&&!collision)continue
    const film=g.kind==='surface'
    const id=film?coating(g.owner):'solid:'+g.owner
    if(!owners.has(id))owners.set(id,{id,owner:g.owner,film,paths:new Set(),collisions:new Set()})
    const group=owners.get(id)
    if(collision)group.collisions.add(g.id)
    if(path){
      group.paths.add(g.id)
      if(!first||d<first.d||d===first.d&&g.id<first.face)first={d,face:g.id,id}
    }
  }
  for(const {id,owner,film,paths,collisions} of owners.values()){
    const kind=film?'coating':paths.size?'cover':'collision'
    const evidence={status:typeof owner==='string'?'fixture-only':'simulator-proxy',
      path:[...paths].sort(),volume:[...collisions].sort()}
    blockers.push(denial(id,kind,owner,'geometryPermitted',evidence))
  }
  if(f.buried)blockers.push(denial('buried:'+site.id,'cover',site.id,'geometryPermitted',
    {status:'simulator-proxy',reason:'behind_wall'}))
  if(!rep.supported)blockers.push(denial('support:'+site.id,'other',site.id,'geometryPermitted',
    {status:'fixture-only',reason:'insufficient_support'}))
  return {blockers:blockers.sort(byId),firstObservedBlocker:first?.face??null}
}

function describe(world,faces,target,solids){
  const hit=locate(faces,target,world.seed)
  const {site:{point,normal,id,owner},contactSurface}=hit
  const crystal=cube(point,normal)
  const rep=representation(world.layout,crystal,contactSurface)
  const {blockers,firstObservedBlocker}=obstructions(faces,hit,world.seed,crystal,rep)
  const occupancy=hit.f.buried?'behind-wall':solids.some(s=>s.surface===id)?'covered':
    blockers.length?'blocked':'open'
  const supportChain=[{host:owner,surface:id}]
  let parent=solids.find(s=>s.id===owner)
  while(parent){
    supportChain.push({host:parent.host,surface:parent.surface})
    parent=solids.find(s=>s.id===parent.host)
  }
  const site={
    id,physicalOpportunity:target.opportunity,owner:owner===-1?'wall':owner,region:target.region,
    supportChain,earlierHostHistory:'unavailable',
    faceFrame:{point,normal,tangentU:crystal.sides[0].n,tangentV:crystal.sides[1].n},
    exposedPatch:crystal.base,exposedArea:occupancy==='open'?rep.totalMeasure:0,
    representation:rep,chemistryCell:'fixture-pool',occupancy,blockers,firstObservedBlocker,
    provenance:{specimen:world.hash,geometry:target.region===id?'simulator-proxy':'fixture-only'}
  }
  return {site,crystal}
}

export function survey(world,solids,removed=[],reverse=false){
  const targets=world.targets.map(t=>({...t,region:t.id,opportunity:opportunities[t.id]}))
  for(const s of solids)targets.push({id:s.id+'/1',aim:s.crystal.top,region:s.region,
    opportunity:s.opportunity+'/cap'})
  assert(targets.every(t=>t.opportunity),'unregistered opportunity')
  const added=cutNewFaces(world,solids.flatMap(surfaces))
  if(reverse)targets.reverse()
  return targets.map(t=>{
    const origin=world.targets.find(f=>f.id===t.region).aim
    assert(length(sub(t.aim,origin))+Math.hypot(shape.height,shape.radius)<tube,'outside checked region')
    const faces=world.buckets[t.region].filter(f=>f.kind!=='surface'||!removed.includes(coating(f.owner)))
    faces.push(...added)
    return describe(world,reverse?faces.reverse():faces,t,solids)
  }).sort((a,b)=>byId(a.site,b.site))
}
