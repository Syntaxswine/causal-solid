import assert from 'node:assert/strict'

// Flattening follows Vugg, not a Hilbert traversal. Ring and depth have
// ends. Only the column coordinate wraps. This is a distance in possible
// stencil edges, not in millimeters or elapsed simulation steps.
export const dims=Object.freeze([16,120,4])
export const size=dims.reduce((n,d)=>n*d)
export const source=843*dims[2]
export const cuts=Object.freeze([0,1e-6,.001,.1,1])
export function distance(i){
  assert(Number.isSafeInteger(i)&&i>=0&&i<size)
  const [,cols,depths]=dims
  const cell=Math.floor(i/depths),dc=Math.abs(cell%cols-3)
  return Math.abs(Math.floor(cell/cols)-7)+Math.min(dc,cols-dc)+i%depths
}

export function band(delta){
  assert(Number.isFinite(delta))
  let level=0
  while(level<cuts.length&&Math.abs(delta)>cuts[level])level++
  return level?Math.sign(delta)*level:0
}

// One signed band per voxel. Keep depth slabs contiguous in the archive.
// Encode a run of n copies of code k as 11*(n-1)+(k+5).
export function compress(values){
  const runs=[]
  let last,n=0
  for(const k of values){
    assert(Number.isInteger(k)&&Math.abs(k)<=5)
    if(n&&last!==k){
      runs.push(11*(n-1)+last+5)
      n=0
    }
    last=k
    n++
  }
  if(n)runs.push(11*(n-1)+last+5)
  return runs
}

export function expand(runs){
  const a=new Int8Array(size)
  let at=0
  for(const r of runs){
    const stop=at+Math.floor(r/11)+1
    assert(Number.isSafeInteger(r)&&r>=0&&stop<=size,'invalid field run')
    a.fill(r%11-5,at,stop)
    at=stop
  }
  assert.equal(at,size,'incomplete field')
  return a
}

export function extent(bands){
  const counts=cuts.map(()=>({voxels:0,hops:null,depths:[0,0,0,0]}))
  for(let i=0;i<size;i++){
    if(!bands[i])continue
    const d=Math.floor(i/1920),h=distance((i%1920)*4+d)
    for(let j=0;j<Math.abs(bands[i]);j++){
      const c=counts[j]
      c.voxels++
      c.depths[d]++
      c.hops=Math.max(c.hops??0,h)
    }
  }
  return counts
}

export function compareFields(a,b,fields){
  const F=fields.length,mo=fields.indexOf('Mo')
  assert(mo>=0&&a.length===size*F&&a.length===b.length)
  const anyCounts=Array(F).fill(0),bands=new Int8Array(size)
  let any=0,max=0,peak=null
  for(let i=0;i<size;i++){
    let hit=false
    const k=i*F
    for(let j=0;j<F;j++){
      if(a[k+j]===b[k+j])continue
      assert(Number.isFinite(a[k+j])&&Number.isFinite(b[k+j]))
      hit=true
      anyCounts[j]++
    }
    if(hit)any++
    const delta=b[k+mo]-a[k+mo]
    bands[(i%4)*1920+Math.floor(i/4)]=band(delta)
    if(Math.abs(delta)>max){
      max=Math.abs(delta)
      peak={cell:Math.floor(i/4),depth:i%4,delta}
    }
  }
  const changed=Object.fromEntries(fields.flatMap((key,i)=>anyCounts[i]?[[key,anyCounts[i]]]:[]))
  const atSource=source*F+mo
  return {any,changed,mo:{base:a[atSource],other:b[atSource],peak,
    extent:extent(bands),bands:compress(bands)}}
}
