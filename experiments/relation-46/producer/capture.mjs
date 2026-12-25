// Optional experiment in a fresh process. Modify the pinned bundle in memory only.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {load,sha} from '../../vugg-packet/producer/source.mjs'
import {hash} from '../../four-node/plane.mjs'
import {open} from '../../epistemic-46/experiment.mjs'

const [arm,mode,out,root,deps]=process.argv.slice(2)
assert(['admit','veto'].includes(arm)&&['control','observe'].includes(mode)&&root)
const baseline=open().cases['6-count'].withheld.observed
const edit=(s,anchor,code)=>{
  assert.equal(s.split(anchor).length,2,'ambiguous simulator hook')
  return s.replace(anchor,()=>code)
}
function configure(source){
  const log='sim.log.push(`  ✦ NUCLEATION: 🟡 Ferrimolybdite #'
  const push='this.crystals.push(crystal);'
  let s=edit(source,log,'if (sim.step !== 116 || c.crystal_id !== 46) '+log)
  s=edit(s,push,'if (!(this.step === 116 && crystal.crystal_id === 46)) '+push)
  assert.equal(sha(s),baseline.policy)
  if(arm==='veto'){
    s=edit(s,log,'if (sim.step !== 135 || c.crystal_id !== 50) '+log)
    s=edit(s,push,'if (!(this.step === 135 && crystal.crystal_id === 50)) '+push)
  }
  return s
}
function observe(s){
  const birth="const c = sim.nucleate('ferrimolybdite', pos, sigma_fmo);"
  s=edit(s,birth,birth+'\n            globalThis.__birth(sim,c,rng.state);')
  const run='for (let s = 0; s < steps; s++) {\n        sim.run_step();'
  return edit(s,run,run+'\n        if(sim.step>=117)globalThis.__frame(sim,rng.state);')
}
function crystal(sim,c){
  return {id:c.crystal_id,mineral:c.mineral,born:c.nucleation_step,
    cell:sim.wall_state.chemistryAddressForCrystal(c).vertexIndex,
    position:c.position,anchor:sha(JSON.stringify(c.wall_anchor)),
    active:!!c.active,buried:!!c._buried,dissolved:!!c.dissolved,length:c.c_length_mm,um:c.total_growth_um}
}
function fluid(sim){
  const grid=sim.wall_state.voxelGridFor(sim)
  const values=new Float64Array(grid.voxels.length*sim._fluidFieldNames.length)
  assert.equal(values.length,7680*49)
  let n=0
  for(const voxel of grid.voxels)for(const k of sim._fluidFieldNames)values[n++]=voxel.fluid[k]
  assert(values.every(Number.isFinite))
  return sha(Buffer.from(values.buffer))
}
const births=[],frames=[]
let policy,executed
try{
  globalThis.__birth=(sim,c,rng)=>{
    if(sim.step>=135)births.push({proposal:crystal(sim,c),rng,registered:sim.crystals.includes(c)})
  }
  globalThis.__frame=(sim,rng)=>{
    const frame={step:sim.step,rng,fluid:fluid(sim),crystals:sim.crystals.map(c=>crystal(sim,c))}
    if(arm==='admit'||sim.step<135)assert.deepEqual(frame,baseline.frames[sim.step-115])
    frames.push(frame)
  }
  const {api,origin}=await load(root,deps,s=>{
    const code=configure(s)
    policy=sha(code)
    const script=mode==='observe'?observe(code):code
    executed=sha(script)
    return script
  })
  const {sim,seed,scenario,shape_seed}=api._agentHeadlessRun('porphyry',{seed:42,steps:200})
  assert.deepEqual([sim.step,seed,scenario,shape_seed],[200,42,'porphyry',4])
  const source={...origin,scenario,shapeSeed:shape_seed}
  assert.deepEqual(source,baseline.origin)
  const crystals=sim.crystals.map(c=>crystal(sim,c))
  const summary={arm,policy,source,terminal:api.simulationStateFingerprint(sim),fluid:fluid(sim),
    inventory:hash(crystals),lengthMm:crystals.find(c=>c.id===38).length,
    after:crystals.filter(c=>c.born>=135).map(c=>[c.id,c.mineral,c.born,c.cell])}
  const result={summary,executed}
  if(mode==='observe'){
    assert.equal(frames.length,84)
    const counts={}
    for(const step of [139,140,157]){
      const eligible=frames[step-117].crystals.filter(c=>c.mineral==='ferrimolybdite'&&
        !c.buried&&!c.dissolved&&c.length>=1)
      counts[step]=step===157?[843,840].map(k=>eligible.filter(c=>c.cell===k).length):eligible.length
    }
    result.trace={births,counts,prefix:hash(frames.slice(0,18)),frames:hash(frames),
      lengths:frames.slice(18).map(f=>f.crystals.find(c=>c.id===38).length)}
  }
  mkdirSync(out,{recursive:true})
  writeFileSync(join(out,arm+'-'+mode+'.json'),JSON.stringify(result,null,2)+'\n')
  console.log(arm,mode,summary.lengthMm,summary.after,result.trace?.counts)
}catch(e){
  console.error(e.name,e.message.slice(0,420),e.stack?.split('\n').filter(s=>s.includes('at ')).slice(0,4).map(s=>s.slice(-120)))
  process.exitCode=1
}finally{
  delete globalThis.__frame
  delete globalThis.__birth
  globalThis.window?.close()
}
