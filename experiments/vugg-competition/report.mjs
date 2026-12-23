import {readFileSync} from 'node:fs'
import {fixtures} from './cases.mjs'
import {pins,query,without} from './experiment.mjs'

const names={molybdenum:'Shared molybdenum',zinc:'Exhausted zinc',burial:'Buried growth'}
const cap=s=>s[0].toUpperCase()+s.slice(1)
const fmt=(x,digits=3)=>x===0?'0':x.toFixed(digits)
const pct=f=>Number((100*f).toFixed(2))+'%'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const details=(title,data)=>`<details><summary>${title}</summary><pre>${esc(JSON.stringify(data,null,2))}</pre></details>`

// The page chooses between complete precomputed answers. It never
// estimates counterfactual growth from the chart or rounded values.
export function questions(e,key){
  const spec=fixtures[key]
  const targets=[spec.focus,...spec.ids.filter(id=>id!==spec.focus)]
  return targets.flatMap(id=>spec.newborns.length?
    spec.newborns.filter(n=>n!==id).map(n=>without(e,key,id,n)):[query(e,key,id)])
}

function explanation(answer){
  const {actual:a,alternate:b,evidence,deltaUm}=answer
  if(!b){
    if(a.reason==='burial')return 'Vugg granted the whole request. Burial then reduced the layer to 12% of its requested thickness. The other greenockite, #8, kept its full layer.'
    return 'This crystal received its entire request and kept the full layer. Compare it with greenockite #17, where burial intervened after allocation.'
  }
  if(a.limitingSpecies==='Zn'){
    return `Without #${evidence.neighbor}, initiative rose by one point. ${answer.engineRngChanged?
      'The engine also drew from a different point in the random sequence and requested more growth. ':''}The cell contained no zinc in either run, so neither request produced a layer.`
  }
  if(a.mineral==='chalcopyrite')return 'Chalcopyrite needed copper, iron and sulfur. It could grow with no zinc. Its initiative changed in the rerun, while its layer stayed the same thickness.'
  if(deltaUm===0)return 'The smaller request already fit within the shared allocation. Withholding the new crystal freed molybdenum, but #44 had no unmet demand.'
  return 'Three ferrimolybdite crystals drew on one cell. Without the new crystal, #38 could grow its full layer. Its original request, initiative and starting fluid stayed the same.'
}

function plot(label,d,scale){
  const width=x=>100*x/scale+'%'
  return `<div class="lane"><div class="label"><span>${label}</span><strong>${fmt(d.acceptedUm)} µm</strong></div>
    <div class="ruler" aria-hidden="true"><div class="ask" style="width:${width(d.requestedUm)}"></div><div class="grown" style="width:${width(d.acceptedUm)}"></div></div>
    <div class="fine"><span>${fmt(d.requestedUm)} µm requested</span><span>${pct(d.grantedFraction)} granted</span></div></div>`
}

function chart(answer){
  const {actual:a,alternate:b,evidence,deltaUm}=answer
  const scale=Math.max(a.requestedUm,b?.requestedUm??0)
  const title=b?`#${a.id} without #${evidence.neighbor}`:'#'+a.id+' in the recorded run'
  const value=b?(deltaUm===0?'No change':'+'+fmt(deltaUm)+' µm'):fmt(a.acceptedUm)+' µm'
  return `<div class="comparison">
    <section class="finding"><p class="small">${a.mineral} · ${title}</p>
      <h2>${value}</h2><p>${explanation(answer)}</p></section>
    <section class="plot"><h3>Layer thickness</h3>
    ${plot('Recorded',a,scale)}
    ${b?plot('Without #'+evidence.neighbor,b,scale):'<p class="limit">This frozen MVT record covers the observed growth only. It has no paired rerun.</p>'}
    <div class="key"><span>Grew</span><span>Requested but absent</span></div></section>
  </div>`
}

