// Neither a counterfactual simulator nor a new chemistry model. Only
// explicitly paired Vugg runs may answer a question about absence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash,immutable} from '../four-node/plane.mjs'
import {open as mvt,pins as mvtPins} from '../vugg-packet/adapter.mjs'
import {fixtures,runs} from './cases.mjs'
import {review} from './review.mjs'

export const pins=immutable({
  bundle:'b29cd8a62b5c91c44aca9918384ce650ebcd4bd8da4844eedf093c3a0b3b9a7e',
  projection:'1797d4162e707c026f4516835695447a3989d82ae2cc561af6d482e507ca3d28'
})
const verified=new WeakSet()
export function open(text=readFileSync(new URL('competition.json',import.meta.url))){
  const bundle=JSON.parse(text)
  assert.equal(hash(bundle),pins.bundle,'untrusted competition evidence')
  const experiment=review(bundle,mvt(),mvtPins.packet)
  assert.equal(hash(experiment),pins.projection,'changed projection')
  verified.add(experiment)
  return immutable(experiment)
}

function decision(view,id){
  const c=view.candidates.find(c=>c.crystalId===id)
  if(!c)return null
  const score=view.scores[c.scoreRef]
  const a=c.allocation
  const amounts=Object.entries(a.requested_per_species).map(([species,requested])=>{
    const granted=a.allocated_per_species[species]
    return {species,requested,granted,unmet:requested-granted,
      debited:c.debits.find(d=>d.reservoir===species)?.amount??0}
  })
  const reason=c.verdict==='zero_grant'?'stock_exhausted'
    :a.scaling<1?'shared_reagent_limit':c.geometry.buried?'burial':'full_growth'
  return {receipt:view.receipt,step:c.step,cell:c.chemistryCell,id,mineral:c.mineral,
    requestedUm:c.requestedUm,grantedFraction:a.scaling,acceptedUm:c.acceptedUm,
    limitingSpecies:a.limiting_species,reason,initiative:score.finalInitiative,
    rngState:view.engineEntries?.find(e=>e.id===id).rngState??null,
    verdict:c.verdict,zoneIndex:c.zoneIndex,amounts,
    material:{source:c.debits.length?'cell_reservoirs':'none',debits:c.debits,
      packetLineage:'unavailable'},surfaceEvidence:view.surfaceEvidence}
}

export function query(experiment,fixture,id){
  assert(verified.has(experiment),'open the verified experiment first')
  if(!Object.hasOwn(fixtures,fixture))return {status:'unavailable'}
  const actual=decision(experiment[fixture],id)
  if(!actual)return {status:'unavailable'}
  return immutable({status:'recorded',actual})
}

// The event ID is local to this one specimen. A withheld birth is
// different from a crystal that existed, asked and received zero.
export function without(experiment,fixture,id,neighbor){
  const factual=query(experiment,fixture,id)
  if(factual.status!=='recorded')return factual
  if(!fixtures[fixture].ids.includes(neighbor))return {status:'unavailable'}
  const spec=runs.find(r=>r.fixture===fixture&&r.veto===neighbor)
  if(!spec)return {status:'outside_frozen_model',reason:'No paired Vugg rerun for this birth.'}
  const view=experiment[spec.name]
  const proposal=view.births.find(b=>b.id===neighbor)
  const evidence={fixture,neighbor,step:spec.step,intervention:'withhold_registration',
    preStep:view.preStep,beforeBirth:proposal.before,receipt:view.receipt}
  const {actual}=factual
  if(id===neighbor)return immutable({status:'birth_withheld',actual,evidence})
  const alternate=decision(view,id)
  const deltaUm=alternate.acceptedUm-actual.acceptedUm
  return immutable({status:'paired_rerun',actual,alternate,evidence,deltaUm,
    growthChanged:deltaUm!==0,requestChanged:actual.requestedUm!==alternate.requestedUm,
    engineRngChanged:actual.rngState!==alternate.rngState,
    initiativeChanged:actual.initiative!==alternate.initiative})
}
