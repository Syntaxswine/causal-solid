// Executable MVT-200 controls. The synthetic interventions remove whole
// coating owners, never individual triangles or selected Hilbert pieces.
import assert from 'node:assert/strict'
import {hash} from '../four-node/plane.mjs'
import {encode} from '../hilbert-volume/encode.mjs'
import {sub} from '../hilbert-volume/geometry.mjs'
import {faceId,scene} from '../surface-key/specimen.mjs'
import {intersect,penetrates} from '../surface-key/reference.mjs'
import {stock,why} from '../surface-key/pulse.mjs'
import {area,coating,survey} from './sites.mjs'
import {films,initial,one,pulse} from './pulse.mjs'
import {query} from './repairs.mjs'

const open='F022050',wall='F022567',galena='F070483'
const subset=(world,...ids)=>({...world,targets:world.targets.filter(t=>ids.includes(t.id))})

// Independent full-soup ray/triangle and separating-axis checks. The box
// rejection is conservative. No search bucket or clipped polygon is used.
function reference(data,world){
  const {site,crystal}=survey(subset(world,wall),[])[0]
  const dir=sub(site.faceFrame.point,world.seed)
  const bounds=[0,1,2].map(i=>{
    const a=[...crystal.base,...crystal.cap].map(p=>p[i])
    return [Math.min(...a),Math.max(...a)]
  })
  const hits=[],volume=[]
  for(const f of data.faces){
    if(data.parts[f.part].buried||faceId(f.face)===wall)continue
    const t=intersect(f.v,world.seed,dir)
    if(t<1)hits.push({owner:f.owner,face:faceId(f.face),fraction:t})
    if(bounds.some(([lo,hi],i)=>f.v.every(v=>v[i]<lo)||f.v.every(v=>v[i]>hi)))continue
    if(penetrates(f.v,crystal,2e-6))volume.push({owner:f.owner,face:faceId(f.face)})
  }
  hits.sort((a,b)=>a.fraction-b.fraction)
  assert.deepEqual(hits.map(h=>h.owner),[32,21,11,8])
  assert.equal(volume.length,20)
  assert(volume.every(h=>hits.some(g=>g.owner===h.owner)))
  return {triangles:data.faces.length,hits,volume}
}

function masks(world,proof,reverse,draw){
  const records=[],rows=[]
  for(let mask=0;mask<16;mask++){
    const shown=films.filter((_,i)=>mask&(1<<i)).sort()
    const absent=films.filter(id=>!shown.includes(id))
    const {record}=pulse(world,initial(world,one,absent),{reverse,draw})
    const {outcome,causal,counterfactual}=query(record,wall)
    const {blockers,firstObservedBlocker}=causal.access
    const closest=proof.hits.find(h=>shown.includes(coating(h.owner)))
    assert.equal(firstObservedBlocker,closest?.face??null)
    assert.deepEqual(blockers.map(b=>b.id),shown)
    for(const b of blockers){
      const faces=list=>list.filter(f=>f.owner===b.source).map(f=>f.face).sort()
      assert.deepEqual(b.evidence.path,faces(proof.hits))
      assert.deepEqual(b.evidence.volume,faces(proof.volume))
      assert.equal(b.removalAloneSufficient,shown.length===1)
      assert.equal(b.removalAloneWins,shown.length===1&&draw[1]===4)
    }
    const winner=mask||draw[1]===2?galena:wall
    assert.equal(record.outcome.winner,winner)
    assert.equal(outcome.admitted,!mask)
    assert.deepEqual(counterfactual.admission.sets,[shown])
    assert.deepEqual(counterfactual.allocation.sets,draw[1]===4?[shown]:[])
    assert.equal(record.counterfactual.worlds,2**shown.length)
    records.push(record)
    rows.push({mask,firstObservedBlocker,recipient:winner,blockers:shown,
      admission:counterfactual.admission.sets,allocation:counterfactual.allocation.sets})
  }
  // Reapply every repair to independently constructed physical worlds.
  // Compare all strict subsets, including alternate ways to win a race.
  for(const [mask,r] of records.entries())for(const answer of r.counterfactual.repairs){
    for(const goal of ['admission','allocation']){
      const sufficient=[]
      for(const [other,t] of records.entries()){
        if((mask&other)!==other)continue
        const e=t.outcome.outcomes.find(e=>e.site===answer.site)
        if(goal==='admission'?e.admitted:e.packet!==null)sufficient.push(mask^other)
      }
      const minimal=sufficient.filter(s=>!sufficient.some(x=>x!==s&&(x&s)===x))
      const expected=minimal.map(m=>films.filter((_,i)=>m&(1<<i)).sort())
      assert.deepEqual(answer[goal].sets,expected)
    }
  }
  return {rows,records}
}

function boundary(world){
  const pair=subset(world,open,galena)
  const run=controls=>pulse(pair,initial(pair),{draw:[1,2],controls})
  const equal=run({}),weighted=run({[open]:{barrier:1}})
  const [a,b]=equal.sites.map(s=>s.representation)
  for(const rep of [a,b]){
    assert.equal(rep.totalMeasure,area)
    assert.equal(rep.fragments.reduce((s,f)=>s+f.measure,0),area)
  }
  assert.equal(equal.record.outcome.winner,galena)
  assert.deepEqual(weighted.record.causes.map(e=>e.propensity),[4,5])
  assert.equal(weighted.record.outcome.winner,galena)
  return {fragments:[a.fragments.length,b.fragments.length],weights:weighted.record.causes.map(e=>e.propensity),
    rawShare:a.coverage/(a.coverage+b.coverage),naiveWinner:a.coverage>b.coverage?open:galena,
    canonicalWinner:equal.record.outcome.winner}
}

export function study(data){
  let proof,baseline,trace,detail
  const layouts={}
  for(const depth of [null,0,2]){
    const world=scene(data,depth===null?null:encode(data,depth).raw)
    proof??=reference(data,world)
    const pair=subset(world,wall,galena)
    const check=boundary(world)
    for(const reverse of [false,true]){
      const trials=[4,2].map(d=>masks(pair,proof,reverse,[1,d]))
      baseline??=trials
      assert.deepEqual(trials,baseline)
      const before=initial(world,{...stock,packets:['P1','P2']})
      const first=pulse(world,before,{reverse}),second=pulse(world,first.next,{reverse})
      const records=[first.record,second.record]
      trace??=records
      assert.deepEqual(records,trace)
      assert.deepEqual(records.map(e=>e.outcome.winner),[open,'G1/1'])
      assert.deepEqual(query(first.record,wall).counterfactual.allocation.sets,[])
      assert.equal(second.next.broth.packets.length,0)
      if(depth===2&&!reverse)detail={first,second,ancestry:why(second.next,'G2')}
    }
    layouts[world.layout]=check
  }
  assert.deepEqual(layouts.refined.fragments,[4,3])
  assert.deepEqual(Object.values(layouts).map(x=>x.naiveWinner),[open,galena,open])
  const evidence={source:data.sourceHash,proof,layouts,coatings:films,draws:[[1,4],[1,2]],
    casesPerDraw:baseline[0].rows.length*Object.keys(layouts).length*2,
    nested:baseline[0].rows.filter(r=>[0,1,3,7,15].includes(r.mask)),
    commitments:baseline.map(lane=>hash(lane.records)),sixProbeTrace:hash(trace),ancestry:detail.ancestry}
  return {evidence,lanes:baseline,detail}
}
