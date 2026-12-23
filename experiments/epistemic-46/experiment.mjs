import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {hash,immutable} from '../four-node/plane.mjs'
import {verify,identity} from './review.mjs'
import {current,decide,key,plan,revise,slots,models,trial,simulator} from './assumptions.mjs'

export const pin='dd6bc358b784e11a278e043e429cf54f5a5c8b1537bedcfa62f618d76aeebc0c'
const trusted=new WeakMap()
export function open(bytes=readFileSync(new URL('evidence.json.gz',import.meta.url))){
  const json=gunzipSync(bytes,{maxOutputLength:32*1024*1024})
  assert.equal(createHash('sha256').update(json).digest('hex'),pin,'different epistemic evidence')
  const data=JSON.parse(json)
  verify(data)
  const births=new Map()
  for(const pair of Object.values(data.cases))for(const side of sideNames){
    for(const c of pair[side].control.crystals)births.set(c.id,identity(c))
  }
  trusted.set(data,births)
  return immutable(data)
}
const byId=(frame,id)=>frame.crystals.find(c=>c.id===id)
const sideNames=['kept','withheld','aligned']
const reference=simulator()
const runs=(data,book)=>{
  assert(trusted.has(data),'open the verified evidence first')
  const p=plan(book)
  return p.status==='ready'?data.cases[key(p.inputs)]:null
}
const first=(rows,test)=>rows.find(test)?.step??null
const frameAt=(run,step)=>run.frames[step-115]
const gateAt=(run,step)=>run.gates[step-85]
function hostAt(run,step,id){
  const e=run.enclosures.find(x=>x.guest_crystal_id===id&&x.step<=step)
  return e?{id:e.host_crystal_id,step:e.step}:null
}

// Only the count predicate is replayed on the old census. No synthetic
// draw, registration or causal continuation follows from a pass.
export function frozen(data,book,side,step=135){
  const pair=runs(data,reference)
  if(!sideNames.includes(side)||!Number.isInteger(step))return {status:'unavailable'}
  const eligible=gateAt(pair[side].observed,step)?.visited
  if(!eligible)return {status:'unavailable'}
  return immutable({step,side,eligible,...decide(book,eligible)})
}

// The observations are unchanged when a new book justifies the same
// numerical inputs. Bind their original receipt AND the query receipt.
export function why(data,book,side,step,id){
  const pair=runs(data,book)
  const subject=trusted.get(data).get(id)
  if(!sideNames.includes(side)||!Number.isInteger(step)||step<115||step>200||!subject)
    return {status:'unavailable'}
  if(!pair)return plan(book)
  const run=pair[side].observed,frame=frameAt(run,step),gate=gateAt(run,step)
  const crystal=byId(frame,id)
  const status=crystal?'present':subject.born>step?'not_yet_born':id===46?'birth_withheld':'absent'
  const evaluation=decide(book,gate.visited)
  // The birth opportunity for an absent ID comes from its verified
  // counterpart in another run. Keep the local check and outcome.
  let birth=null
  if(subject.mineral==='ferrimolybdite'&&subject.born<=step){
    const g=gateAt(run,subject.born)
    const outcome=crystal?'registered':status==='birth_withheld'?'withheld':
      g.blocked?'count_blocked':'no_registration'
    birth={...g,outcome,evaluation:decide(book,g.visited)}
  }
  // Conservative upstream uses, distinct from proof that a result changed.
  // Count comparison starts at the first nonempty scan. Burial matters
  // only once a buried candidate has actually been encountered.
  const ancestry=slots.map(slot=>{
    const receipt=current(book,slot)
    const firstUse=first(run.gates,g=>g.step<=step&&g.visited.some(c=>slot==='limit'||c.buried))
    return {slot,receipt,firstUse}
  }).filter(a=>a.firstUse!==null)
  const result={status,side,step,id,crystal:crystal??null,host:hostAt(run,step,id),birth,
    gate:{...gate,evaluation},ancestry,
    binding:plan(book),capture:run.binding.witness,source:pin}
  return immutable({...result,testimony:hash(result)})
}

const digests=new WeakMap()
function projection(run){
  if(!digests.has(run)){
    // Exclude model parameters, count receipts and optional diagnostic
    // engine probes from the comparison of the measured histories.
    const samples=run.frames.map(({step,rng,fluid,crystals})=>({step,rng,fluid,crystals}))
    digests.set(run,hash({samples,enclosures:run.enclosures,terminal:run.terminal}))
  }
  return digests.get(run)
}

