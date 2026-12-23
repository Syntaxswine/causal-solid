// Optional external Vugg producer. Each command runs a fresh process.
// No chemistry is supplied by Causal Solid, including in the veto worlds.
import assert from 'node:assert/strict'
import {load,sha} from '../../vugg-packet/producer/source.mjs'
import {observer,zoneReceipt} from '../../vugg-packet/producer/observe.mjs'
import {fixtures,runs} from '../cases.mjs'

const [name,mode,root,deps]=process.argv.slice(2)
const spec=runs.find(r=>r.name===name)
assert(spec&&['control','observe'].includes(mode)&&root,
  'expected RUN control|observe VUGG_ROOT [DEPENDENCY_ROOT]')
const {ids,step,veto,fixture}=spec
const cohort=fixtures[fixture].ids
const observe=mode==='observe'
const trace=observer({...spec,trackReturns:true})
const births=[]
const engineEntries=[]
const identity=(sim,c)=>({id:c.crystal_id,mineral:c.mineral,born:c.nucleation_step,
  position:c.position,address:sim.wall_state.chemistryAddressForCrystal(c)})
const snapshot=(sim,c)=>({...identity(sim,c),zoneCount:c.zones.length,
  zonesDigest:sha(JSON.stringify(c.zones))})
const selected=sim=>sim.crystals.filter(c=>cohort.includes(c.crystal_id))

function patch(source,anchor,replace){
  assert.equal(source.split(anchor).length,2,'ambiguous anchor '+anchor)
  return source.replace(anchor,()=>replace)
}

// Veto exactly one proposed birth at the point of registration. Keep
// the ID reservation and the draws used to prepare the proposal. Do
// not delete an existing crystal, restore fluid or edit the allocator.
function experiment(source){
  let js=observe?trace.instrument(source):source
  const register='this.crystals.push(crystal);'
  const when='this.step === '+step+' && crystal.crystal_id === '+veto
  const record=observe
    ? 'if(this.step === '+step+') globalThis.__birth(this,crystal,simulationStateFingerprint,rng.state);\n'
    : ''
  if(veto!==null){
    const logs={46:'🟡 Ferrimolybdite',17:'Tetrahedrite',18:'Tennantite'}
    const log='sim.log.push(`  ✦ NUCLEATION: '+logs[veto]+' #'
    js=patch(js,log,'if (sim.step !== '+step+' || c.crystal_id !== '+veto+') '+log)
  }
  js=patch(js,register,record+(veto===null?'':'if (!('+when+')) ')+register)
  if(observe){
    const start="globalThis.__mvtTap('start',simulationStateFingerprint(sim));"
    js=patch(js,start,'{'+start+' globalThis.__prior(sim);}')
    const dry='const dryZone = this._dryRunEngineForCrystal(engine, crystal);'
    js=patch(js,dry,'if(this.step === '+step+') globalThis.__entry(crystal.crystal_id,rng.state);\n'+dry)
  }
  return js
}

function production(sim,c){
  const entry=snapshot(sim,c)
  const id=c.crystal_id
  if(c.zones.at(-1)?.step===step)return {...entry,zone:zoneReceipt(c,step)}
  // Only a documented, newborn zero grant is admitted here. A missing
  // zone alone is never evidence of either an attempt or its cause.
  assert.equal(c.nucleation_step,step)
  assert.equal(c.zones.length,0)
  const prefix='◌ '+c.mineral[0].toUpperCase()+c.mineral.slice(1)+' #'+id+': edge-of-gate skip — '
  const log=sim.log.map(line=>line.trim()).filter(line=>line.startsWith(prefix))
  assert.equal(log.length,1,'missing or duplicate rejection in Vugg log')
  return {...entry,zone:null,skipReason:log[0].slice(prefix.length)}
}

console.log=console.info=console.error
try {
  globalThis.__prior=sim=>{
    trace.data.prior=selected(sim).map(c=>snapshot(sim,c))
  }
  globalThis.__entry=(id,rngState)=>{
    if(cohort.includes(id))engineEntries.push({id,rngState})
  }
  globalThis.__birth=(sim,c,fingerprint,rngState)=>{
    if(!cohort.includes(c.crystal_id))return
    assert(!sim.crystals.includes(c)&&!c.zones.length)
    births.push({...identity(sim,c),before:fingerprint(sim),rngState})
  }
  let executed
  const {api,origin:base}=await load(root,deps,source=>{
    const js=experiment(source)
    executed=sha(js)
    return js
  })
  const origin={...base,scenario:'porphyry',shapeSeed:4,steps:step}
  const {sim,shape_seed,seed,scenario}=api._agentHeadlessRun(origin.scenario,{seed:origin.seed,steps:step})
  assert.deepEqual([sim.step,shape_seed,seed,scenario],[step,origin.shapeSeed,origin.seed,origin.scenario])
  const crystals=selected(sim)
  assert.deepEqual(crystals.map(c=>c.crystal_id),ids)
  const returns=sim.crystals.flatMap(c=>{
    const z=c.zones.at(-1)
    if(z?.step!==step||z.thickness_um>=0||
        sim.wall_state.chemistryAddressForCrystal(c)?.vertexIndex!==spec.address.vertexIndex)return []
    return [{id:c.crystal_id,mineral:c.mineral,thicknessUm:z.thickness_um,inventory:z._returned_budget_inventory}]
  })
  const result={name,origin,executed,terminal:api.simulationStateFingerprint(sim),returns,
    production:crystals.map(c=>production(sim,c))}
  if(observe){
    assert.deepEqual(trace.data.dry.map(c=>c.id),ids)
    for(const b of births)b.registered=crystals.some(c=>c.crystal_id===b.id)
    result.observation={...trace.data,births,engineEntries}
  }else if(veto===null)assert.equal(executed,origin.bundleHash)
  process.stdout.write(JSON.stringify(result)+'\n')
} catch(error){
  console.error(error.name,error.message.slice(0,500),error.stack?.split('\n').filter(s=>s.includes('at ')).slice(0,5).map(s=>s.slice(-120)))
  process.exitCode=1
} finally {
  delete globalThis.__birth
  delete globalThis.__prior
  delete globalThis.__entry
  delete globalThis.__mvtTap
  globalThis.window?.close()
}
