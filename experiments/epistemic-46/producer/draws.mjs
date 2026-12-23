// Diagnostic only. Extend the original #46 growth-draw control. For
// "count", use the sole extra birth established by the ordinary pair.
// For "skip" there is no extra birth, so no one consumes the reserved slot.
const dry='const dryZone = this._dryRunEngineForCrystal(engine, crystal);'
export function reserve(js,edit,replacement){
  const out='const out = new Map();\n        for (const crystal of this.crystals) {'
  js=edit(js,out,'let reserved;\n'+out)
  return edit(js,dry,`
    const resume=rng.state;
    if(crystal.crystal_id===${replacement})rng.state=reserved.start;
    ${dry}
    if(crystal.crystal_id===${replacement}){
      if(rng.state!==reserved.end)throw Error('unexpected #${replacement} draw count');
      rng.state=resume;
    }
    if(this.step>=116 && crystal.crystal_id===45){
      const start=rng.state;
      rng.next();
      reserved={start,end:rng.state};
    }`)
}
export function trace(js,edit){
  return edit(js,dry,'const entryState=rng.state;\n'+dry+
    '\nif(this.step>=115)globalThis.__entry(crystal.crystal_id,entryState,rng.state);')
}
