import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {evidence} from './evidence.mjs'
import {relationalPlanner} from './planner.mjs'

export function study(){
  const f=evidence()
  const q=relationalPlanner(f)
  const w=[{id:'wait'},{id:'wait'}]
  const first=[...w,{id:'F',value:[0]}],late=[...first,{id:'D',value:[227]}]
  const early=[{id:'A',value:[183]}]
  const isolated=[...early,...w,{id:'E',value:[3]}]
  const cases={start:q.query(),early:q.query({},early),other:q.query({},[{id:'A',value:[179]}]),
    first:q.query({},first),late:q.query({},late),lengthOnly:q.query({},[...w,late[3]]),
    isolated:q.query({},isolated),effect:q.query({target:'effect'},isolated),
    partial:q.query({target:'effect'},late),association:q.query({target:'association'},late)}
  for(const target of ['opposite','implies','reverse','bothTrue','bothFalse','compatibility'])
    cases[target]=q.query({target},late)
  for(const r of Object.values(cases))assert(q.verify(r))
  const five=relationalPlanner(f,'holdout').query({},first)
  const restored=q.revisit(five)
  const challenge=relationalPlanner(f,'challenge').revisit(cases.late)
  assert(restored.weakened&&challenge.weakened)
  assert.deepEqual(restored.receipt,cases.first)
  const report={schema:'relation-46/report-1',input:f.id,cases,five,restored,challenge}
  return immutable({...report,commitment:hash(report)})
}
