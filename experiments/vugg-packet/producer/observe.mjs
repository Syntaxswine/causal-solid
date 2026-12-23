// Passive taps in a private, hash-checked copy of the shipping bundle.
// Positions refer to the LF-normalized inline script at 1b8a9df. Every
// tap checks a source anchor. No engine is called again for testimony.
import assert from 'node:assert/strict'

export const address={vertexIndex:1041,ringIdx:8,cellIdx:81}
export const ids=[5,8,17,86]
const mvt={address,ids,step:200}
const copy=x=>JSON.parse(JSON.stringify(x))
const finite=x=>{assert(Number.isFinite(x));return x}

export function observer({address,ids,step,trackReturns=false}=mvt){
  const cell='cell:'+address.vertexIndex
  let priorFluid,localFluid,subject
  const scores=[],applications=[],dry=[]
  const data={cell,address,transport:{},scores,dry,applications}
  if(trackReturns)data.returns=[]
  function tap(stage,...args){
    const [a,b,c,d,e,f]=args
    switch(stage){
      case 'beforeDiffusion':
      case 'afterDiffusion':{
        const fluid=a.boundaryVoxel(address.ringIdx,address.cellIdx).fluid
        priorFluid=fluid
        data.transport[stage]=c(fluid)
        data.transport.rate=b
        data.transport.step=step-1
        break
      }
      case 'start':
        data.preStep=a
        break
      case 'candidate':
        assert.deepEqual(b,address)
        if(!localFluid)localFluid=c
        assert.equal(localFluid,c)
        dry.push({id:a.crystal_id,mineral:a.mineral,sigma:finite(d),
          localTemperature:finite(e),engineThicknessUm:finite(f.thickness_um)})
        break
      case 'score':
        scores.push(copy(a))
        break
      case 'allocate':
        assert.equal(b,localFluid)
        data.preAllocation={fingerprint:a,localFluid:c,activeMinerals:copy(d),
          sameVoxelAsDiffusion:b===priorFluid}
        data.runs=copy(e)
        data.timeScale=f
        break
      case 'allocations':
        data.allocations=copy([...a.values()])
        break
      case 'pass2':
        if(b===null&&ids.includes(a.crystal_id)){
          (data.skips??=[]).push({id:a.crystal_id,mineral:a.mineral,step,
            storedZone:b,priorZones:a.zones.length})
        }
        break
      case 'burial':
        assert(!subject,'previous candidate did not commit')
        if(!ids.includes(a.crystal_id))break
        subject={id:a.crystal_id,mineral:a.mineral,beforeBurialUm:b.thickness_um,
          buried:Boolean(a._buried),burialMultiplier:a._buried?c:null,capacity:[],debits:[]}
        applications.push(subject)
        break
      case 'afterBurial':
        if(subject)subject.afterBurialUm=a.thickness_um
        break
      case 'fill':
        if(subject)subject.fill={scope:a?'chemistry-cell':'cavity',fraction:b,multiplier:c}
        break
      case 'budget':
        if(trackReturns&&b?.vertexIndex===address.vertexIndex&&f.thickness_um<0){
          assert.equal(c,localFluid)
          assert.equal(applications.length,0,'return after an application')
          data.returns.push({id:a.crystal_id,mineral:a.mineral,before:e(c)})
        }
        if(!subject)break
        assert.equal(a.crystal_id,subject.id)
        assert.deepEqual(b,address)
        assert.equal(c,localFluid)
        subject.preBudget={fingerprint:d(),fluid:e(c),requestedThicknessUm:f.thickness_um}
        break
      case 'returned':
        if(b?.vertexIndex!==address.vertexIndex||e.thickness_um>=0)break
        assert.equal(c,localFluid)
        assert.equal(data.returns.at(-1).id,a.crystal_id)
        Object.assign(data.returns.at(-1),{after:d(c),thicknessUm:e.thickness_um,
          inventory:copy(e._returned_budget_inventory)})
        break
      case 'closing':
        assert.equal(a.boundaryVoxel(address.ringIdx,address.cellIdx).fluid,localFluid)
        data.beforeNextDiffusion=b(localFluid)
        break
      case 'capacity':
        if(subject){assert.equal(subject.id,b);subject.capacity.push(copy(a))}
        break
      case 'debit':
        if(subject){assert.equal(subject.id,b);subject.debits.push(copy(a))}
        break
      case 'commit':
        if(!subject)break
        assert.equal(a.crystal_id,subject.id)
        assert.equal(a.zones.at(-1),b)
        subject.produced=zoneReceipt(a,step)
        subject=null
        break
    }
  }
  const instrument=source=>{
    const lines=source.split('\n')
    function insert(line,anchor,statement,after=false){
      const s=lines[line-1]
      assert(s.trim().startsWith(anchor),'unexpected shipped code on line '+line)
      lines[line-1]=after?s+'\n'+statement:statement+'\n'+s
    }
    const cellOnly=`if(this.step===${step} && cellKey==='${cell}') globalThis.__mvtTap`
    const lastStep=`if(this.step===${step}) globalThis.__mvtTap`
    const diff=`if(this.step===${step-1}) globalThis.__mvtTap`
    insert(74575,'grid.diffuse(rate,',diff+"('beforeDiffusion',grid,rate,_simulationFluidProjection);")
    insert(74576,'}',diff+"('afterDiffusion',grid,rate,_simulationFluidProjection);")
    insert(121617,'sim.run_step();',`if(s===${step-1}) globalThis.__mvtTap('start',simulationStateFingerprint(sim));`)
    insert(72772,'cellGroups.get(cellKey).items.push(',cellOnly+
      "('candidate',crystal,chemistry,cellFluid,sigma,localTemperature,dryZone);")
    insert(72801,'initiativeByMineral[mineral] =',cellOnly+"('score',r);")
    insert(72832,'const allocs = computeGraduatedAllocations',cellOnly+
      "('allocate',simulationStateFingerprint(this),group.fluid,_simulationFluidProjection(group.fluid),activeMinerals,runs,timeScale);")
    insert(72833,'for (const it of items)',cellOnly+"('allocations',allocs);")
    insert(69724,'zone = this._graduatedZones.get(',lastStep+"('pass2',crystal,zone);",true)
    insert(69777,'if (crystal._buried)',lastStep+"('burial',crystal,zone,O3_BURY_GROWTH_MULT);")
    insert(69778,'zone.thickness_um *= O3_BURY_GROWTH_MULT;',lastStep+"('afterBurial',zone);",true)
    insert(69879,'let dampenerFill = currentFill;', 'let __mvtLocalFill = false;')
    insert(69883,'dampenerFill = localFill;', 'if(localFill>0) __mvtLocalFill=true;',true)
    insert(69886,'if (dampener < 1.0)',lastStep+"('fill',__mvtLocalFill,dampenerFill,dampener);")
    insert(72603,'const depleted = applyStoichiometricGrowthBudget',lastStep+
      "('budget',crystal,chemistry,this.conditions.fluid,()=>simulationStateFingerprint(this),_simulationFluidProjection,zone);")
    if(trackReturns){
      insert(72604,'finalizeAragoniteSrPartitionReceipt',lastStep+
        "('returned',crystal,chemistry,this.conditions.fluid,_simulationFluidProjection,zone);")
      insert(74574,'if (grid && typeof grid.diffuse',lastStep+"('closing',grid,_simulationFluidProjection);")
    }
    insert(16028,'if (supported < acceptedThickness)',"globalThis.__mvtTap('capacity',"+
      "{species,reservoir,coefficient:stoich[species],available,demandPerUm,supportedUm:supported},crystal.crystal_id);")
    insert(16076,'bookedInventoryPerUm[reservoir]',"globalThis.__mvtTap('debit',"+
      "{reservoir,before:previous,after:remaining,amount:previous-remaining},crystal.crystal_id);")
    insert(69981,'crystal.add_zone(zone, extentMult);',lastStep+"('commit',crystal,zone);",true)
    globalThis.__mvtTap=tap
    return lines.join('\n')
  }
  return {instrument,data}
}

// Independently readable from the ordinary, untouched completed run.
export function zoneReceipt(crystal,step=200){
  const z=crystal.zones.at(-1)
  assert.equal(z.step,step)
  assert(z.thickness_um>0&&z.competition_allocation)
  return copy({id:crystal.crystal_id,mineral:crystal.mineral,zoneIndex:crystal.zones.length-1,
    step:z.step,verdict:'zone_appended',acceptedUm:z.thickness_um,
    inventoryPerUm:z._budget_inventory_per_um,allocation:z.competition_allocation,
    budgetCap:z._stoichiometric_budget_cap??null})
}
