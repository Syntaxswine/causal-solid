const {fixture:f,trials,commitment}=input
const $=key=>document.getElementById(key)
const names={A:'Length of #38',B:'Paired count',C:'Paired count',Bw:'Count without #46',Bk:'Count with #46',
  D:'Length of #38',E:'Cell 843',F:'Cell 840',wait:'Wait'}
const labels={with:'#50 with #46',without:'#50 without #46',direction:'Effect on #38',limit:'Nucleation limit',burial:'Buried crystals count'}
const examples={detour:'Cell 840 first',length:'Length first',fortunate:'A lucky count',section:'Section first',initial:'Short deadline',separate:'Separate cuts'}
const controls={section:'Paired sections',separate:'Separate sections',preserve:'Read-only census'}
const cap=x=>String(x).slice(0,1).toUpperCase()+String(x).slice(1)
const units=x=>x+' unit'+(x===1?'':'s')
const value=(id,v)=>id==='wait'?'':id==='D'||id==='A'?(v[0]/10).toFixed(1)+' mm':v.join(' / ')
const show=t=>t.id==='wait'?'Wait to '+t.step:names[t.id]
const instruction=t=>({A:'measure #38',D:'measure #38',E:'count cell 843',F:'count cell 840',
  B:'count both vuggs',C:'count both vuggs',Bk:'count the original',Bw:'count the vugg without #46',
  wait:'wait to step '+t.step})[t.id]
const planners=Object.fromEntries(Object.keys(f.schedules).map(k=>[k,jointPlanner(f,k)]))
let choice,design,history,control,receipt
function button(parent,title,click,style=''){
  const b=document.createElement('button')
  b.className=style
  b.textContent=title
  b.onclick=click
  parent.append(b)
  return b
}
function preset(k){
  choice=k
  ;({design,control,history}=structuredClone(trials[k]))
  render()
}
function revise(patch={}){
  choice=null
  Object.assign(design,patch)
  render()
}
for(const [key,label] of Object.entries(examples))
  button($('cases'),label,()=>preset(key)).dataset.case=key
