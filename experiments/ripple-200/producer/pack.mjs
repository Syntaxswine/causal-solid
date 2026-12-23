// Run after six independent simulations. Full voxel arrays remain in
// the local export. The portable witness retains hashes and signed Mo
// bands, plus field counts computed against the unrounded samples.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync,inflateRawSync} from 'node:zlib'
import {sha} from '../../vugg-packet/producer/source.mjs'
import {dims,compareFields,size} from '../field.mjs'
import {verify,worlds} from '../review.mjs'

const folder=process.argv[2]
const read=name=>readFileSync(join(folder,name))
const load=(w,k)=>JSON.parse(read(w+'-'+k+'.json'))
const cases=Object.fromEntries(worlds.map(w=>[w,{control:load(w,'control'),observed:load(w,'observe')}]))
const fields=cases.recorded.observed.fields
const bytesExpected=size*fields.length*8
function sample(w,key){
  const run=cases[w].observed
  assert.deepEqual(run.dims,dims)
  assert.deepEqual(run.fields,fields)
  const digest=key==='before'?run.checkpoint:run.frames[key-115].fluid
  const bytes=inflateRawSync(read(w+'-'+key+'.deflate'),{maxOutputLength:bytesExpected})
  assert.equal(bytes.length,bytesExpected)
  assert.equal(sha(bytes),digest,'different voxel field '+w+' '+key)
  return new Float64Array(bytes.buffer,bytes.byteOffset,bytes.length/8)
}
const comparisons=[]
for(const key of ['before',...Array.from({length:86},(_,i)=>i+115)]){
  const base=sample('recorded',key)
  const one=w=>compareFields(base,sample(w,key),fields)
  comparisons.push({key,without:one('without'),aligned:one('aligned')})
}
const bundle={schema:'ripple-200/1',cases,comparisons}
verify(bundle)
const text=JSON.stringify(bundle)
const packed=gzipSync(text,{level:9})
console.log(sha(text),packed.length,'bytes')
writeFileSync(join(folder,'evidence.json.gz'),packed)
