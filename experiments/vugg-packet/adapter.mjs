// Read-only consumer. Trust is rooted in the reviewed experiment, never
// in a digest chosen by the input or in mutable caller-owned objects.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash,immutable} from '../four-node/plane.mjs'
import {parity} from './parity.mjs'

export const pins=immutable({
  control:'a73e6254e74d70206a44b5d07fcb12e6e5bc6d0a6de8810c6dfb3d572c33168c',
  packet:'a45bb5aca0dce9a98331d69ff8f421822b4bc971a07d430c1f3483b47b2ac895',
  projection:'a5b7a05fd3e0b3cb8d1221acf55c19e244393922e47de6ed91016f5b912b3835'
})
const verified=new WeakSet()
const read=name=>readFileSync(new URL(name+'.json',import.meta.url),'utf8')
export function open(packetText=read('packet'),controlText=read('control')){
  const raw=JSON.parse(packetText),control=JSON.parse(controlText)
  assert.equal(hash(control),pins.control,'untrusted production control')
  assert.equal(hash(raw),pins.packet,'untrusted frozen packet')
  const result=parity(raw,control)
  assert.equal(hash(result),pins.projection,'projection changed')
  verified.add(result)
  return immutable(result)
}

// One packet covers one step and one cell. Use crystal identity, since
// mineral alone is ambiguous even within this one observed cell.
export function query(view,crystalId){
  assert(verified.has(view),'open the verified packet first')
  const candidate=view.candidates.find(c=>c.crystalId===crystalId)
  if(!candidate)return {status:'unavailable'}
  return immutable({status:'recorded',packet:pins.packet,candidate,
    score:view.scores[candidate.scoreRef],surfaceEvidence:view.surfaceEvidence})
}

// A purely observational read keeps the original decision. There is no
// counterfactual simulator in the adapter, including for geometry edits
// that might feed back into demand or change another crystal's budget.
export function whatIf(view,crystalId,edits=[]){
  assert(Array.isArray(edits),'expected a list of edits')
  const receipt=query(view,crystalId)
  if(receipt.status==='unavailable'||!edits.length)return receipt
  return immutable({status:'outside_frozen_model',packet:pins.packet,crystalId,
    reason:'Changing the event requires new Vugg evidence.'})
}