for(const [index,id] of ['one','two'].entries()){
  for(const [k,title] of Object.entries(labels))$(id).add(new Option(title,k))
  $(id).onchange=()=>{
    const questions=design.questions.slice()
    if(questions[1-index]===$(id).value)questions[1-index]=questions[index]
    questions[index]=$(id).value
    revise({questions})
  }
}
$('save').onclick=()=>{
  if(!planners[control].verify(receipt))return
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json'}))
  a.href=url
  a.download='joint-46.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$('pin').textContent='Experiment record · '+commitment.slice(0,16)+'…'
// A replay uses a named surviving model only after a policy has been chosen.
function replay(plan,prefix,model){
  const s=f.schedules[control],i=s.models.findIndex(m=>m.id===model)
  history=history.slice(0,prefix)
  let node=plan.tree
  while(node.id){
    const id=node.id
    const v=id==='wait'?null:s.slots.find(t=>t.id===id).values[i]
    history.push({id,value:v})
    node=node.branches.find(b=>JSON.stringify(b.value)===JSON.stringify(v)).next
  }
  revise()
}
function describe(plan){
  const t=plan.tree
  const more=t.branches.filter(b=>b.next.id)
  if(!more.length)return 'Every result settles both questions.'
  if(t.id==='wait')return 'Next, '+instruction(more[0].next)+'.'
  return more.map(b=>'If the reading is '+value(t.id,b.value)+', '+instruction(b.next)+'.').join(' ')+
    (more.length<t.branches.length?' Otherwise stop.':'')
}
function render(){
  receipt=planners[control].trace(design,history)
  const r=receipt,end=r.steps.at(-1)?.after??r.initial
  const loss=r.steps[r.firstLoss],problem=r.currentProblem
  const {state,models,individual,status}=end
  const model=models.includes('6-count')?'6-count':models[0]
  const born=design.questions.join('/')==='with/without'
  const first=loss?.action
  const focus=loss?.diagnosis??problem
  const initial=!!r.problemAtStart
  for(const b of $('cases').children)b.setAttribute('aria-pressed',String(b.dataset.case===choice))
  $('context').textContent=units(design.budget)+' · Deadline '+design.deadline+' · '+(design.sections?controls[control]:'No sections')
  $('one').value=design.questions[0]
  $('two').value=design.questions[1]
  $('trail').replaceChildren()
  function rewind(i,label,warning=false){
    const b=button($('trail'),label,()=>{history=history.slice(0,i);revise()})
    b.classList.toggle('loss',warning)
    b.classList.toggle('here',i===history.length)
    b.title='Return to this point'
  }
  rewind(0,'Start · 139')
  for(const step of r.steps){
    const t=step.action
    $('trail').append('→')
    rewind(step.index+1,show(t)+(step.value?' · '+value(t.id,step.value):''),step.lost)
  }
  const tag=loss?'Decision '+(loss.index+1)+' · Step '+first.step:initial&&!end.joint?'Starting constraints':'Step '+state.step
  $('moment').textContent=tag+' · '+models.length+(models.length===1?' model':' models')
  const special=born&&first?.id==='F'&&design.budget===5&&history.length===loss.index+1&&
    state.used.length===1&&loss.value[0]===0
  let why='',headline=''
  if(status==='answered'){
    headline='Both answers are known.'
    why=born?'With #46, '+(individual[0].answer==='yes'?'#50 formed.':'#50 did not form.')+
      ' Without #46, '+(individual[1].answer==='yes'?'it formed.':'it did not form.'):'Every remaining model agrees on both answers.'
    if(loss)why+=' A later reading rescued a path that had lost its guarantee.'
    else if(r.steps.some(t=>t.risked))why+=' This result was lucky. Another possible reading would have lost the guarantee.'
    else if(models.length>1)why+=' The remaining models agree, so you can stop here.'
  }else if(end.joint){
    headline='Both answers are in reach.'
    why='Start with '+show(end.joint.tree)+'. A single plan can settle both for at most '+units(end.joint.furtherCost)+' more, whatever the readings.'
  }else{
    headline=status==='joint_only_loss'?'Either question, but no guarantee of both.':
      individual.some(q=>q.answer!==null)?'Only one answer is certain.':'The guarantee is out of reach.'
    if(initial&&!loss)why='The starting constraints already excluded a guaranteed plan. No earlier decision took it away.'
    else if(special)why='Cell 840 had zero detectable ferrimolybdite crystals. Setup cost 2 units and the count cost 1. The two readings needed to guarantee both answers cost 3 together. Only 2 remain.'
    else if(first?.id==='B'&&control==='section')why='The paired count returned '+value(first.id,loss.value)+'. Sectioning consumed both specimens before we measured #38. Even unlimited funds cannot recover that reading.'
    else if(loss)why=show(first)+(loss.value?' returned '+value(first.id,loss.value):'')+
      ' and the guarantee was lost.'+(!problem.unrestricted?' No remaining procedure can restore it, even with unlimited funds.':'')
  }
  $('headline').textContent=headline
  $('why').textContent=why
  $('meter').innerHTML=Array.from({length:design.budget},(_,i)=>'<span class="'+(i<state.spent?'spent':'')+'"></span>').join('')
  $('bill').innerHTML='<b>'+state.spent+' of '+design.budget+' spent</b><span>'+end.remaining+' left</span>'
  $('physical').innerHTML='<span>With #46 · '+state.kept.condition+'</span><span>Without #46 · '+state.withheld.condition+'</span>'
  $('questions').innerHTML=individual.map(q=>{
    const p=q.plan,known=q.answer!==null
    const answer=known?cap(q.answer):p?'Reachable':'No guarantee'
    const body=known?'All surviving models agree.':p?cap(instruction(p.tree))+' · up to '+units(p.furtherCost)+' more.':
      'No plan is certain to answer this under the current constraints.'
    return '<div class="question"><h3>'+q.title+'</h3><span class="pill '+(p?'':'bad')+'">'+answer+'</span><p>'+body+'</p></div>'
  }).join('')
  $('joint').innerHTML='<strong>Together · </strong>'+(status==='answered'?'No further reading needed.':end.joint?'One strategy works for every remaining model.':
    !end.possibleIn.length?'No result can now settle both.':special?'With the simulator’s default rule, neither remaining reading settles both.':'Only some outcomes can still settle both.')
  drawFork(r,end,loss,model)
  drawMoves(r)
  drawEvidence(end,focus,loss)
}
function drawFork(r,end,loss,model){
  const problem=r.currentProblem
  const fork=$('fork')
  fork.hidden=!loss&&!problem&&end.status==='answered'
  if(fork.hidden)return
  const prefix=loss?.index??history.length
  const plans=loss?loss.prevention.map(a=>a.plan):end.joint&&end.status!=='answered'?[end.joint]:[]
  const title=loss?'What could we have done differently?':problem?'What would change the result?':'Try the recommended plan'
  const text=loss?'Keep the earlier readings and the original budget. Replace decision '+(loss.index+1)+'. Each alternative covers every outcome.':
    problem?'Change one constraint while keeping the record so far.':'The planner chooses before it sees a result.'
  fork.innerHTML='<div class="label">'+(loss?'Rewind to step '+loss.action.step:'Next options')+'</div><h2>'+title+
    '</h2><p class="note">'+text+'</p><div id="plans" class="rewind"></div><div id="repair"></div>'
  for(const p of plans){
    const b=button($('plans'),'',()=>replay(p,prefix,model),'plan')
    b.dataset.id=p.tree.id
    b.innerHTML='<b>'+show(p.tree)+' first ↗</b>'+describe(p)+'<br><span class="note">Replay '+model+' · up to '+units(p.worstTotal)+' total</span>'
  }
  if(!problem)return
  const repair=$('repair')
  if(plans.length)repair.className='rule'
  const n=problem.extraBudget
  const body=!problem.unrestricted?'No amount of time or money can repair this within the schedule.':
    n!==null?'Keeping the current readings would require at least '+units(n)+' more at this deadline.':
    'More money alone cannot restore the guarantee at this deadline.'
  repair.innerHTML='<p>'+body+'</p>'
  if(n)button(repair,'Add '+units(n),()=>revise({budget:design.budget+n})).id='add'
  if(problem.later.length){
    const t=problem.later[0].deadline
    button(repair,'Allow step '+t,()=>revise({deadline:t})).id='later'
  }
  if(!history.length&&control==='section'&&design.sections){
    const separate=planners.separate.trace(design).initial.joint
    if(separate)button(repair,'Split the procedure',()=>{control='separate';revise()}).id='split'
  }
  if(loss?.action.id==='B'&&control==='section'&&design.sections)
    button(repair,'Try a read-only count',()=>{control='preserve';revise()}).id='preserve'
}
function drawMoves(r){
  $('next').hidden=!r.available.length
  $('moves').replaceChildren()
  for(const a of r.available){
    const line=document.createElement('div')
    line.className='move'
    const price=units(a.price)+(a.setup?' including setup':'')
    const how=a.id==='wait'?'Advance both live specimens':f.schedules[control].slots.find(t=>t.id===a.id).label
    line.innerHTML='<p><strong>'+how+' · '+price+'</strong><span class="note">'+(a.plan?'Allows a guarantee':'No guaranteed finish')+'</span></p>'
    const buttons=document.createElement('div')
    buttons.className='buttons'
    for(const outcome of a.outcomes){
      const label=a.id==='wait'?show(a):value(a.id,outcome.value)
      const b=button(buttons,label,()=>{history.push({id:a.id,value:outcome.value});revise()})
      b.dataset.action=a.id
      b.setAttribute('aria-label',show(a)+' · '+label)
    }
    line.append(buttons)
    $('moves').append(line)
  }
}
function drawEvidence(end,focus,loss){
  $('survivors').textContent=end.models.length+' of 6 models remain'
  const proof=$('proof')
  proof.innerHTML='<p>'+end.models.join(' · ')+'</p>'
  if(focus){
    const c=focus.conflicts[0]
    const a=focus.allPairs
    const count=a.individual.length
    const summary=count?count+' model pair'+(count===1?'':'s')+' could still be separated individually.':'no remaining reading could separate the surviving models.'
    const detail=c.length===1?'This distinction was unavailable.':'The distinctions below could not be resolved together.'
    proof.innerHTML+='<p style="margin:12px 0">'+(loss?'After decision '+(loss.index+1):'Under these constraints')+', '+
      summary+' '+detail+(focus.conflicts.length>1?' The receipt lists all '+focus.conflicts.length+' minimal conflicts.':'')+'</p>'
    for(const item of c){
      proof.innerHTML+='<div class="row"><b>'+item.pair+'</b><span>'+item.questions.map(q=>labels[q]).join(' and ')+'</span><strong>'+
        (item.separates.length?item.separates.map(k=>names[k]).join(' or '):'No available test')+'</strong></div>'
    }
    const missing=end.models.filter(m=>!end.possibleIn.includes(m))
    if(missing.length)proof.innerHTML+='<p class="note">Even a favorable reading cannot settle both now in '+missing.join(', ')+'.</p>'
  }
  const s=f.schedules[control]
  const rows=s.models.map(({id},i)=>{
    const cells=design.questions.map(q=>f.questions[q].answers[id])
    const readings=s.slots.slice(-3).map(t=>value(t.id,t.values[i]).replace(' mm',''))
    return '<tr class="'+(end.models.includes(id)?'live':'faded')+'"><td>'+[id,...cells,...readings].join('</td><td>')+'</td></tr>'
  })
  $('matrix').innerHTML='<p class="note">Q1 and Q2 follow the selected questions. The three readings are taken at 157. Shaded rows have been ruled out.</p>'+
    '<table><thead><tr><th>Model</th><th>Q1</th><th>Q2</th><th>#38<br>mm</th><th>Cell<br>843</th><th>Cell<br>840</th></tr></thead><tbody>'+
    rows.join('')+'</tbody></table><p class="note">The number is the nucleation limit. “Count” includes buried crystals toward that limit. “Skip” excludes them. The shipped model is 6-count.</p>'
}
preset('detour')
