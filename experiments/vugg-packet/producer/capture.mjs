// Run once per process with Node 24.15.0, using a trusted external Vugg
// checkout and its jsdom installation. JSON goes only to stdout.
import assert from 'node:assert/strict'
import {load} from './source.mjs'
import {ids,observer,zoneReceipt} from './observe.mjs'

const [mode,root,deps]=process.argv.slice(2)
assert(['control','observe'].includes(mode)&&root,'expected control|observe VUGG_ROOT [DEPENDENCY_ROOT]')
console.log=console.info=console.error
try {
  const {instrument,data}=observer()
  const {api,origin}=await load(root,deps,mode==='observe'?instrument:undefined)
  const {sim,shape_seed,seed}=api._agentHeadlessRun(origin.scenario,{seed:origin.seed,steps:origin.steps})
  assert.equal(shape_seed,origin.shapeSeed)
  assert.equal(seed,origin.seed)
  assert.equal(sim.step,origin.steps)
  const terminal=api.simulationStateFingerprint(sim)
  const production=ids.map(id=>zoneReceipt(sim.crystals.find(c=>c.crystal_id===id)))
  const result={origin,terminal,production}
  if(mode==='observe'){
    assert.deepEqual(data.applications.map(a=>a.produced),production)
    assert.deepEqual(data.dry.map(a=>a.id),ids)
    assert(data.preStep&&data.preAllocation&&data.transport.afterDiffusion)
    result.observation=data
  }
  process.stdout.write(JSON.stringify(result,null,2)+'\n')
} catch(error){
  // Avoid dumping an entire embedded script as a stack-frame URL.
  console.error(error.name,error.message.slice(0,400),error.stack?.split('\n').filter(s=>s.includes('at ')).slice(0,5).map(s=>s.slice(-120)))
  process.exitCode=1
} finally {
  delete globalThis.__mvtTap
  globalThis.window?.close()
}
