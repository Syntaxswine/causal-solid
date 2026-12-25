const $=id=>document.getElementById(id)
const f=data.evidence,ex=f.experiment
const planners=Object.fromEntries(Object.keys(f.panels).map(k=>[k,relationalPlanner(f,k)]))
const labels={start:'Before measuring',early:'18.3 mm',other:'17.9 mm',first:'Cell 840 · 0',late:'Zero, then 22.7',isolated:'18.3, then cell 843'}
const yes=v=>v===null?'Unknown':v?'Yes':'No'
const reading=t=>t.id==='wait'?'Wait':t.id==='A'||t.id==='D'?'#38 at '+(t.id==='A'?139:157)+' · '+(t.value[0]/10).toFixed(1)+' mm':
  'Cell '+(t.id==='F'?840:843)+' at 157 · '+t.value[0]
const units=n=>n+' unit'+(n===1?'':'s')
let selected='late',r
for(const [name,title] of Object.entries(labels)){
  const b=document.createElement('button')
  b.textContent=title
  b.dataset.case=name
  b.onclick=()=>{selected=name;render()}
  $('examples').append(b)
}
$('target').onchange=render
$('revision').onchange=render
$('show').onclick=()=>{
  $('revision').value='archive'
  $('target').value='effect'
  selected='isolated'
  render()
  $('target').focus()
  $('lab').scrollIntoView({block:'center'})
}
$('save').onclick=()=>{
  planners[r.revision].verify(r)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)+'\n'],{type:'application/json'}))
  a.download='relation-46.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function render(){
  const revision=$('revision').value,target=$('target').value
  r=planners[revision].query({target},data.histories[selected])
  const {state,survivors,operands,assignments,invariant}=r
  const n=f.panels[revision].rows.length
  for(const b of $('examples').children)b.setAttribute('aria-pressed',String(b.dataset.case===selected))
  $('path').textContent=(r.history.filter(e=>e.id!=='wait').map(reading).join(' → ')||'Step 139 · Both specimens intact')+
    '　/　'+state.spent+' of 5 spent'
  $('count').textContent=survivors.length+' of '+n+' models'
  $('kind').textContent=r.kind+' · '+(r.costs?r.relation:'Evidence')
  $('A').textContent='A · '+yes(operands.A)
  $('B').textContent='B · '+yes(operands.B)
  let title,why
  if(target==='effect'){
    title=r.evidence?'The intervention flipped B in 6-count.':'No tested survivor.'
    why=r.coverage==='complete'?'Withholding registration made #38 longer than the original. Admitting #50 made it shorter. This test concerns one seed and one rule.':
      r.coverage==='partial'?'Other surviving models have no corresponding intervention. The causal answer for the full set is unknown.':
      'The only intervention used 6-count, which these readings excluded. The separate comparison is shown below.'
  }else if(target==='association'){
    title='No sampling model.'
    why='The candidates have no assigned probabilities. Counting how many agree would give equal weight to arbitrarily selected mechanisms.'
  }else if(target==='compatibility'){
    title='Which combinations are possible?'
    why='Both true · '+yes(r.possibility.bothTrue)+'. Both false · '+yes(r.possibility.bothFalse)+'. Each occupied cell has at least one witness. Existence does not identify the actual outcome.'
  }else if(invariant===null){
    title='The models disagree.'
    why=r.indistinguishable.length?'6-count and synthetic-7 return identical readings in every slot. No strategy in this schedule can distinguish them.':
      'The statement holds in '+r.groups.true.length+' of the remaining '+survivors.length+' models. Another reading could resolve it.'
  }else{
    title=target==='equal'?(invariant?'The answers agree.':'The answers differ.'):r.relation+' is '+(invariant?'true.':'false.')
    why=operands.A===null&&operands.B===null&&invariant&&target==='equal'?
      'Both answers may be yes. Both may be no. Every model that would split them has been excluded.':
      'Every surviving model gives the same verdict for this statement. This conclusion is conditional on the selected models and readings.'
  }
  $('title').textContent=title
  $('why').textContent=why
  $('grid').innerHTML=['00','01','10','11'].map(pair=>{
    const ids=assignments[pair]
    const answer=ids.length&&r.groups?(r.groups.true.includes(ids[0])?'True':'False'):''
    const style=!ids.length?'out':answer==='False'?'no':''
    return '<div class="box '+style+'"><b>A '+yes(pair[0]==='1')+' · B '+yes(pair[1]==='1')+
      '</b><small>'+(answer||(!ids.length?'No witness':'Possible'))+'</small><div class="names">'+(ids.join(' · ')||'—')+'</div></div>'
  }).join('')
  $('note').textContent=revision==='challenge'?'Synthetic-7 copies all 6-count readings and changes a final length. It is an invented control.':
    revision==='holdout'?'The archive model 6-skip is held out. Restore it with cell 840 selected to test the conclusion.':
    'A cell can contain several models. Every occupied cell must give the same verdict to settle a statement.'
  $('plans').hidden=!r.costs
  if(!r.costs)return
  const cost=r.costs[target],a=r.ancestry
  $('priceTitle').textContent=cost.minimum===0?'The readings already settle this.':cost.minimum===null?'No plan can settle this.':
    'A guaranteed answer costs '+units(cost.minimum)+'.'
  $('price').innerHTML=Object.entries(r.costs).map(([key,p])=>
    '<div><span>'+(key===target?r.relation:key==='joint'?'Both answers':key+' alone')+'</span><b>'+
    (p.minimum===null?'—':p.minimum)+'</b></div>').join('')
  const route=t=>{
    if(!t.id)return yes(t.answer).toLowerCase()
    if(t.id==='wait')return route(t.branches[0].next)
    const label={A:'measure #38 at 139',D:'measure #38 at 157',E:'count cell 843',F:'count cell 840'}[t.id]
    return label+' ('+t.branches.map(b=>((t.id==='A'||t.id==='D')?(b.value[0]/10).toFixed(1)+' mm':b.value[0])+' → '+route(b.next)).join(' · ')+')'
  }
  $('policy').textContent=cost.shortfall?'The current budget falls short by '+units(cost.shortfall)+'.':
    !cost.plan?'A dash means even unlimited funds cannot guarantee an answer with these procedures.':
    cost.minimum?'One policy can '+route(cost.plan)+'.':'No new measurement is needed for this statement.'
  const sets=a.minimalReadingSets.map(list=>list.map(i=>reading(r.history[i])).join(' + ')||'No observation needed')
  $('support').textContent=(sets.length?'Sufficient evidence · '+sets.join(' or ')+'.':'There is no sufficient subset of the current readings.')+
    (a.redundant.length?' Unnecessary here · '+a.redundant.map(i=>reading(r.history[i])).join(', ')+'.':'')
  $('excluded').innerHTML=a.exclusions.map(e=>'<p><b>'+e.model+'</b> · '+e.conflicts.map(t=>
    reading({id:t.id,value:t.observed})+' instead of '+reading({id:t.id,value:t.predicted})).join(' and ')+'.</p>').join('')||'<p>No models excluded.</p>'
}
function plot(){
  const step=+$('step').value,i=step-135
  const width=$('curve').clientWidth,height=$('curve').clientHeight
  $('curve').setAttribute('viewBox','0 0 '+width+' '+height)
  const x=n=>49+(width-59)*n/65,y=v=>height-8-(height-21)*(v-17)/18
  const lines=[20,25,30,35].map(v=>
    '<path d="M46 '+y(v)+'H'+width+'" stroke="#d8dfd6"/><text x="5" y="'+(y(v)+4)+
    '" fill="#486561" font-size="11">'+v+' mm</text>')
  lines.push('<path d="M'+x(i)+' 0v'+height+'" stroke="#acb4a9" stroke-width="2"/>')
  for(const [k,color,label] of [['admit','#076753','#50 admitted'],['veto','#943f26','#50 vetoed']]){
    const z=data.lengths[k],points=z.map((v,j)=>x(j)+','+y(v)).join(' ')
    lines.push('<polyline points="'+points+'" stroke="'+color+'" stroke-width="3" fill="none" vector-effect="non-scaling-stroke"/>')
    lines.push('<circle r="5" fill="'+color+'" cx="'+x(i)+'" cy="'+y(z[i])+'"/>')
    $(k==='admit'?'kept':'veto').textContent=label+' · '+z[i].toFixed(3)+' mm'
  }
  $('instant').textContent='Step '+step
  $('curve').innerHTML=lines.join('')
}
$('step').oninput=plot
window.addEventListener('resize',plot)
$('contrast').textContent='At 200, #38 measures '+ex.keptMm.toFixed(3)+' mm with #46. In the runs without #46 the veto adds '+ex.changeMm.toFixed(3)+' mm to #38 relative to admitting #50.'
$('pin').textContent='Experiment record · '+data.commitment.slice(0,16)+'…'
render()
plot()
