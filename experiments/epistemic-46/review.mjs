import assert from 'node:assert/strict'
import {open as ripple,pin as predecessor} from '../ripple-200/experiment.mjs'
import {draw} from '../ripple-200/review.mjs'
import {decide,key,models,plan,restore,sides,trial} from './assumptions.mjs'

const digest=s=>assert.match(s,/^[a-f0-9]{64}$/)
const at=(list,id)=>list.find(c=>c.id===id)
const target=c=>c.mineral==='ferrimolybdite'
export const identity=({id,mineral,born,cell,position,anchor})=>({id,mineral,born,cell,position,anchor})
const project=c=>({...identity(c),active:c.active,buried:c.buried,dissolved:c.dissolved,length:c.length,um:c.um})
let baseline

// In these runs every earlier ferrimolybdite is still eligible for
// inspection. Check that property before treating a scan as complete.
// SIM exits on reaching its cap. A truncated list is not a full census.
function checkGates(run,book){
  const {gates,frames,crystals,side}=run
  assert.equal(gates.length,116)
  const births=[]
  for(const [i,g] of gates.entries()){
    assert.equal(g.step,85+i)
    assert.equal(g.limit,run.limit)
    const before=g.step>115?frames[g.step-116].crystals:crystals.filter(c=>c.born<g.step)
    const eligible=before.filter(target).map(c=>({id:c.id,buried:g.step>115&&c.buried}))
    assert.deepEqual(g.visited,eligible,'incomplete scan or changed candidate')
    const decision=decide(book,eligible)
    assert.equal(g.blocked,decision.status==='block','unexpected count or other gate')
    assert.equal('draw' in g,!g.blocked)
    if(!g.blocked)assert(g.draw>=0&&g.draw<1)
    assert.equal('proposal' in g,!g.blocked&&g.draw<0.18,'proposal without winning the draw')
    if(g.proposal!==undefined){
      if(g.step===116)assert.equal(g.proposal,46)
      if(g.step!==116||side==='kept')births.push([g.step,g.proposal])
    }
  }
  assert.deepEqual(births,crystals.filter(target).map(c=>[c.born,c.id]))
  assert.equal(gates[116-85].proposal,46)
  assert.equal(Boolean(at(crystals,46)),side==='kept')
}

function checkRun({control,observed},book,side,old){
  const {executed,...expected}=control
  const {executed:observer,frames,gates,...actual}=observed
  assert.deepEqual(actual,expected,'observation changed terminal evidence')
  assert.equal(executed,control.policy)
  assert.notEqual(observer,executed)
  for(const s of [observer,executed,control.terminal,control.fluid])digest(s)
  assert.deepEqual(control.origin,old.origin)
  assert.equal(control.side,side)
  const binding=plan(book)
  const {inputs}=binding
  assert.deepEqual(control.binding,binding,'wrong assumption receipt')
  assert.equal(inputs.limit,control.limit)
  assert.equal(inputs.countBuried?'count':'skip',control.burial)
  assert.equal(frames.length,86)
  assert.equal(frames[0].fingerprint,old.frames[0].fingerprint)
  assert.equal(frames[1].fingerprint,old.frames[1].fingerprint)
  assert.deepEqual(frames.at(-1).crystals,control.crystals)
  assert.equal(frames.at(-1).fluid,control.fluid)
  const ids=control.crystals.map(c=>c.id)
  assert.equal(new Set(ids).size,ids.length)
  const shipped=inputs.limit===6&&inputs.countBuried
  for(const [i,f] of frames.entries()){
    assert.equal(f.step,i+115)
    assert(Number.isSafeInteger(f.rng))
    digest(f.fluid)
    assert.deepEqual(f.crystals.map(identity),control.crystals.filter(c=>c.born<=f.step).map(identity))
    for(const c of f.crystals){
      assert(Number.isFinite(c.length)&&Number.isFinite(c.um))
      if(target(c))assert(!c.dissolved)
    }
    if(side!=='withheld'){
      let previous=0
      for(const entry of f.entries){
        assert(entry.id>previous&&at(f.crystals,entry.id),'duplicate, disordered or unmatched engine')
        previous=entry.id
        const steps=(entry.end-entry.start)/draw
        assert(Number.isSafeInteger(steps)&&steps>=0)
      }
    }
    if(shipped||i<2){
      const prior=old.frames[i]
      assert.deepEqual(f.crystals,prior.crystals.map(project),'different ripple inventory')
      assert.equal(f.rng,prior.rng)
      assert.equal(f.fluid,prior.fluid)
      if(side!=='withheld')assert.deepEqual(f.entries,prior.entries)
    }
  }
  checkGates(observed,book)
  if(shipped){
    assert.equal(control.policy,old.policy)
    assert.equal(control.terminal,old.terminal)
    assert.deepEqual(control.enclosures,old.enclosures)
    assert.deepEqual(gates.find(g=>g.step===135).visited.map(c=>c.id),old.cap.counted)
  }
  for(const e of control.enclosures){
    const host=e.host_crystal_id,id=e.guest_crystal_id
    assert.equal(e.event,'enclosed')
    assert.equal(e.route,'geometric-overlap')
    assert(e.footprint_reach_mm>=e.anchor_distance_mm)
    const now=frames[e.step-115].crystals
    assert.equal(at(now,host).mineral,e.host_mineral)
    assert.equal(at(now,id).mineral,e.guest_mineral)
    assert(at(frames[e.step-116].crystals,id).active&&!at(now,id).active)
    assert(!target(at(now,id)))
  }
}

