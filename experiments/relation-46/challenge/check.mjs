// Standalone screening only. Never execute a submitted model.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const spec=JSON.parse(readFileSync(new URL('case.json',import.meta.url),'utf8'))
const length=x=>Number.isFinite(x)&&x>=0
const integer=x=>Number.isSafeInteger(x)&&x>=0
const fields=['mechanism','difference','firstDivergence','falsifier','replay']
const side=()=>({complete:false,births:[],frame157:[],end38Mm:null})
export function template(){
  return {schema:spec.schema,...Object.fromEntries(fields.map(k=>[k,''])),
    kept:side(),withheld:side(),predictedE:null}
}
export function screen(data){
  function need(ok,name){if(!ok)throw Error(name)}
  try{
    need(data?.schema===spec.schema,'schema')
    for(const k of fields)need(typeof data[k]==='string'&&data[k].trim(),k)
    for(const side of ['kept','withheld']){
      const r=data[side]
      need(r?.complete===true&&Array.isArray(r.births)&&Array.isArray(r.frame157),side+' incomplete')
      need(length(r.end38Mm),side+' end38Mm')
      const ids=new Set()
      for(const c of r.births){
        need(integer(c?.id)&&!ids.has(c.id)&&integer(c.born)&&c.born<=spec.endStep&&integer(c.cell),
          side+' invalid or duplicate birth')
        ids.add(c.id)
      }
      for(const subject of spec.subjects){
        const c=r.births.find(x=>x.id===subject.id)
        if(subject.id===46&&side==='withheld'){need(!c,'#46 still registered');continue}
        if(subject.id===50&&!c)continue
        need(c&&c.born===subject.born&&c.cell===subject.cell&&c.anchor===spec.anchor&&
          c.position===spec.position,side+' changed or missing #'+subject.id)
      }
      const seen=new Set()
      for(const c of r.frame157){
        const b=r.births.find(x=>x.id===c?.id)
        need(b&&b.born<=157&&!seen.has(c.id)&&c.cell===b.cell&&length(c.lengthMm)&&
          typeof c.buried==='boolean'&&typeof c.dissolved==='boolean',side+' invalid frame')
        seen.add(c.id)
      }
      need(r.births.every(x=>x.born>157||seen.has(x.id)),side+' truncated frame')
    }
    const count=cell=>data.withheld.frame157.filter(c=>c.cell===cell&&!c.buried&&!c.dissolved&&
      c.lengthMm>=spec.countRule.minimumMm).length
    const F=count(spec.history[2].cell)
    const D=Math.round(10*data.kept.frame157.find(c=>c.id===38).lengthMm)
    const E=count(spec.prospectiveCheck.cell)
    need(integer(data.predictedE)&&data.predictedE===E,'missing or inconsistent E prediction')
    const A=data.withheld.births.some(c=>c.id===50)
    const B=data.withheld.end38Mm<data.kept.end38Mm
    const mismatches=[]
    if(F!==spec.history[2].count)mismatches.push('F')
    if(D!==spec.history[3].tenthsMm)mismatches.push('D')
    const status=mismatches.length?'observation_mismatch':A===B?'agreement_preserved':'candidate_counterexample'
    return {status,mismatches,F,D,E,A,B,distinctMechanism:'requires_independent_review'}
  }catch(error){return {status:'invalid_or_incomplete',reason:error.message}}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const path=process.argv[2]
  if(path==='--template')console.log(JSON.stringify(template(),null,2))
  else{
    const result=screen(JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,'')))
    console.log(JSON.stringify(result,null,2))
    if(result.status!=='candidate_counterexample')process.exitCode=1
  }
}