function group(e,key,alt,id){
  const view=e[key]
  const rows=view.candidates.map(c=>{
    const paired=alt?.candidates.find(v=>v.crystalId===c.crystalId)
    return `<tr ${c.crystalId===id?'class="selected"':''}>
      <th scope="row">${cap(c.mineral)} <b>#${c.crystalId}</b></th>
      <td>${fmt(c.requestedUm)}</td><td>${pct(c.allocation.scaling)}</td><td>${fmt(c.acceptedUm)}</td>
      ${alt?`<td>${paired?fmt(paired.acceptedUm):'<em>Withheld</em>'}</td>`:''}</tr>`
  })
  return `<section><h3>The crystals in this cell</h3>
    <p class="caption">Thickness in µm. Grant is the share of each original request.</p>
    <table><thead><tr><th>Crystal</th><th>Asked</th><th>Grant</th><th>Grew</th>${alt?`<th>Without<br>#${alt.veto}</th>`:''}</tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    <p class="note">${{
      molybdenum:'All three grew on molybdenite #22. They shared a single initiative score, yet their different requests produced three different grant percentages.',
      zinc:'Both zinc users made positive requests. Vugg recorded a skip for each. A withheld crystal never entered that competition.',
      burial:'The two greenockites shared an initiative score. Only #17 was buried. Select #8 or #17 to inspect their shared cadmium supply.'
    }[key]}</p></section>`
}

function ledger(view,alt,key,species){
  const rows=[['Available','available'],['Requested','requested'],['Granted','granted'],
    ...(key==='molybdenum'?[['Returned by #22','returned']]:[]),['Debited','debited'],['Left after debits','afterDebits']]
  return `<section><h3>${species} in the broth</h3><p class="caption">Cell totals in mg/kg, rounded for display.</p>
    <table><thead><tr><th>Stage</th><th>Recorded</th>${alt?`<th>Without #${alt.veto}</th>`:''}</tr></thead>
    <tbody>${rows.map(([name,k])=>`<tr><th scope="row">${name}</th><td>${fmt(view.balances[species][k],5)}</td>
    ${alt?`<td>${fmt(alt.balances[species][k],5)}</td>`:''}</tr>`).join('')}</tbody></table>
    <p class="note">${{
      molybdenum:'After allocation, the host dissolved by 20 µm. That returned molybdenum arrived too late for this round of grants.',
      zinc:'A higher score could change priority. It could never supply the missing zinc.',
      burial:species==='Cd'?'Burial lowered the cadmium debit after Vugg had granted the full request.':'This crystal used its full grant. Compare the cadmium debit for the two greenockites.'
    }[key]}</p></section>`
}

function panel(e,key,answer,index){
  const view=e[key],id=answer.actual.id
  const alt=answer.alternate?e[key+'-without-'+answer.evidence.neighbor]:null
  const species=key==='burial'?answer.actual.amounts[0].species:fixtures[key].species
  return `<article id="${key}-${index}" ${index?'hidden':''}>
    ${chart(answer)}
    <div class="tables">${group(e,key,alt,id)}${ledger(view,alt,key,species)}</div>
    <aside><h3>How to read this result</h3>
    ${alt?`Both simulations share the same history up to the proposed birth of #${alt.veto}.
    In the rerun Vugg reserved the ID and made the proposal draws, then skipped registration.
    The surviving crystals went through the ordinary growth engine. Later random draws can differ.
    This comparison ends at step ${view.origin.steps}.`:
    'This record separates allocation from the growth that followed. Changing a neighbor would need another Vugg run.'}
    The records identify crystals sharing a chemistry cell. They do not establish contact between specific faces.</aside>
    ${details('Inspect the exact decision'+(alt?' and paired rerun':''),answer)}
    ${details('Inspect the '+species+' balance in mg/kg',{recorded:view.balances[species],withoutNeighbor:alt?.balances[species]})}
    </article>`
}

export function html(e){
  const style=readFileSync(new URL('viewer.css',import.meta.url),'utf8')
  const groups=Object.keys(fixtures)
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>What if one crystal never formed? · Causal Solid</title><style>${style}</style>
<body><main>
<header><div class="brand"><b>◈ &nbsp; Causal Solid</b><span>Vugg SIM 286 &nbsp; / &nbsp; Seed 42</span></div>
<h1>What if one crystal never formed?</h1>
<p>Compare a single step of growth with a second simulation that withheld one birth.</p></header>
<nav aria-label="Experiment">${groups.map((key,i)=>`<button data-target="${key}" aria-pressed="${i===0}"><span>0${i+1}</span> ${names[key]}</button>`).join('')}</nav>
${groups.map((key,i)=>{
    const v=e[key],answers=questions(e,key)
    return `<div class="fixture" id="${key}" ${i?'hidden':''}>
      <div class="tools"><div class="choices" role="group" aria-label="Crystal to follow">${answers.map((a,j)=>
        `<button data-target="${key}-${j}" aria-pressed="${j===0}">#${a.actual.id}${a.evidence?' without #'+a.evidence.neighbor:''}</button>`).join('')}</div>
        <span class="small">${v.origin.scenario} &nbsp; / &nbsp; Step ${v.origin.steps} &nbsp; / &nbsp; Cell ${v.address.vertexIndex}</span></div>
      <div aria-live="polite">${answers.map((a,j)=>panel(e,key,a,j)).join('')}</div>
      ${details('Inspect the recorded cell and contribution manifest',v)}
    </div>`
  }).join('')}
<footer>Model experiment &nbsp; · &nbsp; Growth in one step &nbsp; · &nbsp; Uncalibrated rates<br>Porphyry SHA-256 &nbsp; ${pins.bundle}<br>MVT packet SHA-256 &nbsp; ${e.burial.receipt}</footer>
</main>
<script>
for(const button of document.querySelectorAll('button')){
  button.addEventListener('click',()=>{
    for(const peer of button.parentElement.children){
      peer.setAttribute('aria-pressed',peer===button)
      document.getElementById(peer.dataset.target).hidden=peer!==button
    }
  })
}
</script></body></html>\n`
}
