import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {initial as checkKey,stock} from '../surface-key/pulse.mjs'
import {byId,coating,opportunities,survey} from './sites.mjs'
import {encounter,allocate,verifyContributions} from './ledger.mjs'
import {editable,explain} from './repairs.mjs'

const rule='single-packet-initiative/1'
export const films=immutable([8,11,21,32].map(coating))
export const one=immutable({...stock,packets:['P1']})

function root(world,removed){
  return hash({rule,source:world.hash,seed:world.seed,removed,
    probes:world.targets.slice().sort(byId),opportunities})
}
function seal(state){
  const ids=[...state.broth.packets,...state.solids.map(s=>s.packet)].sort()
  // Each unique packet always represents exactly (Pb:1, S:1, charge:0).
  assert.deepEqual(ids,state.initialPackets)
  assert.equal(new Set(ids).size,ids.length)
  const {solids,...rest}=state
  // Retain a physical commitment independent of lossy coordinates, plus
  // a separate checksum for this layout's exact geometric checkpoint.
  const pin=hash({...rest,solids:solids.map(({crystal,...identity})=>identity)})
  return immutable({...state,pin,checkpoint:hash({pin,solids})})
}
export function initial(world,key=one,removed=[]){
  const mask=removed.slice().sort()
  assert(mask.every(id=>films.includes(id))&&new Set(mask).size===mask.length,'invalid coating mask')
  const {broth,initialPackets}=checkKey(world,key)
  return seal({root:root(world,mask),removed:mask,step:0,previous:null,broth,initialPackets,solids:[]})
}

// Each alternate world starts at this same checkpoint. Remove the owner
// from *every* search bucket, leaving no path/volume fragments behind.
function race(world,state,{draw=[1,4],controls={},reverse=false}={},changes=[]){
  const candidates=survey(world,state.solids,[...state.removed,...changes],reverse)
  const causes=candidates.map(({site})=>encounter(site,state.broth,controls[site.id],changes))
  for(const id of Object.keys(controls))assert(causes.some(e=>e.id===id),'unknown control site')
  const outcome=allocate(causes,draw,state.broth.packets[0])
  return {candidates,causes,outcome}
}

function verifyState(world,state){
  const {pin,checkpoint,...input}=state
  assert.equal(state.root,root(world,state.removed),'different specimen or mask')
  assert.deepEqual(seal(structuredClone(input)),state,'changed checkpoint')
  return input
}

export function whatIf(world,state,options,changes){
  verifyState(world,state)
  const {causes}=race(world,state,options)
  const allowed=new Set(editable(causes))
  assert(changes.every(id=>allowed.delete(id)),'unavailable or repeated edit')
  return race(world,state,options,changes).outcome
}

export function pulse(world,state,options){
  const input=verifyState(world,state)
  const {broth,solids}=state
  const {candidates,causes,outcome}=race(world,state,options)
  const counterfactual=explain(causes,outcome,changes=>race(world,state,options,changes).outcome)
  const sites=candidates.map(({site},i)=>({...site,blockers:causes[i].access.blockers
    .filter(b=>b.affectedTerm==='geometryPermitted')}))
  const step=state.step+1,packets=broth.packets.slice(),published=solids.slice()
  let deposit=null
  if(outcome.winner){
    const {site,crystal}=candidates.find(c=>c.site.id===outcome.winner)
    const packet=packets.shift()
    deposit={id:'G'+packet.slice(1),born:step,packet,surface:site.id,region:site.region,
      opportunity:site.physicalOpportunity,host:site.owner==='wall'?-1:site.owner}
    published.push({...deposit,crystal})
  }
  const event={rule,step,pre:state.pin,broth,removed:state.removed,
    sites:sites.map(({id,owner,physicalOpportunity,supportChain,occupancy,representation})=>
      ({id,owner,physicalOpportunity,supportChain,occupancy,measure:representation.totalMeasure})),
    outcome,causes,counterfactual,deposit,remaining:packets}
  const next=seal({...input,previous:hash(event),step,broth:{...broth,packets},solids:published})
  return immutable({sites,record:{...event,post:next.pin},next})
}

// A complete replay checks the causal record, even when the winner agrees.
export function replay(world,state,options,record){
  const result=pulse(world,state,options)
  for(const [i,e] of result.record.causes.entries()){
    verifyContributions(e.barrierLedger.contributions,record.causes[i].barrierLedger.contributions)
  }
  assert.deepEqual(result.record,record,'event testimony changed')
  return result.next
}
