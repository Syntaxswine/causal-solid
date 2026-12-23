# Recreate the step-200 comparison

The [reader](../experiment.mjs) uses only Node built-ins. The optional producer uses the same pinned external simulator and checks as the [step-116 producer](../../vugg-competition/producer/README.md). Use Vugg [1b8a9df](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde), Windows x64, Node 24.15.0, jsdom 29.1.1 and PowerShell 7.4 or later. Keep about 300 MB free for intermediate files. Run from the Causal Solid repository root and point the paths at the simulator and dependency roots. Each capture starts a fresh process. Nothing is written into Vugg.

```powershell
$vugg = 'path/to/pinned-vugg'
$deps = $vugg  # or a separate checkout with jsdom
$out = 'runs/ripple-proof'
$producer = 'experiments/ripple-200/producer'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
foreach ($world in 'recorded','without','aligned') {
  foreach ($mode in 'control','observe') {
    node "$producer/capture.mjs" $world $mode $out $vugg $deps
    if ($LASTEXITCODE) { throw "Run failed for $world $mode" }
  }
}
node "$producer/pack.mjs" $out
if ($LASTEXITCODE) { throw 'Packing failed' }
node --input-type=module -e "import {open} from './experiments/ripple-200/experiment.mjs'; import {readFileSync} from 'node:fs'; console.log(open(readFileSync('$out/evidence.json.gz')).schema)"
if ($LASTEXITCODE) { throw 'Evidence differs from publication' }
```

The final command checks the independently pinned SHA-256 of the decompressed JSON and prints `ripple-200/1`. Packing never changes that pin.

## Evidence chain

1. [Capture](capture.mjs) checks the base executable against the step-116 bundle for each registration policy. The original control uses Vugg's shipped bundle. The second control suppresses only the registration and announcement of #46 at step 116. A third control applies the documented growth-draw alignment in addition. Each observed run adds passive taps to its respective control. All three preserve the same pre-step fingerprint. Only the two ordinary executions must reproduce the original step-116 terminal fingerprints, since alignment changes RNG state.
2. The controls independently check final Vugg fingerprints, crystal inventories and enclosure receipts. Intermediate samples come from observation. They contain step-end crystal states and new signed layers, engine RNG states, cell 843 requests, the step-135 cap check and all 49 numerical diffusion fields. There are 86 step ends plus a single pre-diffusion sample at step 116. For each field file, inflate raw DEFLATE into little-endian Float64 values in ring, column, depth, field order. The field axis varies fastest. The names and SHA-256 values are in each observed JSON file.
3. [Packing](pack.mjs) checks each full field against its commitment before comparing both alternatives with the reference. The portable archive contains all six run records, counts by field and signed Mo bands. It omits the large raw voxel files. Reproduce them before making claims about another species' spatial distribution or applying new cutoffs. Run-length encoding visits each depth separately, then each ring and column. The [field module](../field.mjs) defines the exact strict bounds.
4. [Review](../review.mjs) checks identities including mineral, birth step, position, cell and anchor digest. It rejects a different prefix, changed control, invalid call alignment, inconsistent layer counts, changed gate or invalid map profile. Only the 48 matching identities are compared for growth deltas. Different births retain their own identities even when their random inputs are paired.

A separate set of runs reproduced the terminal fingerprints, all intermediate field commitments and the crystal and engine observations. The final capture additionally retained the simulator's enclosure receipts. For the publication check, the 1,336,320 signed Mo classifications and 65,479,680 paired field comparisons were independently checked against the local full-precision exports.
