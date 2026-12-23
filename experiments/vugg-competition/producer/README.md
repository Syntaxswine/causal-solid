# Reproducing the paired runs

The [reader](../experiment.mjs) needs no external data. The following procedure independently exports the porphyry cases. It uses the [original input loader and version checks](../../vugg-packet/producer/source.mjs) and the pinned [Vugg Simulator](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde) files. Keep the simulator checkout separate. Nothing is built or written there.

Use Windows x64, Node 24.15.0, jsdom 29.1.1 and PowerShell 7.4 or later. The loader checks the LF-normalized simulator inputs against their trusted digest before using the shipped inline bundle and Vugg's headless harness. The same [MVT producer instructions](../../vugg-packet/producer/README.md) describe dependency roots and reproducing the original control. The MVT packet and its pins are reused directly.

From the Causal Solid root, set the two paths below. Use a new output directory. Run one process at a time.

```powershell
$vugg = 'path/to/pinned-vugg'
$deps = $vugg   # or a separate checkout with jsdom installed
$producer = 'experiments/vugg-competition/producer'
$out = 'runs/competition-export'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
$names = 'molybdenum','molybdenum-without-46','zinc','zinc-without-17','zinc-without-18'
foreach ($name in $names) {
  foreach ($mode in 'control','observe') {
    node "$producer/capture.mjs" $name $mode $vugg $deps > "$out/$name-$mode.json"
    if ($LASTEXITCODE) { throw "Capture failed for $name $mode" }
  }
}
node "$producer/pack.mjs" $out > "$out/competition.json"
if ($LASTEXITCODE) { throw 'Packing failed' }
node --input-type=module -e "import {open} from './experiments/vugg-competition/experiment.mjs'; import {readFileSync} from 'node:fs'; console.log(open(readFileSync('$out/competition.json')).molybdenum.parity)"
if ($LASTEXITCODE) { throw 'Published evidence mismatch' }
```

The last command must print `matched`. It checks the [published commitments](../experiment.mjs) over the complete parsed bundle and combined projection. Packing does not update the commitments. Two separate exports of all ten inputs and the packed JSON reproduced byte for byte on the authority runtime.

## What changes in a rerun

All five porphyry cases use SIM 286, seed 42, shape seed 4. Each fresh simulation ends on step 116 or 25. The two baseline controls run the original production bundle. The other three controls apply just the specified intervention to a private copy in memory.

The [capture](capture.mjs) retains Vugg's proposal, ID reservation, chosen substrate and random draws. At the [registration point](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/85b-simulator-nucleate.ts#L490-L499) it withholds one newborn by step and ID, and suppresses the corresponding announcement. The rejected proposal never enters the crystal list, engine calls, allocation or layer history. No existing crystal is erased and no reagent is manually replenished. The engine, scoring, allocation, dissolution, budgeting and growth code are unchanged. Later draws can shift when an engine call disappears.

For each case, the observed run uses the same policy with additional passive checks. The exported executable digests distinguish original, veto-only and instrumented bundles. Each pair must agree on the terminal Vugg fingerprint, target identities, per-crystal zone-history digests, bookings, returned inventory and any explicit skip reason. Intermediate evidence such as the random state, pass-two null and pre-debit fluid is available only from observation. The controls do not independently attest to every intermediate value.

[Review](../review.mjs) then checks each rerun against its baseline. It requires the same run inputs, pre-step fingerprint, older crystals' histories, proposed birth through the registration point, surviving identities and host positions, prior diffusion, opening fluid and intervening returns. Only the matching proposed birth is missing. The checks deliberately admit changes in later engine draws, initiative and demand.

The [shared observer](../../vugg-packet/producer/observe.mjs) records the actual calls at fixed anchors in the pinned bundle. It supports these cells with any witnessed negative returns preceding their first growth debit. Other orderings, rejected requests without an explicit log and null sentinel, or an unknown simulation version require separate evidence and checks. No synthetic competitor or second evaluation is used to fill those gaps.
