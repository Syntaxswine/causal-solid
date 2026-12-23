import {immutable} from '../four-node/plane.mjs'

// IDs are local to a single run, never a global name for a crystal.
export const fixtures=immutable({
  molybdenum:{step:116,address:{vertexIndex:843,ringIdx:7,cellIdx:3},
    ids:[38,44,46],newborns:[46],focus:38,species:'Mo'},
  zinc:{step:25,address:{vertexIndex:500,ringIdx:4,cellIdx:20},
    ids:[16,17,18],newborns:[17,18],focus:17,species:'Zn'},
  burial:{step:200,address:{vertexIndex:1041,ringIdx:8,cellIdx:81},
    ids:[5,8,17,86],newborns:[],focus:17,species:'Cd'}
})

export const runs=immutable(['molybdenum','zinc'].flatMap(fixture=>
  [null,...fixtures[fixture].newborns].map(veto=>{
    const spec=fixtures[fixture]
    return {...spec,fixture,veto,ids:spec.ids.filter(id=>id!==veto),
      name:veto===null?fixture:fixture+'-without-'+veto}
  })))
