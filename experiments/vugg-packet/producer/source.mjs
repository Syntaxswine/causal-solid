// Optional export side only. Read the same shipped files as the MVT-200
// geometry capture. Never write a build or a receipt into the simulation.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const sha=text=>createHash('sha256').update(text).digest('hex')
export const commit='1b8a9dfadc57ec969d69b5081738cd9c2f081cde'
const text=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n')
const asModule=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const files=['index.html','tools/_harness.mjs','tools/three.module.js',
  ...['locality_chemistry.json','mindat-species-refs.json5','minerals.json','scenarios.json5',
    'structural.json','thermo-carbonates.json','thermo-sulfates.json'].map(f=>'data/'+f)]

export async function load(root,dependencies=root,observe=s=>s){
  assert.equal(process.version,'v24.15.0')
  assert.equal(process.platform+'-'+process.arch,'win32-x64','Vugg authority runtime')
  const require=createRequire(resolve(dependencies,'package.json'))
  assert.equal(require('jsdom/package.json').version,'29.1.1')
  const snapshot=new Map(files.map(name=>[name,text(join(root,name))]))
  const read=name=>snapshot.get(name)
  const inputs=Object.fromEntries(files.map(f=>[f,sha(read(f))]))
  const sourceHash=sha(JSON.stringify(inputs))
  assert.equal(sourceHash,'8dc0fc120bdbe293a4a9a29741b15d843b1cbe8269e1f208b5f6860a01b589b8','different Vugg input files')
  const js=read('index.html').split('// === BUILD:bundle:start ===')[1].split('// === BUILD:bundle:end ===')[0]
  const source=observe(js)
  // Reuse the shipped runner. Resolve dependencies and feed the inline
  // production bundle to the harness in memory in place of a dist/ build.
  const harness=read('tools/_harness.mjs')
    .replace("from 'jsdom'",'from '+JSON.stringify(pathToFileURL(require.resolve('jsdom')).href))
    .replace('path.dirname(path.dirname(fileURLToPath(import.meta.url)))',()=>JSON.stringify(resolve(root)))
    .replace(/  const DIST = [\s\S]*?  \/\/ 5\. Eval/,'  const concat = globalThis.__mvtBundle;\n  // 5. Eval')
  assert(harness.includes('globalThis.__mvtBundle'))
  globalThis.__mvtBundle=source
  globalThis.location=pathToFileURL(resolve(root,'index.html'))
  const {loadSimBundle}=await import(asModule(harness))
  const api=await loadSimBundle({toolName:'vugg-packet',extraExports:['_agentHeadlessRun']})
  delete globalThis.__mvtBundle
  globalThis.THREE=await import(asModule(read('tools/three.module.js')))
  window.THREE=THREE
  assert.equal(api.SIM_VERSION,286)
  const origin={commit,simVersion:api.SIM_VERSION,sourceHash,bundleHash:sha(js),
    modelDigestSha256:sha(api.MODEL_DIGEST),scenario:'mvt',seed:42,shapeSeed:3,steps:200}
  return {origin,api}
}
