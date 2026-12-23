import assert from 'node:assert/strict'
import test from 'node:test'
import {gzipSync} from 'node:zlib'
import {open,query,summary} from './experiment.mjs'
import {crystal,verify} from './review.mjs'
import {band,compress,distance,expand,extent,size} from './field.mjs'
import {open as competition} from '../vugg-competition/experiment.mjs'

const data=open()
const {recorded:{observed:a},without:{observed:b},aligned:{observed:c}}=data.cases
const pair=summary(data,'without'),matched=summary(data,'aligned')
const q=(id,step=200,world='without')=>query(data,world,step,id)

test('both histories reproduce their published prefix and survive independent production controls',()=>{
  const earlier=competition()
  for(const [frame,old] of [[a,earlier.molybdenum],[b,earlier['molybdenum-without-46']]]){
    assert.equal(frame.policy,old.executed)
    assert.equal(frame.frames[0].fingerprint,old.preStep)
    assert.equal(frame.frames[1].fingerprint,old.terminal)
  }
  for(const {control,observed} of Object.values(data.cases)){
    assert.equal(control.terminal,observed.terminal)
    assert.deepEqual(control.enclosures,observed.enclosures)
    assert.equal(control.crystals.length,49)
    assert.deepEqual(control.crystals,observed.frames.at(-1).crystals)
  }
  assert.equal(a.policy,a.origin.bundleHash)
  assert.notEqual(b.policy,a.policy)
  assert.equal(new Set([a.terminal,b.terminal,c.terminal]).size,3)
})

test('signed bands use strict thresholds and preserve direction and all depths',()=>{
  for(const [v,k] of [[0,0],[1e-12,1],[1e-6,1],[.001,2],[.1,3],[1,4],[2,5]]){
    assert.equal(band(v),k)
    assert.equal(band(-v),k?-k:0)
  }
  const values=Int8Array.from({length:size},(_,i)=>(i*13%11)-5)
  assert.deepEqual(expand(compress(values)),values)
  assert.throws(()=>expand([0]),/incomplete/)
  assert.throws(()=>expand([size*11]),/invalid/)
  assert.throws(()=>band(NaN))
})

test('reach counts cyclic columns, bounded rings and radial edges',()=>{
  assert.equal(distance(843*4),0)
  assert.equal(distance(843*4+3),3)
  assert.equal(distance((7*120+119)*4),4)
  assert.equal(distance((15*120+63)*4+3),71)
  const one=new Int8Array(size)
  one[843]=5
  assert.deepEqual(extent(one)[4],{voxels:1,hops:0,depths:[1,0,0,0]})
})

test('only the source differs before diffusion, then exactly its five neighbors join',()=>{
  assert.equal(data.comparisons[1].without.any,0)
  for(const alt of ['without','aligned']){
    const [pre,,post]=data.comparisons.map(step=>step[alt])
    assert.deepEqual(pre.changed,{Fe:1,Mo:1})
    assert.equal(pre.mo.peak.delta,6.283627475451312)
    const locations=Array.from(expand(post.mo.bands)).flatMap((v,i)=>v?[i]:[])
    assert.deepEqual(locations,[723,842,843,844,963,843+1920])
    assert.deepEqual(post.changed,{Fe:6,Mo:6})
    assert.equal(post.mo.extent[0].hops,1)
  }
})

test('the vacancy allows a different crystal on the same substrate, with different burial',()=>{
  assert.equal(q(46,115).status,'not_yet_born')
  assert.equal(q(46).status,'birth_withheld')
  assert.equal(q(46).alternate,null)
  assert.equal(q(46).deltaUm,undefined)
  assert.equal(q(50,134).status,'not_yet_born')
  assert.equal(q(50).status,'new_birth')
  assert.equal(q(50).recorded,null)
  assert.equal(q(50).cell,q(46).cell)
  assert.equal(crystal(a,46).position,'on molybdenite #22')
  assert.equal(crystal(b,50).position,crystal(a,46).position)
  assert.equal(a.frames.find(f=>crystal(f,46)?.buried).step,121)
  assert(a.cap.blocked&&!b.cap.blocked&&!c.cap.blocked)
  for(const alt of [b,c]){
    assert.equal(alt.cap.counted.length,a.cap.limit-1)
    assert(alt.frames.slice(20).every(f=>crystal(f,50)?.buried===false))
  }
})