function checkAlignment({kept,withheld,aligned},model){
  const a=kept.observed,b=withheld.observed,c=aligned.observed
  assert.deepEqual(b.gates,c.gates,'diagnostic changed birth decisions')
  assert.deepEqual(b.crystals.map(identity),c.crystals.map(identity))
  const extra=b.crystals.filter(x=>!at(a.crystals,x.id))
  assert.deepEqual(extra.map(x=>x.id),model.countBuried?[model.limit+44]:[])
  assert.deepEqual(a.crystals.filter(x=>x.id!==46).map(identity),
    b.crystals.filter(x=>at(a.crystals,x.id)).map(identity))
  const {entries,...initial}=a.frames[0]
  assert.deepEqual(b.frames[0],initial)
  assert.deepEqual(c.frames[0],a.frames[0])
  for(const [i,frame] of a.frames.entries()){
    if(i===0)continue
    const matched=c.frames[i]
    assert.equal(frame.rng,matched.rng,'end-of-step stream mismatch')
    const byId=new Map(frame.entries.map(e=>[e.id,e]))
    assert.equal(byId.size,frame.entries.length)
    const reserved=byId.get(46)
    assert.equal(reserved.start,byId.get(45).end)
    assert.equal(reserved.end-reserved.start,draw)
    for(const other of matched.entries){
      const id=other.id===extra[0]?.id?46:other.id
      const entry=byId.get(id)
      if(entry)assert.deepEqual(other,{...entry,id:other.id},'different shared growth draw')
      else assert.equal(other.start,other.end,'extra draw')
      byId.delete(id)
    }
    for(const entry of byId.values()){
      if(entry.id===46&&(!extra.length||frame.step<extra[0].born))continue
      assert.equal(entry.start,entry.end,'lost draw')
    }
  }
}

export function verify(data){
  assert.equal(data.schema,'epistemic-46/1')
  assert.equal(data.predecessor,predecessor)
  baseline??=ripple()
  const births=new Map()
  assert.deepEqual(Object.keys(data.cases).sort(),models.map(key).sort())
  for(const model of models){
    const pair=data.cases[key(model)]
    const book=restore(pair.book)
    assert.deepEqual(book,trial(model.limit,model.countBuried),'unrecognized capture receipt')
    for(const side of [...sides,'aligned']){
      const old=baseline.cases[{kept:'recorded',withheld:'without',aligned:'aligned'}[side]].observed
      checkRun(pair[side],book,side,old)
      for(const c of pair[side].control.crystals){
        const prior=births.get(c.id)
        if(prior)assert.deepEqual(identity(c),prior,'different birth under the same ID')
        else births.set(c.id,identity(c))
        const original=at(baseline.cases.recorded.control.crystals,c.id)
        if(original)assert.deepEqual(identity(c),identity(original),'a reused ID is not the same birth')
      }
    }
    assert.deepEqual(pair.kept.observed.gates.slice(0,32),pair.withheld.observed.gates.slice(0,32))
    checkAlignment(pair,model)
  }
}
