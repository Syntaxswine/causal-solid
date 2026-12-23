// A fresh export cannot choose its own trust pins.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from '../../four-node/plane.mjs'
import {manifest} from '../../vugg-packet/manifest.mjs'
import {open,pins} from '../../vugg-packet/adapter.mjs'
import {runs} from '../cases.mjs'
import {review,schema} from '../review.mjs'

const read=stem=>JSON.parse(readFileSync(join(process.argv[2],stem+'.json')))
const entries=runs.map(({name})=>{
  const control=read(name+'-control')
  const observed=read(name+'-observe')
  return {control,observed,manifest:manifest(observed.observation)}
})
const bundle={schema,entries}
const experiment=review(bundle,open(),pins.packet)
console.error({bundle:hash(bundle),projection:hash(experiment)})
process.stdout.write(JSON.stringify(bundle,null,2)+'\n')
