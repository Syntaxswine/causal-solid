import test from 'node:test'
import assert from 'node:assert/strict'
import {evidence} from './evidence.mjs'
import {relationalPlanner} from './planner.mjs'

// Direct truth tables in 00, 01, 10, 11 order. No pair masks or shared
// planner transitions. A state is a set of unused appointments. Jump
// straight to a test and remove everything it makes impossible.
const f=evidence()
const table={equal:'1001',opposite:'0110',implies:'1101',reverse:'1011',
  bothTrue:'0001',bothFalse:'1000',A:'0011',B:'0101',joint:'0123'}
const code=(r,k)=>table[k][2*Number(r.A)+Number(r.withoutMm<r.keptMm)]
const prices={A:2,B:12,C:12,D:2,E:1,F:1}
const usesSecond=k=>!['A','D'].includes(k)
function oracle(rows,slots,k,paid=false){
  if(new Set(rows.map(r=>code(r,k))).size===1)return 0
  let result=Infinity
  for(const t of slots){
    const groups=Map.groupBy(rows,r=>r.values[t.id].join(','))
    if(groups.size<2)continue
    const after=['B','C'].includes(t.id)?[]:slots.filter(u=>u!==t&&u.step>=t.step)
    const cost=prices[t.id]+(!paid&&usesSecond(t.id)?2:0)
    const worst=Math.max(...Array.from(groups.values(),g=>oracle(g,after,k,paid||usesSecond(t.id))))
    result=Math.min(result,worst+cost)
  }
  return result
}

test('direct truth tables, minimum costs and every policy leaf agree across 162 problems',()=>{
  let checked=0
  for(const [revision,{rows}] of Object.entries(f.panels)){
    const planner=relationalPlanner(f,revision)
    for(const deadline of [139,140,157])for(const sections of [true,false]){
      const menu=f.schedule.slots.filter(t=>t.step<=deadline&&(sections||!['B','C'].includes(t.id)))
      for(const target of Object.keys(table)){
        const optimum=oracle(rows,menu,target)
        const budget=Number.isFinite(optimum)?optimum:null
        const p=planner.query({deadline,sections,target,budget}).costs[target]
        assert.equal(p.minimum,budget)
        checked++
        if(budget===null){assert.equal(p.plan,null);continue}
        if(budget>0)assert.equal(planner.query({deadline,sections,target,budget:budget-1}).costs[target].plan,null)
        let worst=0
        for(const row of rows){
          let t=p.plan,step=139,spent=0,paid=false,cut=false
          const used=new Set()
          while(t.id){
            assert(!cut)
            const id=t.id
            if(id==='wait'){
              step=step===139?140:157
              assert.equal(t.price,0)
            }else{
              assert(!used.has(id))
              used.add(id)
              assert(menu.some(s=>s.step===step&&s.id===id))
              assert.equal(t.price,prices[id]+(!paid&&usesSecond(id)?2:0))
              spent+=t.price
              paid||=usesSecond(id)
              cut=['B','C'].includes(id)
            }
            assert.equal(t.step,step)
            assert(step<=deadline)
            const result=id==='wait'?null:row.values[id]
            t=t.branches.find(b=>JSON.stringify(b.value)===JSON.stringify(result)).next
          }
          assert(t.models.includes(row.id))
          const key=code(row,target)
          const expected=target==='joint'?Number(key).toString(2).padStart(2,'0'):key==='1'
          assert.equal(t.answer,expected)
          assert(t.models.every(m=>code(rows.find(r=>r.id===m),target)===key))
          worst=Math.max(spent,worst)
        }
        assert.equal(worst,budget)
      }
    }
  }
  assert.equal(checked,162)
})
