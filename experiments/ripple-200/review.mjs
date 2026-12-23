import assert from 'node:assert/strict'
import {open} from '../vugg-competition/experiment.mjs'
import {dims,size,expand,extent} from './field.mjs'

export const worlds=['recorded','without','aligned']
export const draw=0x6D2B79F5   // Vugg shared random state increment
export const crystal=(frame,id)=>frame.crystals.find(c=>c.id===id)
const identity=({id,mineral,born,position,cell,anchor})=>({id,mineral,born,position,cell,anchor})
const ids=rows=>rows.map(o=>o.id)
const digest=s=>assert.match(s,/^[0-9a-f]{64}$/)

function checkRun(world,{control,observed},previous){
  const {executed,...expected}=control
  const {executed:script,dims:shape,fields,checkpoint,frames,cap,...actual}=observed
  assert.deepEqual(actual,expected,'observing changed production')
  assert.equal(control.world,world)
  assert.deepEqual(control.origin,{...previous.origin,steps:200})
  assert.equal(executed,control.policy)
  if(world!=='aligned')assert.equal(executed,previous.executed,'changed registration rule')
  else assert.notEqual(executed,previous.executed)
  assert.notEqual(script,executed)
  for(const hash of [script,executed,checkpoint,control.terminal])digest(hash)
  assert.deepEqual(dims,shape)
  assert.equal(fields.length,49)
  assert.equal(new Set(fields).size,fields.length)
  assert.equal(frames.length,86)
  assert.equal(frames[0].fingerprint,previous.preStep)
  if(world!=='aligned')assert.equal(frames[1].fingerprint,previous.terminal)
  assert.deepEqual(frames.at(-1).crystals,control.crystals)
  const roster=control.crystals
  assert.equal(new Set(ids(roster)).size,roster.length)
  for(const [i,f] of frames.entries()){
    assert.equal(f.step,115+i)
    digest(f.fluid)
    assert.deepEqual(f.crystals.map(identity),roster.filter(c=>c.born<=f.step).map(identity),
      'identity or birth history changed')
    assert.deepEqual(ids(f.entries),[...new Set(ids(f.entries))].sort((a,b)=>a-b))
    for(const e of f.entries){
      assert(crystal(f,e.id))
      assert(e.end>=e.start&&Number.isInteger((e.end-e.start)/draw))
    }
    for(const c of f.crystals){
      assert([c.um,c.length,c.width,...c.layers].every(Number.isFinite))
      if(i===0)continue
      const last=crystal(frames[i-1],c.id)
      assert.equal(c.zoneCount,(last?.zoneCount??0)+c.layers.length)
    }
    const local=f.crystals.filter(c=>c.cell===843&&c.mineral==='ferrimolybdite')
    assert.deepEqual(ids(f.site.claims),ids(local))
    assert(f.site.Mo>=0)
    for(const claim of f.site.claims){
      const c=crystal(f,claim.id)
      assert(claim.fraction>0&&claim.fraction<=1&&claim.requested>0)
      assert(c.layers.length===1&&c.layers[0]>0)
    }
  }
  const baseline=world==='recorded'
  assert.deepEqual(cap,{step:135,counted:baseline?[38,44,46,47,48,49]:[38,44,47,48,49],
    limit:6,blocked:baseline},'different nucleation gate')
  assert.equal(!!crystal(control,46),baseline)
  assert.equal(!!crystal(control,50),!baseline)
  for(const e of control.enclosures){
    const after=frames[e.step-115],prior=frames[e.step-116]
    assert.equal(e.event,'enclosed')
    assert.equal(e.route,'geometric-overlap')
    assert.equal(e.adjacency_authority,'wall-anchor-footprint')
    assert(e.footprint_reach_mm>=e.anchor_distance_mm)
    assert.equal(crystal(after,e.host_crystal_id).mineral,e.host_mineral)
    assert.equal(crystal(after,e.guest_crystal_id).mineral,e.guest_mineral)
    assert(crystal(prior,e.guest_crystal_id).active&&!crystal(after,e.guest_crystal_id).active)
  }
}

function checkStreams(base,without,aligned){
  for(let i=1;i<base.length;i++){
    const a=base[i],b=without[i],c=aligned[i]
    const reserved=a.entries.find(e=>e.id===46)
    assert.equal(reserved.end-reserved.start,draw)
    assert.equal(a.entries.find(e=>e.id===45).end,reserved.start)
    assert.equal((a.rng-b.rng)/draw,Math.min(i,19),'unexpected ordinary stream offset')
    assert.equal(c.rng,a.rng,'end-of-step RNG differs in sensitivity run')
    // Compare engine entry and exit, not just final RNG. Some steps
    // have an extra dissolution call. It must consume zero draws.
    const matched=new Map(a.entries.map(e=>[e.id,e]))
    for(const entry of c.entries){
      const id=entry.id===50?46:entry.id
      const original=matched.get(id)
      if(original)assert.deepEqual(entry,{...original,id:entry.id},'misaligned engine draw')
      else assert.equal(entry.start,entry.end,'added draw')
      matched.delete(id)
    }
    for(const e of matched.values()){
      if(e.id===46&&c.step<135)continue
      assert.equal(e.start,e.end,'lost draw')
    }
  }
}

export function verify(bundle){
  assert.equal(bundle.schema,'ripple-200/1')
  const experiment=open()
  const {cases,comparisons}=bundle
  for(const w of worlds){
    const old=experiment[w==='recorded'?'molybdenum':'molybdenum-without-46']
    checkRun(w,cases[w],old)
  }
  const [r,w,c]=worlds.map(name=>cases[name].observed)
  for(const alt of [w,c]){
    assert.deepEqual(alt.fields,r.fields)
    assert.deepEqual(alt.frames[0],r.frames[0],'different prefix')
    assert.deepEqual(alt.crystals.filter(x=>x.id!==50).map(identity),
      r.crystals.filter(x=>x.id!==46).map(identity),'unmatched survivors')
  }
  assert.equal(w.checkpoint,c.checkpoint)
  assert.equal(w.frames[1].fluid,c.frames[1].fluid)
  assert.deepEqual(w.frames[1].crystals,c.frames[1].crystals)
  checkStreams(r.frames,w.frames,c.frames)
  assert.equal(comparisons.length,87)
  for(const [i,comparison] of comparisons.entries()){
    assert.equal(comparison.key,i===0?'before':114+i)
    for(const alt of ['without','aligned']){
      const {any,changed,mo}=comparison[alt]
      const {bands,extent:profile}=mo
      assert.deepEqual(extent(expand(bands)),profile,'Mo band profile mismatch')
      assert.equal(profile[0].voxels,changed.Mo??0)
      assert(any>=0&&any<=size&&Number.isInteger(any))
      let sum=0
      for(const [field,n] of Object.entries(changed)){
        assert(r.fields.includes(field)&&n>0&&n<=any&&Number.isInteger(n))
        sum+=n
      }
      assert(sum>=any)
      if(i===1)assert.equal(any,0)
      if(i===0){
        assert.equal(any,1)
        assert.deepEqual(changed,{Fe:1,Mo:1})
        assert.equal(mo.base,experiment.molybdenum.beforeNextDiffusion.Mo)
        assert.equal(mo.other,experiment['molybdenum-without-46'].beforeNextDiffusion.Mo)
      }
    }
  }
}
