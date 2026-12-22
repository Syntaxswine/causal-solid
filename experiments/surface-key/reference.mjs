// Independent checks on the unpartitioned reference. This file does not
// use the planner's ray/polygon, clipping, support or broad-phase routines.
import assert from 'node:assert/strict'
import {sub,dot,cross,measure} from '../hilbert-volume/geometry.mjs'
import {faceId,seed} from './specimen.mjs'

export function intersect(v,origin,d){
  const e=sub(v[1],v[0]),f=sub(v[2],v[0]),r=cross(d,f),det=dot(e,r)
  if(Math.abs(det)<1e-14)return Infinity
  const w=sub(origin,v[0]),x=dot(w,r)/det
  if(x<0||x>1)return Infinity
  const q=cross(w,e),y=dot(d,q)/det
  if(y<0||x+y>1)return Infinity
  const t=dot(f,q)/det
  return t>0?t:Infinity
}

// Separating-axis test for a triangle against a cube.
// Allow contact on the boundary, including where a cap meets the new base.
export function penetrates(v,c,tol=1e-6){
  const vertices=[...c.base,...c.cap]
  const edges=ring=>ring.map((x,i)=>sub(ring[(i+1)%ring.length],x))
  const axes=[measure(v).n,...c.faces.map(f=>measure(f).n)]
  for(const e of edges(v))for(const a of [...edges(c.base),sub(c.cap[0],c.base[0])])axes.push(cross(e,a))
  for(const axis of axes){
    const l=Math.hypot(...axis)
    if(l<1e-14)continue
    const a=v.map(p=>dot(p,axis)),b=vertices.map(p=>dot(p,axis))
    if(Math.max(...a)<=Math.min(...b)+l*tol||Math.max(...b)<=Math.min(...a)+l*tol)return false
  }
  return true
}
function within(p,tri){
  const {n,v}=tri
  assert(Math.abs(dot(n,sub(p,v[0])))<2e-6,'unsupported base plane')
  for(let i=0;i<v.length;i++){
    const e=sub(v[(i+1)%v.length],v[i])
    assert(dot(cross(e,sub(p,v[i])),n)>=-2e-6*Math.hypot(...e),'base beyond face boundary')
  }
}
function checkSolid(data,solid,solids){
  const c=solid.crystal
  const older=solids.find(s=>s.id===solid.host)
  const tri=older?{v:older.crystal.cap,n:older.crystal.n}:data.faces[Number(solid.surface.slice(1))]
  if(!older)assert.equal(tri.owner,solid.host)
  for(const p of c.base)within(p,tri)
  assert(dot(sub(seed,c.p),c.n)>c.height,'wrong growth direction')
  const points=[...c.base,...c.cap]
  const lo=[0,1,2].map(k=>Math.min(...points.map(p=>p[k])))
  const hi=[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))
  function check(v){
    for(let i=0;i<3;i++){
      if(v.every(p=>p[i]<lo[i])||v.every(p=>p[i]>hi[i]))return
    }
    for(let i=2;i<v.length;i++)assert(!penetrates([v[0],v[i-1],v[i]],c),'solid penetrates mesh')
  }
  for(const f of data.faces)check(f.v)
  for(const s of solids)if(s.id!==solid.id)for(const v of s.crystal.faces)check(v)
}
export function certify(data,first,state){
  const wallRays=[[.991,.103,.223],[-.713,-.411,.213],[.361,.91,-.602]]
  const crossings=wallRays.map(d=>data.faces.filter(f=>f.owner===-1&&isFinite(intersect(f.v,seed,d))).length)
  assert(crossings.every(n=>n%2===1),'seed outside wall')
  for(const e of first.events){
    if(e.reason==='behind_wall'){
      assert(data.parts[data.faces[Number(e.id.slice(1))].part].buried)
      continue
    }
    const d=sub(e.geometry.site.point,seed)
    let nearest=Infinity,hit
    for(const f of data.faces){
      if(data.parts[f.part].buried)continue
      const t=intersect(f.v,seed,d)
      if(t<nearest){nearest=t;hit=f}
    }
    assert.equal(faceId(hit.face),e.geometry.blocker?.id??e.id)
    if(!e.geometry.blocker)assert(Math.abs(nearest-1)<1e-6)
  }
  for(const s of state.solids)checkSolid(data,s,state.solids)
  return {wallRayCrossings:crossings,checkedBodies:state.solids.length,trianglesPerBody:data.faces.length,
    checkedFootprintCorners:state.solids.reduce((n,s)=>n+s.crystal.base.length,0)}
}
