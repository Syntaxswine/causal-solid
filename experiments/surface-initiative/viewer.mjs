import {query} from './repairs.mjs'

// The browser selects among previously computed records. It never decides
// eligibility, weights, allocation or repairs.
export function html(evidence,lanes){
  const rows=lanes.map(l=>l.records.map(r=>query(r,'F022567')))
  const {proof:{hits},coatings}=evidence
  const data=JSON.stringify({hits,coatings,rows}).replaceAll('<','\\u003c')
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Four coatings · Causal Solid</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--ink:#f1f0e4;--pale:#a5bbbe;--line:#36474b;--gold:#f7c268;--mint:#86decf}
body{background:#101c20;color:var(--ink);font:16px/1.5 system-ui,sans-serif;margin:0}
main{width:min(100% - 40px,1000px);margin:32px auto}
header,.between,nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header{border-bottom:1px solid var(--line);padding-bottom:13px}
small,label,h2,header{font:600 12px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.1em}
h1,h3{font:400 clamp(34px,4.5vw,54px)/1.08 Georgia,serif;letter-spacing:-.03em;margin:23px 0 12px}
h3{font-size:28px;margin:6px 0 8px}h2{margin:0;color:var(--pale)}
p{margin:5px 0;color:var(--pale)}.mint,header{color:var(--mint)}
button{cursor:pointer;color:var(--ink);font:inherit;border:1px solid #4a5a5d;background:none;border-radius:6px;padding:6px 12px}
button:hover{border-color:var(--ink)}button:focus-visible{outline:3px solid var(--mint);outline-offset:3px}
nav button[aria-pressed=true]{background:var(--ink);color:#142327}
.panel{padding:20px 24px;background:#19292e;border:1px solid var(--line);border-radius:12px;margin:22px 0 16px}
.layers{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
.layers button{font:600 22px Georgia,serif;text-align:left;border-radius:7px;position:relative;padding:10px 12px;color:var(--pale)}
.layers small{font-size:11px;float:right;line-height:26px}
.layers button[aria-pressed=true]{color:var(--gold);background:#392f21;border-color:#936c39}
svg{display:block;width:100%;height:auto;margin-top:4px}
.info{font-size:14px}
.stats{display:grid;grid-template-columns:1fr 1fr 1.35fr;gap:25px;margin:24px 0 0;padding-top:18px;border-top:1px solid var(--line)}
section p{font-size:15px}.foot{border-top:1px solid var(--line);margin-top:24px;padding-top:13px;font-size:14px}
details{margin:13px 0;color:var(--pale)}summary{cursor:pointer}pre{font-size:12px;overflow:auto;max-height:370px}
@media(max-width:680px){
main{width:calc(100% - 28px);margin:18px auto}.panel{padding:14px}header{font-size:10px}
.stats{grid-template-columns:1fr;gap:16px}.layers{gap:6px}.layers button{font-size:19px;padding:8px 4px;text-align:center}
.layers small{display:block;float:none;font-size:10px;line-height:18px}
button{font-size:14px}h3{font-size:25px}.info{font-size:13px}nav{gap:7px}
}
</style>
<main>
<header><span>Causal Solid &nbsp; / &nbsp; MVT–200</span><span>01 packet &nbsp; · &nbsp; 02 sites</span></header>
<h1>What kept the wall from growing?</h1>
<p>One PbS packet can land on the wall or on galena #5. Toggle a greenockite coating to remove it or put it back.</p>
<div class="panel">
<div class="between"><h2>Coating owners along the path</h2><button id="all">Restore all</button></div>
<div class="layers" id="layers"></div>
<svg viewBox="0 0 800 100" role="img" aria-label="Schematic from fluid on the left to wall on the right. Solid line shows access to the first obstruction.">
<defs><pattern id="rock" width="7" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L7 0" stroke="#9aafb1"/></pattern></defs>
<path d="M774 6H800V94H774" fill="url(#rock)" stroke="#bdcdcd" stroke-width="2"/>
<path d="M26 50H774" stroke="#9aafb1" stroke-width="2" stroke-dasharray="5 7"/>
<path id="beam" stroke="#86decf" stroke-width="4"/><circle cx="24" cy="50" r="9" fill="#86decf"/>
<g id="cuts"></g>
</svg>
<div class="between"><small class="mint">Broth →</small><small>Wall · F022567</small></div>
<p id="hits" class="info"></p>
</div>
<nav><div><button id="nearest">Remove nearest</button> <button id="clear">Clear path</button></div>
<div><label>Draw &nbsp;</label><button id="quarter">25%</button> <button id="half">50%</button></div></nav>
<div class="stats" aria-live="polite">
<section><h2>Wall admission</h2><h3 id="admit"></h3><p id="why"></p></section>
<section><h2>Packet P1</h2><h3 class="mint" id="winner"></h3><p id="allocation"></p></section>
<section><h2>What would let the wall win?</h2><h3 id="repair"></h3><p id="next"></p></section>
</div>
<p class="foot">The diagram shows contact order schematically. All four coatings together reproduce the original specimen. Other combinations are controlled removals. At equal weights the wall owns [0%, 50%) and galena owns [50%, 100%). These are synthetic rules on frozen display geometry.</p>
<details><summary>Inspect this wall encounter</summary><pre id="json"></pre></details>
</main>
<script>
const {hits,coatings,rows}=${data}
let mask=15,lane=0
const by=id=>document.getElementById(id),put=(id,s)=>by(id).textContent=s
const bits=hits.map(h=>1<<coatings.indexOf('coating:'+h.owner))
const buttons=hits.map((h,i)=>{
  const b=document.createElement('button')
  b.setAttribute('aria-label','Coating '+h.owner)
  b.onclick=()=>{mask^=bits[i];render()}
  by('layers').append(b)
  return b
})
function render(){
  const q=rows[lane][mask], {firstObservedBlocker:first,blockers}=q.causal.access
  const n=blockers.length, firstIndex=hits.findIndex(h=>h.face===first)
  const x=i=>95+203*i
  by('beam').setAttribute('d','M24 50H'+(first?x(firstIndex):774))
  by('cuts').innerHTML=hits.map((h,i)=>{
    const on=!!(mask&bits[i]),b=buttons[i]
    b.setAttribute('aria-pressed',on)
    b.innerHTML='#'+h.owner+'<small>'+(on?'on':'off')+'</small>'
    return '<path d="M'+x(i)+' 7l-5 22 5 21 -6 24 4 19" fill="none" stroke="'+(on?'#f7c268':'#486064')+'" stroke-width="'+(on?10:2)+'"/>'
  }).join('')
  by('quarter').setAttribute('aria-pressed',lane===0)
  by('half').setAttribute('aria-pressed',lane===1)
  by('nearest').disabled=!first
  put('hits',first?'First hit on '+first+' · '+blockers.reduce((s,b)=>s+b.evidence.volume.length,0)+' faces also intersect the proposed cube.':'The path and proposed cube are clear.')
  put('admit',q.outcome.admitted?'Admitted':n+' blocker'+(n===1?'':'s'))
  put('why',n?'Every remaining coating can stop growth on its own.':'The square footprint is fully supported.')
  put('winner',q.outcome.packet?'Wall':'Galena #5')
  put('allocation',n?'Only galena can bid.':lane?'The exact boundary belongs to galena.':'Both sites bid equally. The draw falls in the wall interval.')
  const repair=q.counterfactual.allocation.sets[0]
  put('repair',!repair?'No coating edit':repair.length?'Remove '+repair.length+' coating'+(repair.length===1?'':'s'):'Already won')
  put('next',!repair?'Even a clear wall loses this draw. Try 25%.':repair.length?'All must go to admit the wall. This draw then awards it P1.':'Restore a coating to see the blocker receipt.')
  put('json',JSON.stringify(q,null,2))
}
by('nearest').onclick=()=>{mask&=~bits.find(b=>mask&b);render()}
by('clear').onclick=()=>{mask=0;render()}
by('all').onclick=()=>{mask=15;render()}
by('quarter').onclick=()=>{lane=0;render()}
by('half').onclick=()=>{lane=1;render()}
render()
</script></html>`
}
