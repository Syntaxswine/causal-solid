// Join the two independent exports. Rebuilding never updates the trust pins.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {manifest} from '../manifest.mjs'
import {parity,schema} from '../parity.mjs'
import {hash} from '../../four-node/plane.mjs'

const read=file=>JSON.parse(readFileSync(file))
const control=read(process.argv[2])
const {observation,...witness}=read(process.argv[3])
assert.deepEqual(witness,control,'observing the simulator changed production')
const {origin,terminal}=control
const packet={schema,origin,terminal,observation,manifest:manifest(observation)}
const projection=parity(packet,control)
console.error({control:hash(control),packet:hash(packet),projection:hash(projection)})
process.stdout.write(JSON.stringify(packet,null,2)+'\n')
