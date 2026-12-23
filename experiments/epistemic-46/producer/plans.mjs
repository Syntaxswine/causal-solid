import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {models,key,trial} from '../assumptions.mjs'
const out=process.argv[2]
mkdirSync(out,{recursive:true})
for(const m of models){
  const book=trial(m.limit,m.countBuried)
  writeFileSync(join(out,key(m)+'.json'),JSON.stringify(book,null,2)+'\n')
}