test('the first-step advantage reverses in both comparisons',()=>{
  assert.equal(q(44,116).deltaUm,0)
  assert(Math.abs(q(38,116).deltaUm-7.394809651977766)<1e-10)
  assert.deepEqual(pair.survivors.map(c=>c.peakStep),[133,134])
  for(const p of [pair,matched]){
    assert.deepEqual(p.survivors.map(c=>c.firstBehind),[147,146])
    for(const {id,firstBehind} of p.survivors){
      assert(q(id,firstBehind-1,p.world).deltaUm>0)
      for(let t=firstBehind;t<=200;t++)assert(q(id,t,p.world).deltaUm<0)
    }
  }
  assert.equal(q(38).deltaUm,-3242.1843641596315)
  assert.equal(q(44).deltaUm,-3293.380374977525)
})

test('the ordinary and draw-aligned results disagree far outside cell 843',()=>{
  assert.equal(pair.timeline[2].different,15)
  assert.equal(pair.timeline[2].any,76)
  assert.equal(matched.timeline[2].any,19)
  assert.equal(pair.timeline.find(t=>t.any===7680).step,181)
  assert.deepEqual([pair,matched].map(p=>{
    const t=p.timeline.at(-1)
    return [t.shared,t.different,t.overOneUm,t.cells,t.any]
  }),[[48,21,21,18,7680],[48,8,3,6,2972]])
  assert.deepEqual(matched.final.filter(p=>Math.abs(p.deltaUm)>1).map(p=>p.id),[10,38,44])
  assert.deepEqual(pair.timeline.at(-1).mo.extent.map(x=>[x.voxels,x.hops]),
    [[7586,70],[4426,64],[1587,57],[154,52],[11,49]])
  assert.deepEqual(matched.timeline.at(-1).mo.extent.map(x=>[x.voxels,x.hops]),
    [[2957,33],[1487,20],[526,11],[115,6],[6,1]])
})

test('same final size, different enclosing host survives as an independently queryable relationship',()=>{
  assert.equal(q(10).deltaUm,0)
  assert.equal(q(10).recorded.lengthMm,q(10).alternate.lengthMm)
  assert.deepEqual(q(10).recorded.enclosure,{host:38,step:169})
  assert.deepEqual(q(10).alternate.enclosure,{host:47,step:169})
  assert.equal(q(10,168).recorded.enclosure,null)
  assert.equal(q(10,200,'aligned').deltaUm,-20)
  for(const p of [pair,matched]){
    assert.deepEqual(p.final.filter(x=>x.hostChanged).map(x=>x.id),[8,10,11])
  }
  assert.equal(q(10,114).status,'unavailable')
  assert.equal(q(10,201).status,'unavailable')
  assert.equal(q(99).status,'unavailable')
  assert.throws(()=>query(structuredClone(data),'without',200,38),/verified/)
  assert.throws(()=>a.crystals.pop(),TypeError)
})

test('reject substituted histories, wrong engine slots, false cap decisions and damaged field reports',()=>{
  const bad=structuredClone(data)
  bad.cases.recorded.observed.terminal='a'.repeat(64)
  assert.throws(()=>open(gzipSync(JSON.stringify(bad))),/evidence/)
  for(const mutate of [
    d=>d.cases.without.observed.frames[0].rng++,
    d=>d.cases.without.observed.frames[50].crystals[0].cell++,
    d=>d.cases.aligned.observed.frames[20].entries[0].start++,
    d=>d.cases.without.observed.cap.counted.push(46),
    d=>d.cases.recorded.control.enclosures[0].host_crystal_id++,
    d=>d.comparisons.at(-1).aligned.mo.extent[2].hops++
  ]){
    const copy=structuredClone(data)
    mutate(copy)
    assert.throws(()=>verify(copy))
  }
})
