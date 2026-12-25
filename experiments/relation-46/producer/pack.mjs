import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {hash} from '../../four-node/plane.mjs'

const folder=process.argv[2]
const data={}
for(const arm of ['admit','veto']){
  const read=mode=>JSON.parse(readFileSync(join(folder,arm+'-'+mode+'.json'),'utf8'))
  const observed=read('observe'),control=read('control')
  assert.equal(observed.summary.arm,arm)
  assert.deepEqual(observed.summary,control.summary)
  assert.equal(control.executed,control.summary.policy)
  assert.notEqual(observed.executed,control.executed)
  data[arm]={control,observed}
}
writeFileSync(join(folder,'intervention.json'),JSON.stringify(data,null,2)+'\n')
console.log(hash(data))
