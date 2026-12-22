// Millimetres. No mineral, wall or host-specific branches in this file.
import {cross,dot,measure,sub} from '../hilbert-volume/geometry.mjs'

export const add=(a,b)=>a.map((x,k)=>x+b[k])
// JSON maps negative zero to zero. Canonicalize it when a normal flips.
export const mul=(p,k)=>p.map(x=>x*k===0?0:x*k)
export const length=p=>Math.hypot(...p)
export const unit=p=>mul(p,1/length(p))
export const eps=2e-6
const edge=.48
export const shape=Object.freeze({habit:'cube',edge,radius:edge/Math.SQRT2,height:edge})

export function incenter(v){
  const weights=v.map((_,i)=>length(sub(v[(i+1)%3],v[(i+2)%3])))
  const total=weights.reduce((a,b)=>a+b)
  return [0,1,2].map(k=>weights.reduce((t,w,j)=>t+w*v[j][k],0)/total)
}

// Intersection with a convex polygon, including a ray through a cut seam.
// A nearly parallel segment gives no certificate of access to a target.
export function ray(face,origin,direction){
  const {v,n}=face,d=dot(n,direction)
  if(Math.abs(d)<1e-10)return Infinity
  const t=dot(sub(v[0],origin),n)/d
  if(t<=0)return Infinity
  const hit=add(origin,mul(direction,t))
  for(let i=0;i<v.length;i++){
    const a=v[i],b=v[(i+1)%v.length],e=sub(b,a)
    if(dot(n,cross(e,sub(hit,a))) < -eps*length(e))return Infinity
  }
  return t
}

export function cube(p,n,{edge}=shape){
  const height=edge,half=edge/2
  const u=unit(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n))
  const v=cross(n,u)
  const base=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(p,add(mul(u,a*half),mul(v,b*half))))
  const delta=mul(n,height),top=add(p,delta),cap=base.map(q=>add(q,delta))
  const sides=[u,v,mul(u,-1),mul(v,-1)].map(n=>({n,d:half}))
  const planes=[...sides,{n:mul(n,-1),d:0},{n,d:height}]
  const faces=[base.slice().reverse(),cap,...base.map((a,i)=>{
    const j=(i+1)%4
    return [a,base[j],cap[j],cap[i]]
  })]
  return {p,n,base,cap,top,sides,planes,faces,area:measure(base).area,height}
}

// Sutherland-Hodgman in 3D, with plane offsets relative to the attachment.
function clip(polygon,origin,planes,margin=0){
  let v=polygon
  for(const {n,d} of planes){
    const out=[]
    for(let i=0;i<v.length;i++){
      const a=v[i],b=v[(i+1)%v.length]
      const x=dot(n,sub(a,origin))-d+margin,y=dot(n,sub(b,origin))-d+margin
      if(x<=0)out.push(a)
      if(x*y<0)out.push(add(a,mul(sub(b,a),x/(x-y))))
    }
    v=out
    if(!v.length)break
  }
  return v
}
export function overlaps(crystal,v){
  return clip(v,crystal.p,crystal.planes,eps).length>0
}

// Only fragments of the same intrinsic face may jointly support the base.
// Count positive-area pieces. A seam or a grazing point cannot be a base.
export function support(crystal,patches){
  let area=0,gap=0
  const ids=[]
  for(const f of patches){
    const v=clip(f.v,crystal.p,crystal.sides)
    if(v.length<3||measure(v).area<1e-12)continue
    const projected=v.map(x=>{
      const h=dot(sub(x,crystal.p),crystal.n)
      gap=Math.max(gap,Math.abs(h))
      return sub(x,mul(crystal.n,h))
    })
    area+=measure(projected).area
    ids.push(f.cell||'source')
  }
  const fraction=area/crystal.area
  return {fraction,gap,fragments:ids.sort(),supported:Math.abs(fraction-1)<1e-5&&gap<1e-5}
}

function order(a,b){
  if(a.id===b.id)return (a.cell||'').localeCompare(b.cell||'')
  return a.id<b.id?-1:1
}

// Contact alone asserts neither visibility nor eligibility. The initiative
// experiment needs the same contact even when several checks fail together.
export function locate(patches,{id,aim},seed){
  const direction=unit(sub(aim,seed))
  const contactSurface=patches.filter(f=>f.id===id).sort(order)
  if(!contactSurface.length)throw Error('missing target '+id)
  const hits=contactSurface.map(f=>({f,t:ray(f,seed,direction)})).filter(x=>Number.isFinite(x.t))
  hits.sort((a,b)=>a.t-b.t||order(a.f,b.f))
  if(!hits.length||Math.abs(hits[0].t-length(sub(aim,seed)))>1e-5)throw Error('unresolved target '+id)
  const {f,t}=hits[0]
  const p=add(seed,mul(direction,t))
  const n=dot(direction,f.n)<0?f.n:mul(f.n,-1)
  const site={id,owner:f.owner,kind:f.kind,point:p,normal:n}
  return {site,f,t,direction,contactSurface}
}

export function inspect(patches,target,seed,dimensions=shape){
  const {site,f,t,direction,contactSurface}=locate(patches,target,seed)
  const {id,point:p,normal:n}=site
  if(f.buried)return {site,exposed:false,reason:'behind_wall'}
  let obstacle=null,distance=t-eps
  for(const g of patches){
    if(g.buried||g.id===id)continue
    const d=ray(g,seed,direction)
    if(d<distance||obstacle&&d===distance&&order(g,obstacle)<0){
      obstacle=g;distance=d
    }
  }
  if(obstacle)return {site,exposed:false,reason:'path_blocked',blocker:{
    id:obstacle.id,owner:obstacle.owner,kind:obstacle.kind,point:add(seed,mul(direction,distance))}}
  const crystal=cube(p,n,dimensions)
  const footprint=support(crystal,contactSurface)
  if(!footprint.supported)return {site,exposed:true,reason:'insufficient_support',footprint}
  // Reject intersections even with another face of this same host.
  const collisions=patches.filter(g=>!g.buried&&g.id!==id&&overlaps(crystal,g.v)).sort(order)
  if(collisions.length)return {site,exposed:true,reason:'occupied_volume',footprint,
    blocker:{id:collisions[0].id,owner:collisions[0].owner,kind:collisions[0].kind}}
  return {site,exposed:true,reason:'ready',footprint,crystal}
}

// The deposited solid re-enters the ordinary face set, including its cap.
export function surfaces(solid){
  return solid.crystal.faces.map((v,i)=>({
    id:solid.id+'/'+i,owner:solid.id,kind:'body',v,n:measure(v).n,buried:false
  }))
}
