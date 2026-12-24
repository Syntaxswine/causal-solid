// Inlined for the self-contained reader. Only the engine sees the
// prediction matrix. A click supplies exactly one public reading.
const el=id=>document.getElementById(id)
const put=(id,s)=>{el(id).textContent=s}
const list=ids=>ids.length?ids.join(', '):'None'
const units=n=>n+' unit'+(n===1?'':'s')
const questions={model:'Identify the model',direction:'Predict the effect on #38',limit:'Identify the slot limit'}
const presets=[
  ['Same step',{},'Try B first and choose 5 / 6. Then restart and try A before B.'],
  ['Wait one step',{deadline:140},'Advance one step and compare the new pair of counts with the step-139 readings.'],
  ['Keep both intact',{deadline:157,budget:5,sections:false},'Wait twice. The length at 157 decides which cell to inspect, if any.'],
  ['Necessary cut',{goal:'limit',budget:14},'Only the slot limit is required. Try 5 / 6 to see which question it costs.'],
  ['Separate cuts',{control:'separate',budget:14},'Count the specimen without #46 first. Compare a reading of 6 with a reading of 5 or 7.'],
  ['Read-only control',{control:'preserve'},'Same prices and readings, but both specimens survive a count. Try B before A again.']
]
const defaults={goal:'model',budget:16,deadline:139,sections:true,control:'section'}
let selected=0,prior=[],receipts=[],s,q,d,r,focusId
const slot=id=>s.slots.find(t=>t.id===id)
const name=id=>id==='wait'?'Wait':id
const isLength=id=>id!=='wait'&&slot(id).components[0].rule.quantity==='c-axis length'
const reading=(id,v)=>id==='wait'?'Wait':isLength(id)?(v[0]/10).toFixed(1)+' mm':v.join(' / ')
const delta=n=>(n<0?'−':'+')+Math.abs(n).toFixed(3)+' mm'
function preset(i){
  selected=i
  for(const [id,value] of Object.entries({...defaults,...presets[i][1]}))el(id).value=String(value)
  restart()
}
function restart(){
  prior=[]
  receipts=[]
  s=inputs.schedules.find(c=>c.control===el('control').value)
  q=futurePlanner(s)
  d={goal:el('goal').value,budget:el('budget').value===''?null:Number(el('budget').value),
    deadline:+el('deadline').value,sections:el('sections').value==='true'}
  refresh()
}
function sample(side,title){
  const gone=r.state[side].condition==='consumed'
  const fill=gone?'#ffc58f':'#9fddd0'
  const path=gone?'<path d="M5 21 24 10 31 14 24 24 27 28 5 35ZM51 19 39 12 33 23 37 30 18 38 29 48 51 37ZM7 43 13 40 17 47Z"/>':
    '<path d="M3 16 28 2 53 16 53 44 28 58 3 44ZM3 16 28 30 53 16M28 30V58"/><path fill="'+fill+'" opacity=".3" d="M3 16 28 30V58L3 44Z"/><path d="M13 19V9L23 4 33 9V19L23 25ZM13 9 23 15 33 9M23 15V25" fill="#1b4345"/>'
  return '<div class="sample"><svg viewBox="0 0 56 60" stroke="'+fill+'" stroke-width="1.6" fill="none" aria-hidden="true">'+path+
    '</svg><div><b>'+title+'</b><small class="'+(gone?'gone':'')+'">'+(gone?'Consumed':'Intact')+'</small></div></div>'
}
function save(receipt){
  q.verify(receipt)
  const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url
  a.download='order-'+s.control+'-'+receipt.context.state.step+'-'+receipt.action.id+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function act(c,value){
  receipts.push(q.receipt(d,prior,c.id))
  prior.push({id:c.id,value})
  refresh()
}
function refresh(){
  r=q.plan(d,prior)
  focusId=r.recommended??r.choices?.[0]?.id
  el('undo').disabled=!prior.length
  for(const [i,b] of [...el('presets').children].entries())b.setAttribute('aria-pressed',i===selected)
  put('brief',questions[d.goal]+' by step '+d.deadline+' · '+(d.budget===null?'Unlimited budget':units(d.budget)))
  put('moment','Step '+r.state.step)
  put('spent',r.state.spent+' spent · '+r.models.length+' model'+(r.models.length===1?'':'s'))
  el('samples').innerHTML=sample('kept','With #46')+sample('withheld','Without #46')
  el('trail').replaceChildren()
  for(const [i,e] of prior.entries()){
    const b=document.createElement('button')
    b.textContent=(i+1)+'. '+(e.id==='wait'?'Wait to '+receipts[i].action.after.step:e.id+' · '+reading(e.id,e.value))+' ↓'
    b.title='Download this earlier decision'
    b.onclick=()=>save(receipts[i])
    el('trail').append(b)
  }
  put('advice',r.recommended?'Recommended · '+name(r.recommended):r.status==='resolved'?'Goal reached':'No guaranteed route')
  put('tip',prior.length?'Select an earlier action above to save its receipt. Undo returns to the previous decision.':
    selected<0?'Select an action to inspect it. Choose a reading to apply it.':presets[selected][2])
  el('buttons').replaceChildren()
  for(const c of r.choices??[]){
    const b=document.createElement('button')
    const sym=c.id==='wait'?'→':c.id
    const label=c.id==='wait'?'Wait to step '+c.after.step:slot(c.id).label
    const sub=c.id==='wait'?'Advance live specimens':c.split.length+' pair'+(c.split.length===1?'':'s')+' split · '+
      (slot(c.id).components.some(k=>k.consumes)?'Destructive':'Preserves')
    b.dataset.id=c.id
    b.innerHTML='<span class="key">'+sym+'</span><span><b>'+label+'</b><small>'+sub+'</small></span><span class="cost">'+units(c.price)+'</span>'
    b.onclick=()=>{focusId=c.id;render()}
    el('buttons').append(b)
  }
  render()
}
function message(text,danger=false){
  el('warning').innerHTML='<div class="flag'+(danger?' risk':'')+'">'+text+'</div>'
}
function finish(){
  const ok=r.status==='resolved'
  put('meta',ok?'Question settled':'No feasible measurement')
  put('title',ok?(d.goal==='limit'?'Limit of '+r.answer+' crystals':d.goal==='direction'?'#38 finishes '+r.answer:r.answer):'The models still disagree.')
  put('description','Predicted change in #38 at step 200 without #46, compared with the original uncut history.')
  if(r.before.unreachable.length)message('Permanently out of reach in this schedule · '+list(r.before.unreachable)+'. No larger budget recovers that comparison.',true)
  else if(!ok)message('The specimens still contain evidence. Try a different deadline, budget or procedure.',true)
  else message('The remaining models agree on the selected question.')
  el('responses').innerHTML=r.models.map(id=>{
    const n=s.effects[id].deltaMm
    return '<div class="prediction"><span>'+id+'</span><b class="'+(n<0?'neg':'')+'">'+delta(n)+'</b></div>'
  }).join('')
}
function preview(c){
  const id=c.id
  const waits=id==='wait',test=slot(id)
  const lost=c.outcomes.filter(o=>o.lost.length)
  put('meta',(id===r.recommended?'Recommended':'Alternative')+' · '+name(id)+' · '+units(c.price))
  put('title',waits?'Wait until step '+c.after.step:test.label)
  const task=waits?'No evidence arrives while waiting. Earlier appointments close.':isLength(id)?
    'Measure the c-axis to 0.1 mm. Select a length to follow that branch.':
    (test.components.length===2?'Read the counts in order, with #46 first and without #46 second. ':'Choose an observed count. ')+
    'Count exposed ferrimolybdites at least 1 mm long.'
  put('description',task)
  if(lost.length){
    const o=lost[0]
    message('<b>'+reading(id,o.value)+' would erase a distinction.</b> '+o.lost[0].predictions.map(p=>p.model+' predicts '+delta(p.deltaMm)).join(' and ')+
      ' for #38. '+(c.best?'This still answers the chosen question.':'No later measurement can separate them.')+
      ' Tests that could tell them apart · '+list(o.lost[0].lastWitnesses)+'.',true)
  }else if(!c.best)message('This opening cannot guarantee an answer within the current limits. You can still explore its outcomes.',true)
  else message('This route answers every branch by step <b>'+c.best.finish+'</b> for at most <b>'+units(c.best.worstCost)+'</b> in total.'+
    (c.best.ends.every(e=>e.score[1]===0)?' Both specimens survive.':''))
  if(waits){
    const b=document.createElement('button')
    b.id='advance'
    b.textContent='Advance to '+c.after.step+' →'
    b.onclick=()=>act(c,null)
    el('responses').append(b)
    return
  }
  el('responses').innerHTML='<div class="heads"><span>Reading</span><span>Still possible</span><span>Next</span><span></span></div>'
  for(const [i,o] of c.outcomes.entries()){
    const b=document.createElement('button')
    const child=c.best?.tree.branches[i]?.next
    const answered=new Set(o.remaining.map(k=>d.goal==='model'?k:s.models.find(m=>m.id===k)[d.goal])).size===1
    const next=child?.id?name(child.id):answered?'Done':o.lost.length?'Lost':'Review'
    b.className='outcome'+(o.lost.length?' danger':'')
    const survivors=o.remaining.map(model=>'<span class="model-id">'+model+'</span>').join(', ')
    b.innerHTML='<b>'+reading(id,o.value)+'</b><span>'+survivors+'</span><em>'+next+'</em><i>→</i>'
    b.onclick=()=>act(c,o.value)
    el('responses').append(b)
  }
}
function render(){
  for(const b of el('buttons').children)b.setAttribute('aria-pressed',b.dataset.id===focusId)
  el('responses').replaceChildren()
  const c=r.choices?.find(c=>c.id===focusId)
  if(c)preview(c)
  else finish()
  const menu=c?.future??r.menu
  const state=c?.after??r.state
  const receipt=c?q.receipt(d,prior,c.id):receipts.at(-1)
  el('save').hidden=!receipt
  put('save',c?'Save receipt ↓':'Save last receipt ↓')
  el('save').onclick=()=>save(receipt)
  put('receiptTitle',c?'After '+name(c.id)+' · Step '+state.step:'What remains')
  const facts=[['Specimens',state.kept.condition+' / '+state.withheld.condition],
    ['Physically possible',list(menu.physical)],['Within current limits',list(menu.admissible)]]
  el('fates').innerHTML=facts.map(([label,value])=>'<div class="fate"><span class="k">'+label+'</span><p>'+value+'</p></div>').join('')
  const alt=c?.preservingAlternative
  const note=alt?'Another strategy preserves more. Start with '+name(alt.tree.id)+' and finish by '+alt.finish+' for up to '+units(alt.worstCost)+'.':
    c&&!c.best&&r.recommended?'To guarantee the goal, start with '+name(r.recommended)+'.':
    c?.best?'No other plan keeps more options open without giving one up in some outcome.':''
  put('alternative',(c?.foregone.length?'Other windows closed · '+list(c.foregone)+'. ':'')+note)
  el('alternative').hidden=!el('alternative').textContent
  el('catalog').innerHTML=menu.rows.map(row=>'<div class="row"><b>'+row.id+'</b><span>'+row.step+'</span><span>'+
    slot(row.id).label+'</span><span>'+(row.reasons.length?row.reasons.join(', ').replaceAll('_',' '):units(row.price)+(row.step===state.step?' now':' after waiting'))+'</span></div>').join('')
}
for(const [i,[label]] of presets.entries()){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=()=>preset(i)
  el('presets').append(b)
}
for(const k of Object.keys(defaults))el(k).onchange=()=>{selected=-1;restart()}
el('reset').onclick=restart
el('undo').onclick=()=>{prior.pop();receipts.pop();refresh()}
el('plot').innerHTML=inputs.crossing.map(c=>'<div class="bar"><span>'+c.step+'</span><span class="rail"><i style="width:'+(c.lengthMm*80)+'%"></i></span><b>'+c.lengthMm.toFixed(3)+' mm</b></div>').join('')
preset(0)
