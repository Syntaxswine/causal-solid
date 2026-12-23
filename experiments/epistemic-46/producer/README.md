# Recreate the 18 histories

This optional producer uses the same [pinned loader](../../vugg-packet/producer/source.mjs) and [external simulator](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde) as [the ripple study](../../ripple-200/producer/README.md). Its contract requires Windows x64, Node 24.15.0, jsdom 29.1.1 and the LF-normalized Vugg inputs from commit `1b8a9dfadc57ec969d69b5081738cd9c2f081cde`. Keep the simulator separate. Nothing is written there.

Run from the Causal Solid root in PowerShell 7.4 or later. Choose an unused output directory. Allow 50 MB for local exports and several minutes for 36 fresh processes.

```powershell
$vugg = 'path/to/pinned-vugg'
$deps = $vugg  # or the dependency root that supplies jsdom
$out = 'runs/epistemic-export'
$producer = 'experiments/epistemic-46/producer'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
node "$producer/plans.mjs" $out
if ($LASTEXITCODE) { throw 'Plan generation failed' }
$books = Get-ChildItem -LiteralPath $out -Filter '*.json'
foreach ($book in $books) {
  foreach ($side in 'kept','withheld','aligned') {
    foreach ($mode in 'control','observe') {
      node "$producer/capture.mjs" $book.FullName $side $mode $out $vugg $deps
      if ($LASTEXITCODE) { throw "Capture failed for $book $side $mode" }
    }
  }
}
node "$producer/pack.mjs" $out
if ($LASTEXITCODE) { throw 'Packing failed' }
node --input-type=module -e "import {open} from './experiments/epistemic-46/experiment.mjs'; import {readFileSync} from 'node:fs'; console.log(open(readFileSync('$out/evidence.json.gz')).schema)"
if ($LASTEXITCODE) { throw 'Different evidence' }
```

The final command checks the publication pin over decompressed JSON. A new archive cannot replace that trusted digest automatically. The expected schema is `epistemic-46/1`.

## Evidence boundary

1. [Generate the books](plans.mjs) before the runs. [Capture](capture.mjs) validates both receipt chains and refuses a missing or untested working value. Reproduce the committed step-116 registration policy exactly, then adjust only the ferrimolybdite count gate in memory. Six and count leaves the shipped gate unchanged. Exclusion skips a buried candidate at the increment. Each book has its own execution and evidence commitments.
2. Run 200 steps from seed in each process. Each policy has a control without observation taps. Its terminal Vugg fingerprint, final crystal projection, full fluid digest and post-intervention enclosure records must match the corresponding instrumented run. The step-115 prefix and both ordinary step-116 fingerprints must match the earlier publication. For the original six/count setting, check all three histories against [ripple-200](../../ripple-200/README.md).
3. Capture the entire count scan as actually visited, the verdict and any production draw or proposed birth. The shipped loop can stop early. The [verifier](../review.mjs) demands that these particular observations saw every candidate, checking the scan against prior births and step-end burial flags. Here no ferrimolybdite is dissolved or formally enclosed, no burial precedes the first sampled frame, and no other filter changes the count verdict. These are specimen-specific checks. Do not infer a full census from a truncated count in a different vugg.
4. Keep 86 step-end observations from 115 through 200, 116 count calls from 85 through 200 and the original geometric enclosure receipts from step 116. Crystal projections retain birth, position, anchor digest, cell, mineral, activity, burial, dissolution, length and accumulated growth. The fluid digest covers 7,680 cells × 49 little-endian Float64 values in the [same order](../../ripple-200/producer/README.md) as the earlier study. It supports equality checks. Spatial queries would require the underlying arrays.
5. The [paired diagnostic](draws.mjs) reserves #46's growth draw after #45. When buried crystals count, the sole additional registration without #46 is #49, #50 or #51 at limits five, six or seven respectively. Give that one birth the reserved draw. When burial frees a slot, no extra birth appears, so leave the draw unused. These are measured assignments for this fixture. Verification checks their actual identities, every shared growth call's entry and exit state and the end-of-step RNG state within each pair. Extra or missing ordinary calls may consume zero draws only. The diagnostic must preserve the ordinary withheld count, draw and proposal history. Its assignment is conditional on the model, so it does not synchronize different models with each other.
6. [Pack](pack.mjs) verifies the books, commitments, observed results and controls before compression. Opening the published archive authenticates the retained records and repeats structural checks. Full reproduction requires the external producer.

The ordinary controls and observations were also run separately before binding the books. All 24 run records reproduced exactly after accounting for the added receipt field. After adding the diagnostic, the six additional kept observations reproduced their original measurements with engine entries added. The published archive retains one instrumented run and one control for each of 18 histories.