export function compare(data,before,after,side){
  if(!sideNames.includes(side))return {status:'unavailable'}
  const left=runs(data,before),right=runs(data,after)
  if(!left||!right)return {status:'no_comparison',before:plan(before),after:plan(after)}
  const a=left[side].observed,b=right[side].observed
  const gateChange=test=>first(a.gates,(g,i)=>test(g,b.gates[i]))
  const frameChange=test=>first(a.frames,(f,i)=>test(f,b.frames[i]))
  const total=(g,book)=>decide(book,g.visited).count[0]
  const firstDecision=gateChange((x,y)=>x.blocked!==y.blocked)
  const firstSample=frameChange((x,y)=>x.rng!==y.rng||x.fluid!==y.fluid||
    JSON.stringify(x.crystals)!==JSON.stringify(y.crystals))
  const changes=[]
  for(const id of new Set([...a.crystals,...b.crystals].map(c=>c.id))){
    const firstFrame=frameChange((x,y)=>JSON.stringify(byId(x,id))!==JSON.stringify(byId(y,id)))
    const firstRelation=frameChange(x=>JSON.stringify(hostAt(a,x.step,id))!==JSON.stringify(hostAt(b,x.step,id)))
    if(firstFrame||firstRelation)changes.push({id,firstFrame,firstRelation})
  }
  return immutable({status:'compared',side,
    pairingChanged:side==='aligned'&&
      (a.burial==='count'?a.limit:null)!==(b.burial==='count'?b.limit:null),
    changedReceipts:slots.filter(s=>before.heads[s]!==after.heads[s]),
    changedValues:slots.filter(s=>current(before,s).value!==current(after,s).value),
    firstTally:gateChange((x,y)=>total(x,before)!==total(y,after)),firstDecision,
    firstProposal:gateChange((x,y)=>x.proposal!==y.proposal),
    firstSample,firstFluid:frameChange((x,y)=>x.fluid!==y.fluid),
    sameTrace:projection(a)===projection(b),sameTerminal:a.terminal===b.terminal,changes})
}

// All queried permanent subjects have matching birth identities. A missing
// birth (#46, #49, #50, #51) is never subtracted as zero millimeters.
export function effect(data,book,id=38,step=200,alternative='withheld'){
  const pair=runs(data,book)
  if(!pair)return plan(book)
  if(!['withheld','aligned'].includes(alternative)||!Number.isInteger(step)||step<115||step>200)
    return {status:'unavailable'}
  const a=pair.kept.observed,b=pair[alternative].observed
  const x=byId(frameAt(a,step),id),y=byId(frameAt(b,step),id)
  if(!x||!y)return {status:trusted.get(data).has(id)?'no_shared_birth':'unavailable'}
  const deltaMm=y.length-x.length
  return {status:'compared',id,step,kept:x.length,without:y.length,deltaMm,
    direction:deltaMm>0?'longer':deltaMm<0?'shorter':'same',
    hosts:[hostAt(a,step,id),hostAt(b,step,id)]}
}

// The completed controls are a sensitivity study, never a prior over
// unknown values. A witness pair can falsify invariance on this grid.
export function sensitivity(data,id=38,step=200,alternative='withheld'){
  const rows=models.map(m=>({model:key(m),...effect(data,trial(m.limit,m.countBuried),id,step,alternative)}))
  if(rows.some(r=>r.status!=='compared'))return {status:'incomplete',rows}
  const effects=rows.map(r=>r.deltaMm)
  const differences=[]
  for(const [i,a] of models.entries())for(const [j,b] of models.entries()){
    if(i>=j)continue
    const edits=slots.filter(s=>a[s]!==b[s])
    if(edits.length===1&&rows[i].direction!==rows[j].direction)
      differences.push({slot:edits[0],from:key(a),to:key(b)})
  }
  return {status:'tested',rows,range:[Math.min(...effects),Math.max(...effects)],
    invariantDirection:rows.every(r=>r.direction===rows[0].direction),differences}
}

// The burial rule has exactly two possible values. An integer limit does
// not have this property. Ask about a single observed length and host,
// without selecting a history or assigning a probability to either branch.
export function underUnknown(data,book,side,step,id){
  const p=plan(book)
  if(p.status!=='unresolved'||p.missing.length!==1||p.missing[0]!=='countBuried')
    return {status:'outside_boolean_test'}
  if(!['kept','withheld'].includes(side))return {status:'outside_boolean_test'}
  const answers=[]
  for(const value of [true,false]){
    const branch=revise(book,'countBuried',{state:'provisional',value,basis:'Check both Boolean completions'})
    const row=why(data,branch,side,step,id)
    if(!row.testimony)return {status:row.status}
    answers.push({value,testimony:row.testimony,observation:{
      status:row.status,lengthMm:row.crystal?.length??null,host:row.host
    }})
  }
  const [a,b]=answers.map(r=>r.observation)
  return immutable({status:hash(a)===hash(b)?'independent':'depends',side,step,id,answers,witness:p.witness})
}
