// A contribution is recorded where Vugg used it. A reference to an
// already-scored mineral is not a second application of its components.
import assert from 'node:assert/strict'
import {hash} from '../four-node/plane.mjs'

const sources=['base','temperature','edge-of-gate','surface-energy','competition','cascade-ripple']

export function manifest(o){
  const entries=[]
  function add(id,scope,owner,stage,value){
    entries.push({id,scope,owner,stage,value,count:1,adapterApplications:0})
  }
  add('diffusion','voxel-grid','Vugg','previous-step/diffuse',o.transport.rate)
  add('transport/'+o.cell,'chemistry-cell',o.cell,'previous-step/voxel-observation',hash(o.transport))
  for(const score of o.scores){
    const mineral=score.mineral
    const terms=[{source:'base',value:score.baseInitiative},...score.modifiers]
    assert.deepEqual(terms.map(t=>t.source).sort(),sources.slice().sort(),'initiative terms')
    for(const {source,value} of terms){
      assert(Number.isFinite(value))
      const intrinsic=source==='surface-energy'||source==='cascade-ripple'
      add(mineral+'/'+source,intrinsic?'mineral':'mineral-in-cell',
        intrinsic?mineral:o.cell+'/'+mineral,'computeInitiative',value)
    }
  }
  // The score penalty and the shared-reservoir allocation are separate
  // operations, even though the simulator calls both "competition".
  add('allocation','chemistry-cell',o.cell,'computeGraduatedAllocations',hash(o.allocations))
  for(const r of o.returns??[]){
    add('crystal:'+r.id+'/return','crystal-in-cell',o.cell+'/crystal:'+r.id,'dissolution',hash(r))
  }
  for(const s of o.skips??[]){
    add('crystal:'+s.id+'/skip','crystal','crystal:'+s.id,'pass-2',hash(s))
  }
  for(const a of o.applications){
    const owner='crystal:'+a.id
    if(a.buried)add(owner+'/burial','crystal',owner,'post-allocation',a.burialMultiplier)
    add(owner+'/fill',a.fill.scope,a.fill.scope==='cavity'?'vug':o.cell,'fill-check',a.fill.multiplier)
    add(owner+'/budget','crystal-in-cell',o.cell+'/'+owner,'formula-budget',
      hash({capacity:a.capacity,debits:a.debits}))
  }
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length,'duplicate manifest ID')
  return entries
}

export function checkManifest(o,entries){
  const canonical=rows=>rows.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
  assert.deepEqual(canonical(entries),canonical(manifest(o)),'contribution multiset changed')
}
