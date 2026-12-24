# Check the selected counts in Vugg

The four optional simulator processes each begin at the original seed and stop as soon as the requested sample exists. This uses the existing [external loader and pin](../../vugg-packet/producer/source.mjs). See [the six-model producer](../../epistemic-46/producer/README.md) for the upstream files and version checks. Use Windows x64, Node 24.15.0, jsdom 29.1.1 and PowerShell 7.4 or later.

Run from the Causal Solid root with a fresh output directory per instrument threshold.

```powershell
$vugg = 'path/to/pinned-vugg'
$deps = $vugg
$source = 'experiments/measurement-46/producer'
foreach ($case in 'samples','half-mm') {
  $minimum = if ($case -eq 'samples') { '0' } else { '0.5' }
  $out = "runs/check-$case"
  New-Item -ItemType Directory -Path $out -ErrorAction Stop
  foreach ($reading in 1,2) {
    node "$source/sample.mjs" $out $vugg $deps $minimum
    if ($LASTEXITCODE) { throw "Failed at $case reading $reading" }
  }
  node --input-type=module -e "import {readFileSync as read} from 'node:fs'; import assert from 'node:assert/strict'; assert.deepEqual(JSON.parse(read('$out/samples.json')), JSON.parse(read('$source/$case.json')))"
  if ($LASTEXITCODE) { throw "Different $case evidence" }
}
```

The first invocation reads no observation. The second invocation reuses the earlier count. Each invocation writes its prospective receipt (`plan-1.json` or `plan-2.json`) before loading Vugg. The count transcript remains separate. The sampler checks that its in-memory execution reproduces the [previously pinned registration policy](../../vugg-competition/README.md). It uses the original shipped bundle with #46 present and only suppresses registration and announcement of #46 in the alternate. No count logic or draw handling changes. No file in Vugg is edited.

The planner reads only the measurement ID, panel identifier and count. The two transcripts retain the identities and lengths needed for a separate check. [Replay](../study.mjs) verifies the recommendation at each step, then uses the selected model to check the policy digest, origin, step, identities and values against the committed six-model experiment. The reader pins the canonical contents of [the full count](samples.json) and [the limited count](half-mm.json). Rerunning the sampler never changes those pins.
