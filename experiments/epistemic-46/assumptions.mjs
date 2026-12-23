// Invented ledger for two independently replaceable inputs. "Established"
// describes the pinned program only. Neither input is a mineral measurement.
import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'

const subjects=immutable({
  limit:{unit:'crystals',reference:6,alternatives:[5,6,7],
    missing:'A calibrated ferrimolybdite nucleation limit for this specimen',
    replaceWhen:'A defensible count or a different nucleation law is supplied'},
  countBuried:{unit:'boolean',reference:true,alternatives:[true,false],
    missing:'Whether burial alone releases a ferrimolybdite growth opportunity',
    replaceWhen:'Surface evidence resolves whether a buried crystal occupies a slot'}
})
export const slots=Object.freeze(Object.keys(subjects))
export const sides=Object.freeze(['kept','withheld'])
export const models=immutable([5,6,7].flatMap(limit=>[true,false].map(countBuried=>({limit,countBuried}))))
export const key=({limit,countBuried})=>limit+'-'+(countBuried?'count':'skip')
const reference='Vugg SIM 286 at 1b8a9df, ferrimolybdite in _atNucleationCap'
const trusted=new WeakSet()
const seal=book=>{trusted.add(book);return immutable(book)}
const empty=()=>seal({heads:{},receipts:{}})

export function current(book,slot){
  assert(trusted.has(book)&&slots.includes(slot),'unknown book or slot')
  return book.receipts[book.heads[slot]]
}

// Each edit creates a new head for one slot. Concurrent forks can share a
// revision number, never a receipt ID unless the entire claim agrees.
export function revise(book,slot,choice){
  const previous=current(book,slot)
  const spec=subjects[slot]
  const {state,value,basis}=choice
  assert(['established','provisional','unknown'].includes(state))
  const keys=state==='unknown'?['state']:state==='provisional'?['basis','state','value']:['state','value']
  assert.deepEqual(Object.keys(choice).sort(),keys,'invalid state payload')
  const body={slot,unit:spec.unit,revision:(previous?.revision??0)+1,parent:previous?.id??null,
    scope:'porphyry / ferrimolybdite / specimen-wide count',state}
  if(state==='established'){
    assert.equal(value,spec.reference,'only the pinned SIM 286 rule is established here')
    Object.assign(body,{value,source:reference,basis:'Reproduce the supplied simulator rule'})
  }else{
    Object.assign(body,{missing:spec.missing,replaceWhen:spec.replaceWhen})
    if(state==='provisional'){
      assert(slot==='limit'?Number.isSafeInteger(value)&&value>0:typeof value==='boolean','invalid working value')
      assert(typeof basis==='string'&&basis.trim(),'a provisional choice requires a reason')
      Object.assign(body,{value,basis,source:'Causal Solid sensitivity experiment, relative to '+reference,
        alternatives:spec.alternatives.filter(v=>v!==value)})
    }
  }
  const id=hash(body)
  return seal({heads:{...book.heads,[slot]:id},receipts:{...book.receipts,[id]:{...body,id}}})
}

export function unknown(){
  return slots.reduce((book,s)=>revise(book,s,{state:'unknown'}),empty())
}
export function simulator(){
  return slots.reduce((book,s)=>revise(book,s,{state:'established',value:subjects[s].reference}),unknown())
}
export function trial(limit=6,countBuried=true){
  const a=revise(unknown(),'limit',{state:'provisional',value:limit,
    basis:limit===6?'Borrow the shipped count pending calibration':'Test sensitivity to a different finite count'})
  return revise(a,'countBuried',{state:'provisional',value:countBuried,
    basis:countBuried?'Retain the shipped burial policy':'Test releasing a slot at burial before enclosure'})
}

export function restore(snapshot){
  let book=empty()
  for(const slot of slots){
    const chain=[]
    let id=snapshot.heads[slot]
    while(id!==null){
      const row=snapshot.receipts[id]
      assert(row&&row.id===id&&chain.length<Object.keys(snapshot.receipts).length,'broken receipt chain')
      chain.push(row)
      id=row.parent
    }
    assert(chain.length)
    for(const {state,value,basis} of chain.reverse()){
      const choice=state==='unknown'?{state}:state==='established'?{state,value}:{state,value,basis}
      book=revise(book,slot,choice)
    }
  }
  assert.deepEqual(book,snapshot,'altered receipt or detached revision')
  return book
}

// A change of reason or evidence changes the testimony. Only a change
// of value selects a different program. An unknown has no value key.
export function plan(book){
  const reads=slots.map(slot=>current(book,slot))
  const missing=reads.filter(r=>r.state==='unknown').map(r=>r.slot)
  const witness=hash(book.heads)
  if(missing.length)return immutable({status:'unresolved',witness,missing})
  const inputs=Object.fromEntries(reads.map(r=>[r.slot,r.value]))
  const status=models.some(m=>m.limit===inputs.limit)?'ready':'untested'
  return immutable({status,inputs,witness,model:hash(inputs),provisional:reads.filter(r=>r.state==='provisional').map(r=>r.id)})
}

// A *complete* eligible list for a frozen count question. With no
// working value we may prove a verdict by bounds, never pick a default.
export function decide(book,eligible){
  if(eligible==null)return {status:'unavailable'}
  assert(Array.isArray(eligible)&&new Set(eligible.map(c=>c.id)).size===eligible.length)
  assert(eligible.every(c=>Number.isSafeInteger(c.id)&&typeof c.buried==='boolean'))
  const limit=current(book,'limit'),policy=current(book,'countBuried')
  const buried=eligible.filter(c=>c.buried).length
  const lo=eligible.length-(policy.value===true?0:buried)
  const hi=eligible.length-(policy.value===false?buried:0)
  const verdict=hi===0?'pass':limit.state==='unknown'?'unresolved':
    lo>=limit.value?'block':hi<limit.value?'pass':'unresolved'
  const reads=[]
  if(eligible.length)reads.push(limit.id)
  if(buried)reads.push(policy.id)
  return immutable({status:verdict,count:[lo,hi],reads})
}
