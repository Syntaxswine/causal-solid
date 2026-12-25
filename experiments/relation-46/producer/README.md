# Reproduce the step-135 intervention

Use the same external [SIM 286 source and runtime](../../epistemic-46/producer/README.md) as the six-model study. The loader checks the LF-normalized simulator inputs from commit `1b8a9dfadc57ec969d69b5081738cd9c2f081cde`. Use Node 24.15.0, Windows x64 and jsdom 29.1.1. No source is written to the simulator.

Run from the Causal Solid root in PowerShell. Choose an unused output path.

```powershell
$root = 'path/to/pinned-vugg'
$deps = $root  # or the package root with jsdom
$out = 'runs/relation-export'
$producer = 'experiments/relation-46/producer'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
foreach ($arm in 'admit','veto') {
  foreach ($mode in 'observe','control') {
    node "$producer/capture.mjs" $arm $mode $out $root $deps
    if ($LASTEXITCODE) { throw 'Capture failed' }
  }
}
node "$producer/pack.mjs" $out
if ($LASTEXITCODE) { throw 'Control mismatch' }
node --input-type=module -e "import {intervention} from './experiments/relation-46/evidence.mjs'; import {readFileSync} from 'node:fs'; console.log(intervention(JSON.parse(readFileSync('$out/intervention.json','utf8'))).pin)"
if ($LASTEXITCODE) { throw 'Evidence mismatch' }
```

Both arms retain the original step-116 omission of #46. The loader checks that policy against the archived execution digest. The veto arm alone omits #50 from the crystal list and suppresses its success log at 135. This happens after proposal and allocation of its ID. All later simulator behavior follows the changed state. No replacement mineral or draw assignment is prescribed.

Each arm runs twice. The uninstrumented control must match the observed run on the terminal simulation fingerprint, full fluid digest, inventory digest, late births and the final length of #38. The admission arm must reproduce the earlier archived withheld projections. Both arms compare every retained step-end projection at 117–134 to the archive. The first #50 proposal is checked after the registration choice, including its unchanged identity, initial fields and random state. The packed records retain projected lengths through 200 and commitments for the full sampled fields. They do not independently reconstruct the chemistry.

The last command checks the canonical digest of the packed evidence against the reviewed pin in [evidence.mjs](../evidence.mjs). Never replace that pin automatically.
