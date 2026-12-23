// Optional Vugg side only. Each world is run from seed in a fresh process.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {deflateRawSync} from 'node:zlib'
import {load,sha} from '../../vugg-packet/producer/source.mjs'
import {open} from '../../vugg-competition/experiment.mjs'

const [world,mode,dir,root,deps]=process.argv.slice(2)
assert(['recorded','without','aligned'].includes(world)&&['control','observe'].includes(mode)&&root,
  'expected recorded|without|aligned control|observe OUT VUGG_ROOT [DEPENDENCY_ROOT]')
const observing=mode==='observe'
const file=name=>join(dir,world+'-'+name)
const previous=open()[world==='recorded'?'molybdenum':'molybdenum-without-46']
const write=(name,obj)=>writeFileSync(file(name+'.json'),JSON.stringify(obj)+'\n')
const frames=[]
let dims,fields,executed,checkpoint,policyDigest,site
const cap={step:135,counted:[]}
const entries=[]
function replace(js,anchor,replacement){
  assert.equal(js.split(anchor).length,2,'ambiguous anchor '+anchor)
  return js.replace(anchor,()=>replacement)
}

function policy(js){
  if(world==='recorded')return js
  // Reproduce the step-116 intervention exactly, including the reserved ID.
  const log='sim.log.push(`  ✦ NUCLEATION: 🟡 Ferrimolybdite #'
  const push='this.crystals.push(crystal);'
  js=replace(js,log,'if (sim.step !== 116 || c.crystal_id !== 46) '+log)
  return replace(js,push,'if (!(this.step === 116 && crystal.crystal_id === 46)) '+push)
}

// Sensitivity control only. In this specimen #45's growth engine
// immediately precedes #46's single draw on every step 116..200.
// Reserve its slot. If #50 forms, let its one draw use that slot,
// leaving later shared crystals on their original streams.
function align(js){
  const out='const out = new Map();\n        for (const crystal of this.crystals) {'
  js=replace(js,out,'let reserved;\n'+out)
  const dry='const dryZone = this._dryRunEngineForCrystal(engine, crystal);'
  return replace(js,dry,`
    const resume=rng.state;
    if(crystal.crystal_id===50)rng.state=reserved.start;
    ${dry}
    if(crystal.crystal_id===50){
      if(rng.state!==reserved.end)throw Error('unexpected #50 draw count');
      rng.state=resume;
    }
    if(this.step>=116 && crystal.crystal_id===45){
      const start=rng.state;
      rng.next();
      reserved={start,end:rng.state};
    }`)
}

function inventory(sim){
  return sim.crystals.map(c=>{
    const cell=sim.wall_state.chemistryAddressForCrystal(c)?.vertexIndex
    assert(Number.isSafeInteger(cell))
    return {id:c.crystal_id,mineral:c.mineral,born:c.nucleation_step,position:c.position,
      cell,anchor:sha(JSON.stringify(c.wall_anchor)),active:!!c.active,dissolved:!!c.dissolved,
      buried:!!c._buried,habit:c.habit,um:c.total_growth_um,length:c.c_length_mm,
      width:c.a_width_mm,zoneCount:c.zones.length,
      layers:c.zones.filter(z=>z.step===sim.step).map(z=>z.thickness_um)}
  })
}

function sample(sim,label){
  const grid=sim.wall_state.voxelGridFor(sim)
  const shape=[grid.ring_count,grid.cells_per_ring,grid.depth_count]
  dims??=shape
  assert.deepEqual(shape,dims)
  const voxels=grid.voxels
  assert.equal(voxels.length,dims[0]*dims[1]*dims[2])
  fields??=[...sim._fluidFieldNames]
  assert.deepEqual(sim._fluidFieldNames,fields)
  const a=new Float64Array(voxels.length*fields.length)
  let n=0
  for(const {fluid} of voxels){
    for(const key of fields){
      const v=fluid[key]
      if(!Number.isFinite(v))throw Error('non-numeric field '+key)
      a[n++]=v
    }
  }
  const bytes=Buffer.from(a.buffer)
  writeFileSync(file(label+'.deflate'),deflateRawSync(bytes,{level:1}))
  return sha(bytes)
}

