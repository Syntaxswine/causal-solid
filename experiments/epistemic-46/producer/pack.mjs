import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {pin as predecessor} from '../../ripple-200/experiment.mjs'
import {key,models,sides} from '../assumptions.mjs'
import {verify} from '../review.mjs'

const folder=process.argv[2]
const load=name=>JSON.parse(readFileSync(join(folder,name+'.json'),'utf8'))
const cases={}
for(const model of models){
  const name=key(model)
  const pair=cases[name]={book:load(name)}
  for(const side of [...sides,'aligned']){
    const base=name+'-'+side
    pair[side]={control:load(base+'-control'),observed:load(base+'-observe')}
  }
}
const bundle={schema:'epistemic-46/1',predecessor,cases}
verify(bundle)
const text=JSON.stringify(bundle)
const archive=gzipSync(text,{level:9})
console.log(createHash('sha256').update(text).digest('hex'),archive.length,'bytes')
writeFileSync(join(folder,'evidence.json.gz'),archive)
