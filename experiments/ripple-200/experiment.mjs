import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {immutable} from '../four-node/plane.mjs'
import {cuts,dims,distance} from './field.mjs'
import {crystal,verify,worlds} from './review.mjs'

export const pin='792ad85c259a233e13ad28705ca3a2c1e8c9a2975305846db0a80cc193a7e8f5'
const trusted=new WeakSet()
export function open(bytes=readFileSync(new URL('evidence.json.gz',import.meta.url))){
  const json=gunzipSync(bytes,{maxOutputLength:16*1024*1024})
  assert.equal(createHash('sha256').update(json).digest('hex'),pin,'different ripple evidence')
  const data=JSON.parse(json)
  verify(data)
  trusted.add(data)
  return immutable(data)
}

function at(run,id,step){
  const c=crystal(run.frames[step-115],id)
  if(!c)return null
  const enclosure=run.enclosures.find(e=>e.guest_crystal_id===id&&e.step<=step)
  return {growthUm:c.um,lengthMm:c.length,layerUm:c.layers,buried:c.buried,active:c.active,
    enclosure:enclosure?{host:enclosure.host_crystal_id,step:enclosure.step}:null}
}

export function query(data,world,step,id){
  assert(trusted.has(data),'open the verified experiment first')
  assert(world==='without'||world==='aligned')
  if(!Number.isInteger(step)||step<115||step>200)return {status:'unavailable'}
  const base=data.cases.recorded.observed,other=data.cases[world].observed
  const owner=crystal(base,id)??crystal(other,id)
  if(!owner)return {status:'unavailable'}
  const {mineral,born,cell}=owner
  if(born>step)return {status:'not_yet_born'}
  const recorded=at(base,id,step),alternate=at(other,id,step)
  const pair={step,id,world,mineral,born,cell,hops:distance(cell*4),recorded,alternate}
  if(!recorded||!alternate)return {...pair,status:recorded?'birth_withheld':'new_birth'}
  return {...pair,status:'shared',deltaUm:alternate.growthUm-recorded.growthUm,
    hostChanged:recorded.enclosure?.host!==alternate.enclosure?.host}
}

export function summary(data,world){
  assert(trusted.has(data)&&worlds.slice(1).includes(world))
  const base=data.cases.recorded.observed,other=data.cases[world].observed
  const ids=[...new Set([...base.crystals,...other.crystals].map(c=>c.id))]
  const timeline=base.frames.map(({step},i)=>{
    const pairs=ids.map(id=>query(data,world,step,id)).filter(p=>p.status==='shared')
    const changes=pairs.filter(p=>p.deltaUm!==0)
    const {any,changed,mo}=data.comparisons[i+1][world]
    return {step,shared:pairs.length,different:changes.length,overOneUm:changes.filter(p=>Math.abs(p.deltaUm)>1).length,
      cells:new Set(changes.map(p=>p.cell)).size,any,changed,mo}
  })
  const survivors=[38,44].map(id=>{
    const series=timeline.map(({step})=>query(data,world,step,id))
    const peak=series.reduce((x,y)=>x.deltaUm>=y.deltaUm?x:y)
    return {id,peakStep:peak.step,peakUm:peak.deltaUm,firstBehind:series.find(p=>p.deltaUm<0)?.step??null,
      finalUm:series.at(-1).deltaUm}
  })
  const final=ids.map(id=>query(data,world,200,id))
  const finalCounts={recorded:base.crystals.length,alternate:other.crystals.length}
  return {world,finalCounts,survivors,final,timeline}
}

// Compact plotting inputs. Keep non-birth distinct from a measured zero.
export function display(data){
  assert(trusted.has(data))
  const profiles=worlds.slice(1).map(w=>summary(data,w))
  const traces=Object.fromEntries(worlds.map(w=>{
    const run=data.cases[w].observed
    return [w,{terminal:run.terminal,cap:run.cap,
      crystals:run.crystals.map(c=>({id:c.id,mineral:c.mineral,cell:c.cell,born:c.born,
        enclosure:run.enclosures.find(e=>e.guest_crystal_id===c.id)??null,
        growth:run.frames.map(f=>crystal(f,c.id)?.um??null)}))}]
  }))
  return {pin,dims,cuts,profiles,traces}
}
