// Read only the authenticated SIM 286 panel. The planner receives
// projections of measurements, never execution hashes or count receipts.
import assert from 'node:assert/strict'
import {immutable,hash} from '../four-node/plane.mjs'
import {dims} from '../ripple-200/field.mjs'
import {open,pin,effect} from '../epistemic-46/experiment.mjs'
import {key,models,trial,sides} from '../epistemic-46/assumptions.mjs'

export const first=115,last=199
export const cells=dims[0]*dims[1]
export const floors=Object.freeze([0,0.5,1,2,5])
const names=models.map(key)
const sensorOrder=['cell','census','host','length']
const digestRows=rows=>hash(rows)
let archive
const cache=new Map()

function project(run,step,floor,targets){
  const frame=run.frames[step-first]
  assert.equal(frame.step,step)
  const local=new Map(),length=new Map()
  let census=0
  for(const c of frame.crystals){
    if(targets.has(c.id)){
      assert(Number.isFinite(c.length))
      length.set(c.id,Math.round(10*c.length)) // Integer tenths of a millimeter.
    }
    if(c.mineral!=='ferrimolybdite'||c.dissolved||c.buried||c.length<floor)continue
    assert(Number.isInteger(c.cell)&&c.cell>=0&&c.cell<cells)
    local.set(c.cell,(local.get(c.cell)??0)+1)
    census++
  }
  assert.equal(length.size,targets.size)
  const host=run.enclosures.find(e=>e.guest_crystal_id===10&&e.step<=step)?.host_crystal_id
  return {local,census,length,host:host??'none'}
}

// At a given time, cells absent from every complete census are all zero.
// Collapse these constants without enumerating thousands of identical rows.
// Every nonconstant candidate and every matched-draw cross-check is retained.
export function panel(floor=0){
  assert(floors.includes(floor),'unsupported count detection floor')
  if(cache.has(floor))return cache.get(floor)
  archive??=open()
  const pairs=names.map(k=>archive.cases[k])
  const initial=pairs[0].kept.observed.frames[0]
  const targets=new Set(initial.crystals.map(c=>c.id))
  assert.equal(targets.size,45)
  const hypotheses=models.map(m=>{
    const book=trial(m.limit,m.countBuried)
    const direction=effect(archive,book,38,200).direction
    assert.equal(effect(archive,book,38,200,'aligned').direction,direction)
    return {id:key(m),limit:m.limit,buried:m.countBuried,direction}
  })
  const rows=[]
  let total=0,constants=0
  for(const side of sides)for(let step=first;step<=last;step++){
    const projectSide=name=>pairs.map(p=>project(p[name].observed,step,floor,targets))
    const base=projectSide(side)
    const matched=side==='kept'?base:projectSide('aligned')
    const occupied=new Set([...base,...matched].flatMap(r=>[...r.local.keys()]))
    total+=cells+targets.size+2
    constants+=cells-occupied.size
    function add(kind,subject,read){
      const values=base.map(read)
      if(new Set(values).size===1){constants++;return}
      const control=matched.map(read)
      const stable=values.every((v,i)=>v===control[i])
      const id=[side,step,kind,subject].join('/')
      rows.push({id,side,step,kind,subject,values,stable,...(stable?{}:{control})})
    }
    for(const cell of [...occupied].sort((a,b)=>a-b))add('cell',cell,r=>r.local.get(cell)??0)
    add('census','all',r=>r.census)
    add('host',10,r=>r.host)
    for(const id of targets)add('length',id,r=>r.length.get(id))
  }
  assert.equal(constants+rows.length,total)
  const spec={schema:'measurement-46/1',source:pin,floor,first,last,cells,targets:[...targets],sensorOrder,
    hypotheses,total,constants}
  // Keep the observation namespace stable for the original transcripts.
  // These projections of the pinned source are for explaining outcomes,
  // never for scoring a measurement or reading the hidden source label.
  const {scenario,seed,shapeSeed,simVersion,commit}=pairs[0].kept.observed.origin
  const scope={scenario,seed,shapeSeed,simVersion,commit,source:pin,
    boundary:'Only these six candidates at one seed. No geological calibration.'}
  const effects=Object.fromEntries(models.map(m=>{
    const {kept,without,deltaMm,direction}=effect(archive,trial(m.limit,m.countBuried),38,200)
    return [key(m),{keptMm:kept,withoutMm:without,deltaMm,direction}]
  }))
  const result=immutable({...spec,rows,scope,effects,id:hash({spec,predictions:digestRows(rows)})})
  cache.set(floor,result)
  return result
}

// An upper bound independent of the menu of instruments. Compare the
// entire retained observational record on each side, excluding the rules,
// causal diagnostics, RNG states and all script, trace and model IDs.
export function histories(side){
  assert(sides.includes(side))
  archive??=open()
  const groups=new Map()
  for(const name of names){
    const r=archive.cases[name][side].observed
    const fingerprint=hash({frames:r.frames.map(({step,crystals,fluid})=>({step,crystals,fluid})),
      enclosures:r.enclosures})
    if(!groups.has(fingerprint))groups.set(fingerprint,[])
    groups.get(fingerprint).push(name)
  }
  return [...groups.values()]
}
