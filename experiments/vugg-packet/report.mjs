import {query} from './adapter.mjs'

const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fmt=x=>x.toFixed(5)
const name=c=>c.mineral[0].toUpperCase()+c.mineral.slice(1)+' #'+c.crystalId
const raw=value=>'<pre>'+escape(JSON.stringify(value,null,2))+'</pre>'

export function html(view){
  const {origin,candidates,transport}=view
  const evidence=c=>query(view,c.crystalId)
  function row(c){
    const {score}=evidence(c)
    const ratio=100*c.acceptedUm/c.requestedUm
    return `<tr>
    <th scope="row">${name(c)}</th>
    <td data-label="Initiative">${fmt(score.finalInitiative)}</td>
    <td data-label="Requested µm">${fmt(c.requestedUm)}</td>
    <td data-label="Grant">${c.allocation.scaling*100}%</td>
    <td data-label="Grew µm">${fmt(c.acceptedUm)}</td>
    <td data-label="Grew / requested"><span class="bar"><span style="width:${ratio}%"></span></span>${ratio.toFixed(0)}%</td>
    </tr>`
  }
  function receipt(c){
    const {candidate,score}=evidence(c)
    const debits=c.debits.map(d=>`<tr><th scope="row">${d.reservoir}</th>
      <td>${c.allocation.allocated_per_species[d.reservoir]}</td>
      <td>${d.amount}</td></tr>`).join('')
    return `<details><summary>${name(c)} · zone ${c.zoneIndex}</summary>
      <p>Each amount is in mg/kg. A debit is the observed change in a reservoir during the formula budget.</p>
      <div class="scroll"><table><thead><tr><th>Reservoir</th><th>Allocated</th><th>Debited</th></tr></thead>
      <tbody>${debits}</tbody></table></div>
      <h3>Shared mineral score in this cell</h3>${raw(score)}
      <h3>Crystal record and pre-debit state</h3>${raw(candidate)}</details>`
  }
  const b=candidates.find(c=>c.crystalId===17)
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Four growth decisions · MVT 200</title>
  <style>
  *{box-sizing:border-box}
  body{background:#f7f4eb;color:#182f32;margin:0;font:16px/1.52 system-ui,sans-serif}
  main{max-width:980px;width:calc(100% - 36px);margin:32px auto}
  header,small{font:600 12px/1.5 monospace;text-transform:uppercase;letter-spacing:.08em}
  header{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #93a49f;padding-bottom:12px}
  h1,h2{font:normal 48px/1.1 Georgia,serif;letter-spacing:-.025em;margin:24px 0 14px}
  h2{font-size:29px}h3{font-size:16px}
  p{max-width:80ch;margin:8px 0 20px}
  .scroll{overflow:auto}table{width:100%;font-size:15px;white-space:nowrap;border-collapse:collapse;font-variant-numeric:tabular-nums}
  th,td{padding:11px 9px;text-align:right;border-bottom:1px solid #bac8bf}
  th:first-child{text-align:left}thead th{font-size:13px;background:#e5e9df}
  .bar{display:inline-block;width:84px;height:9px;background:#d4dace;margin-right:10px;text-align:left}
  .bar span{display:block;background:#177064;height:100%}
  tbody tr:nth-child(3) .bar span{background:#ffc276}
  .overview tr:nth-child(3){background:#163d40;color:white}
  small{display:block;margin:12px 0;color:#4f605b;text-transform:none;letter-spacing:.015em}
  details{border-bottom:1px solid #bac8bf;padding:13px 0;min-width:0}
  summary{cursor:pointer;font-weight:600}details[open] summary{margin-bottom:16px}
  pre{overflow:auto;background:#e8e9df;padding:12px;max-height:400px;font-size:13px}
  footer{margin:28px 0;font-size:14px;color:#405853}
  @media(max-width:680px){
    h1{font-size:36px}.overview thead{display:none}
    .overview,.overview tbody,.overview tr{display:block}
    .overview td,.overview th{display:flex;justify-content:space-between;padding:4px 10px;border:0}
    .overview tr{border-bottom:1px solid #bac8bf;padding:9px 0}
    .overview td:before{content:attr(data-label)}.bar{display:none}
    .overview th{font-size:19px}
  }
  </style><main><header><span>Causal Solid · read-only capture</span>
  <span>MVT · step ${origin.steps} · ${view.chemistryCell}</span></header>
  <h1>One cell, four growth decisions</h1>
  <p>Vugg granted all four requests in full. Greenockite #8 and #17 shared one initiative score. After allocation, the simulator applied a ${b.geometry.burialMultiplier} multiplier to buried crystal #17.</p>
  <div class="scroll"><table class="overview"><thead><tr><th>Crystal</th>
  <th>Initiative</th><th>Requested µm</th><th>Grant</th><th>Grew µm</th><th>Grew / requested</th>
  </tr></thead><tbody>${candidates.map(row).join('')}</tbody></table></div>
  <small>Thickness in µm. Display values are rounded. The receipts below retain the recorded numbers.</small>
  <h2>Where the difference shows up</h2>
  <p>For #17, the allocator reserved ${fmt(b.allocation.allocated_per_species.Cd)} mg/kg of cadmium.
  The growth budget debited ${fmt(b.debits.find(d=>d.reservoir==='Cd').amount)} mg/kg.
  Both greenockites read the same temperature and competition modifiers. Only #17 carried the burial flag.</p>
  ${candidates.map(receipt).join('')}
  <details><summary>Prior diffusion and chemistry cell</summary>
  <p>These are the readings on either side of step ${transport.step} diffusion. They describe the cell. No growth rate for a particular surface was recorded.</p>
  ${raw({address:view.address,transport,preAllocation:view.preAllocation})}</details>
  <details><summary>Contribution manifest</summary>${raw(view.manifest)}</details>
  <details><summary>Run identity and state fingerprints</summary>${raw({origin,preStep:view.preStep,terminal:view.terminal})}</details>
  <footer>SIM ${origin.simVersion} · seed ${origin.seed} · shape ${origin.shapeSeed} · ${view.parity} the unmodified run.
  This frozen record cannot predict what would have happened if #17 had been exposed.</footer></main></html>`
}