function instrument(js){
  const run='for (let s = 0; s < steps; s++) {\n        sim.run_step();'
  js=replace(js,run,run+'\n        if(sim.step>=115)globalThis.__frame(sim,rng.state,simulationStateFingerprint);')
  const dry='const dryZone = this._dryRunEngineForCrystal(engine, crystal);'
  js=replace(js,dry,'const entryState=rng.state;\n'+dry+
    '\nif(this.step>=115)globalThis.__entry(crystal.crystal_id,entryState,rng.state);')
  const limit='if (n >= cap)'
  js=replace(js,limit,"if(this.step===135 && mineral==='ferrimolybdite')globalThis.__count(c.crystal_id,cap);\n"+limit)
  const check="sim._atNucleationCap('ferrimolybdite')"
  js=replace(js,check,'globalThis.__checked(sim.step,'+check+')')
  const group='const allocs = computeGraduatedAllocations(runs, group.fluid);'
  js=replace(js,group,group+"\nif(this.step>=115 && cellKey==='cell:843')globalThis.__site(group.fluid.Mo,runs,allocs);")
  const diffuse='grid.diffuse(rate, this._fluidFieldNames);'
  return replace(js,diffuse,'if(this.step===116)globalThis.__beforeDiffusion(this);\n'+diffuse)
}

try{
  mkdirSync(dir,{recursive:true})
  globalThis.__count=(id,limit)=>{cap.counted.push(id);cap.limit=limit}
  globalThis.__checked=(step,blocked)=>{
    if(step===135){assert.equal(cap.blocked,undefined);cap.blocked=blocked}
    return blocked
  }
  globalThis.__site=(Mo,runs,allocs)=>{
    assert(!site)
    site={Mo,claims:runs.map(r=>({id:r.crystal_id,requested:r.desired_thickness_um,
      fraction:allocs.get(r.crystal_id).scaling,limiting:allocs.get(r.crystal_id).limiting_species}))}
  }
  globalThis.__entry=(id,start,end)=>entries.push({id,start,end})
  globalThis.__beforeDiffusion=sim=>{
    assert(!checkpoint)
    checkpoint=sample(sim,'before')
  }
  globalThis.__frame=(sim,rng,fingerprint)=>{
    const step=sim.step
    const frame={step,rng,entries:entries.splice(0),crystals:inventory(sim),fluid:sample(sim,step),site}
    site=undefined
    if(step<=116){
      frame.fingerprint=fingerprint(sim)
      if(step===115||world!=='aligned')
        assert.equal(frame.fingerprint,step===115?previous.preStep:previous.terminal,'different step '+step)
    }
    frames.push(frame)
  }
  const {api,origin:base}=await load(root,deps,source=>{
    const original=policy(source)
    assert.equal(sha(original),previous.executed,'different policy from step 116')
    const version=world==='aligned'?align(original):original
    policyDigest=sha(version)
    const script=observing?instrument(version):version
    executed=sha(script)
    return script
  })
  const origin={...base,scenario:'porphyry',shapeSeed:4}
  const {sim,shape_seed,seed,scenario}=api._agentHeadlessRun('porphyry',{seed:42,steps:200})
  assert.deepEqual([sim.step,shape_seed,seed,scenario],[200,4,42,'porphyry'])
  const result={world,origin,policy:policyDigest,executed,
    terminal:api.simulationStateFingerprint(sim),crystals:inventory(sim),
    enclosures:sim._enclosureReceipts.filter(r=>r.step>=116)}
  if(observing){
    assert.equal(frames.length,86)
    assert(checkpoint)
    Object.assign(result,{dims,fields,checkpoint,frames,cap})
  }
  write(mode,result)
  console.log(world,mode,result.terminal,result.crystals.length)
}catch(error){
  console.error(error.name,error.message.slice(0,500),error.stack?.split('\n').filter(s=>s.includes('at ')).slice(0,5).map(s=>s.slice(-120)))
  process.exitCode=1
}finally{
  delete globalThis.__entry
  delete globalThis.__count
  delete globalThis.__site
  delete globalThis.__checked
  delete globalThis.__beforeDiffusion
  delete globalThis.__frame
  globalThis.window?.close()
}
