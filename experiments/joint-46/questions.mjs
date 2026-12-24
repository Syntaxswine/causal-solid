// These answers label the worlds for evaluating a policy. They are never
// offered as measurements. Absence requires the verified birth inventory.
import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {open} from '../epistemic-46/experiment.mjs'
import {identity} from '../epistemic-46/review.mjs'
import {schedule} from '../order-46/schedule.mjs'

let saved
export function fixture(){
  if(saved)return saved
  const schedules=Object.fromEntries(['section','separate','preserve'].map(k=>[k,schedule(k)]))
  const {models,scope}=schedules.section
  const data=open()
  const birth=identity(data.cases['6-count'].withheld.observed.crystals.find(c=>c.id===50))
  assert.deepEqual([birth.id,birth.mineral,birth.born,birth.cell],[50,'ferrimolybdite',135,843])
  function registered(id,side){
    const run=data.cases[id][side].observed
    const crystal=run.crystals.find(c=>c.id===50)
    if(crystal)assert.deepEqual(identity(crystal),birth)
    const gate=run.gates.find(g=>g.step===birth.born)
    assert.equal(gate.proposal===50,!!crystal)
    return crystal?'yes':'no'
  }
  const questions={}
  function add(key,title,read){
    questions[key]={title,answers:Object.fromEntries(models.map(m=>[m.id,read(m)]))}
  }
  add('with','Did #50 form with #46 present?',m=>registered(m.id,'kept'))
  add('without','Did #50 form without #46?',m=>registered(m.id,'withheld'))
  add('direction','Did withholding #46 make #38 longer or shorter at step 200?',m=>m.direction)
  add('limit','How many nucleation slots were allowed?',m=>m.limit)
  add('burial','Did buried crystals count toward the limit?',m=>m.buried?'yes':'no')
  const body={schema:'joint-46/fixture-1',scope,schedules,questions,birth}
  saved=immutable({...body,id:hash(body)})
  return saved
}
