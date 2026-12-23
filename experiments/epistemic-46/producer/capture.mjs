// Run a single scenario in its own process. All edits are to an in-memory
// copy of the pinned SIM 286 bundle. Only "aligned" changes RNG handling.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {load,sha} from '../../vugg-packet/producer/source.mjs'
import {open} from '../../vugg-competition/experiment.mjs'
import {plan,restore,sides} from '../assumptions.mjs'
import {reserve,trace} from './draws.mjs'

const [filename,side,mode,out,root,deps]=process.argv.slice(2)
assert([...sides,'aligned'].includes(side)&&['observe','control'].includes(mode)&&root)
const book=restore(JSON.parse(readFileSync(filename,'utf8')))
const binding=plan(book)
assert.equal(binding.status,'ready','refusing to run an unresolved or untested model')
const {limit,countBuried}=binding.inputs
const burial=countBuried?'count':'skip'
const previous=open()[side==='kept'?'molybdenum':'molybdenum-without-46']
const frames=[],gates=[],entries=[]
let policy,executed,gate
function edit(source,anchor,code){
  assert.equal(source.split(anchor).length,2,'missing or ambiguous '+anchor)
  return source.replace(anchor,()=>code)
}
const target="mineral === 'ferrimolybdite'"
const cap='const cap = spec?.max_nucleation_count;'
const scan='let n = 0;\n            for (const c of this.crystals) {'
const inc='n++;\n                if (n >= cap)'
function configure(source){
  // Reproduce the prior registration intervention byte for byte.
  if(side!=='kept'){
    const log='sim.log.push(`  ✦ NUCLEATION: 🟡 Ferrimolybdite #'
    const push='this.crystals.push(crystal);'
    source=edit(source,log,'if (sim.step !== 116 || c.crystal_id !== 46) '+log)
    source=edit(source,push,'if (!(this.step === 116 && crystal.crystal_id === 46)) '+push)
  }
  assert.equal(sha(source),previous.executed)
  if(limit!==6)source=edit(source,cap,'const cap = '+target+' ? '+limit+' : spec?.max_nucleation_count;')
  if(burial==='skip')source=edit(source,inc,'if ('+target+' && c._buried) continue;\n                '+inc)
  const extraBirth=countBuried?({5:49,6:50,7:51})[limit]:null
  return side==='aligned'?reserve(source,edit,extraBirth):source
}
function instrument(source){
  if(side!=='withheld')source=trace(source,edit)
  const call="sim._atNucleationCap('ferrimolybdite')"
  source=edit(source,call,'globalThis.__seen(sim.step,'+call+')')
  source=edit(source,scan,'if ('+target+') globalThis.__start(this.step,cap);\n            '+scan)
  const check=burial==='skip'?'if ('+target+' && c._buried) continue;':inc
  source=edit(source,check,'if ('+target+') globalThis.__visit(c.crystal_id,!!c._buried);\n                '+check)
  const draw="!globalThis.__seen(sim.step,"+call+")) {\n        if (rng.random() < 0.18)"
  source=edit(source,draw,draw.replace('rng.random()','globalThis.__draw(rng.random())'))
  const birth="const c = sim.nucleate('ferrimolybdite', pos, sigma_fmo);"
  source=edit(source,birth,birth+'\n            globalThis.__proposal(c.crystal_id);')
  const run='for (let s = 0; s < steps; s++) {\n        sim.run_step();'
  return edit(source,run,run+'\n        if(sim.step>=115)globalThis.__sample(sim,rng.state,simulationStateFingerprint);')
}
function inventory(sim){
  return sim.crystals.map(c=>({
    id:c.crystal_id,mineral:c.mineral,born:c.nucleation_step,cell:sim.wall_state.chemistryAddressForCrystal(c).vertexIndex,
    position:c.position,anchor:sha(JSON.stringify(c.wall_anchor)),
    active:!!c.active,buried:!!c._buried,dissolved:!!c.dissolved,
    length:c.c_length_mm,um:c.total_growth_um
  }))
}
function fluid(sim){
  const grid=sim.wall_state.voxelGridFor(sim)
  const values=new Float64Array(grid.voxels.length*sim._fluidFieldNames.length)
  assert.equal(values.length,7680*49)
  let n=0
  for(const voxel of grid.voxels)for(const key of sim._fluidFieldNames){
    const value=voxel.fluid[key]
    if(!Number.isFinite(value))throw Error('invalid fluid field')
    values[n++]=value
  }
  return sha(Buffer.from(values.buffer))
}
try{
  globalThis.__start=(step,value)=>{
    assert.equal(value,limit)
    gate={step,limit,visited:[]}
  }
  globalThis.__visit=(id,buried)=>gate.visited.push({id,buried})
  globalThis.__seen=(step,blocked)=>{
    if(gate?.step!==step)gate={step} // an earlier filter skipped the count
    gate.blocked=blocked
    gates.push(gate)
    return blocked
  }
  globalThis.__draw=value=>{gate.draw=value;return value}
  globalThis.__proposal=id=>{gate.proposal=id}
  globalThis.__entry=(id,start,end)=>entries.push({id,start,end})
  globalThis.__sample=(sim,rng,fingerprint)=>{
    const frame={step:sim.step,rng,fluid:fluid(sim),crystals:inventory(sim)}
    if(side!=='withheld')frame.entries=entries.splice(0)
    if(sim.step<=116)frame.fingerprint=fingerprint(sim)
    frames.push(frame)
  }
  const {api,origin}=await load(root,deps,source=>{
    const base=configure(source)
    policy=sha(base)
    const script=mode==='observe'?instrument(base):base
    executed=sha(script)
    return script
  })
  const {sim,scenario,shape_seed,seed}=api._agentHeadlessRun('porphyry',{seed:42,steps:200})
  assert.deepEqual([sim.step,scenario,shape_seed,seed],[200,'porphyry',4,42])
  const result={binding,limit,burial,side,origin:{...origin,scenario,shapeSeed:shape_seed},policy,executed,
    terminal:api.simulationStateFingerprint(sim),crystals:inventory(sim),fluid:fluid(sim),
    enclosures:sim._enclosureReceipts.filter(r=>r.step>=116)}
  if(mode==='observe'){
    assert.equal(frames[0].fingerprint,previous.preStep)
    if(side!=='aligned')assert.equal(frames[1].fingerprint,previous.terminal)
    Object.assign(result,{gates,frames})
  }
  mkdirSync(out,{recursive:true})
  const id=[limit,burial,side,mode].join('-')
  writeFileSync(join(out,id+'.json'),JSON.stringify(result)+'\n')
  console.log(id,sim.crystals.length,result.terminal.slice(0,12))
}catch(error){
  console.error(error.name,error.message.slice(0,500),error.stack?.split('\n').filter(s=>s.includes('at ')).slice(0,5).map(s=>s.slice(-130)))
  process.exitCode=1
}finally{
  for(const key of ['__start','__visit','__seen','__draw','__proposal','__sample','__entry'])delete globalThis[key]
  globalThis.window?.close()
}
