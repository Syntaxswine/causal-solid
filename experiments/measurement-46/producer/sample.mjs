// One fresh Vugg process per question. No count taps, cap edits,
// simulated receipt reads or step-200 outcomes are given to the planner.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {panel} from '../panel.mjs'
import {planner} from '../planner.mjs'
import {load,sha} from '../../vugg-packet/producer/source.mjs'
import {open as competition} from '../../vugg-competition/experiment.mjs'

const [folder,root,deps,minimum='0']=process.argv.slice(2)
assert(root,'expected OUT VUGG_ROOT [DEPENDENCY_ROOT]')
mkdirSync(folder,{recursive:true})
const path=join(folder,'samples.json')
const floor=Number(minimum)
const instrument=planner(panel(floor))
const prior=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):[]
const decision=instrument.rank({},prior.map(s=>s.observation))
assert.equal(decision.status,'measure')
const {row:{id,side,step,kind,subject},receipt}=decision.ranked[0]
assert(['census','cell'].includes(kind))
// Keep the proposed measurement separate from the observed result.
writeFileSync(join(folder,'plan-'+(prior.length+1)+'.json'),JSON.stringify(receipt,null,2)+'\n')
console.log('Selected before starting Vugg',id)
const expected=competition()[side==='kept'?'molybdenum':'molybdenum-without-46'].executed
function edit(source,anchor,code){
  assert.equal(source.split(anchor).length,2)
  return source.replace(anchor,()=>code)
}

try{
  const {api,origin}=await load(root,deps,source=>{
    // Match the earlier registration-only intervention, including its ID.
    if(side==='withheld'){
      const log='sim.log.push(`  ✦ NUCLEATION: 🟡 Ferrimolybdite #'
      const insert='this.crystals.push(crystal);'
      source=edit(source,log,'if (sim.step !== 116 || c.crystal_id !== 46) '+log)
      source=edit(source,insert,'if (!(this.step === 116 && crystal.crystal_id === 46)) '+insert)
    }
    assert.equal(sha(source),expected,'unexpected simulator policy')
    return source
  })
  const {sim,scenario,shape_seed,seed}=api._agentHeadlessRun('porphyry',{seed:42,steps:step})
  assert.deepEqual([sim.step,scenario,shape_seed,seed],[step,'porphyry',4,42])
  assert.equal(sim.crystals.some(c=>c.crystal_id===46),side==='kept')
  const seen=[]
  for(const c of sim.crystals){
    if(c.mineral!=='ferrimolybdite'||c.dissolved||c._buried||c.c_length_mm<floor)continue
    const cell=sim.wall_state.chemistryAddressForCrystal(c).vertexIndex
    if(kind==='cell'&&subject!==cell)continue
    seen.push({id:c.crystal_id,cell,born:c.nucleation_step,length:c.c_length_mm})
  }
  const observation=instrument.record(id,seen.length)
  const samples=[...prior,{observation,origin:{...origin,scenario,seed,shapeSeed:shape_seed,steps:step},executed:expected,seen}]
  writeFileSync(path,JSON.stringify(samples,null,2)+'\n')
  const after=instrument.rank({},samples.map(s=>s.observation))
  console.log('Measured',seen.length,after.status,after.models)
  assert.notEqual(after.status,'outside_panel')
}finally{
  globalThis.window?.close()
}
