# Reproduce the two Vugg exports

The [consumer](../adapter.mjs) uses only repository files and Node built-ins. This optional producer runs the trusted external simulator twice in separate processes. It neither builds nor writes the simulator checkout.

Use Windows x64, Node 24.15.0 and jsdom 29.1.1, the environment used for the original MVT capture. Supply [Vugg Simulator 1b8a9df](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde) with its shipped `index.html`, `tools/_harness.mjs`, `tools/three.module.js` and top-level data files. The producer checks an ordered digest of the LF-normalized file contents and refuses a different version. The original input blobs were checked against the Git tree. A separate dependency root may be passed after the checkout if it supplies jsdom.

From the Causal Solid root in PowerShell 7.4 or later, point `$vugg` at the external checkout. Use a fresh output directory. Each process writes JSON on stdout and diagnostics on stderr.

```powershell
$vugg = 'path/to/vugg-simulator'
$producer = 'experiments/vugg-packet/producer'
$out = 'runs/vugg-export'
New-Item -ItemType Directory -Path $out -ErrorAction Stop
node "$producer/capture.mjs" control $vugg > "$out/control.json"
if ($LASTEXITCODE) { throw 'Control failed' }
node "$producer/capture.mjs" observe $vugg > "$out/observed.json"
if ($LASTEXITCODE) { throw 'Observation failed' }
node "$producer/pack.mjs" "$out/control.json" "$out/observed.json" > "$out/packet.json"
if ($LASTEXITCODE) { throw 'Packing failed' }
node --input-type=module -e "import {open} from './experiments/vugg-packet/adapter.mjs'; import {readFileSync as read} from 'node:fs'; console.log(open(read('$out/packet.json'),read('$out/control.json')).parity)"
```

The final command must print `matched`. It uses the existing pins, so neither process can choose its own expected result.

## Observation boundary

1. [Source loader](source.mjs) uses the Vugg headless harness in memory with its input changed from a dist build to the shipped inline bundle. The original file-asset shim provides the scenario, mineral, thermo and narrative data. Both processes call `_agentHeadlessRun('mvt', {seed:42, steps:200})`. The authored shape seed is 3.
2. **Control** runs the unmodified bundle and reads the simulator's final state fingerprint plus the last stored zone of crystals 5, 8, 17 and 86. Each must actually have appended a positive zone at step 200. This export deliberately targets those four known records.
3. **Observe** inserts [read-only observers](observe.mjs) into a separate, in-memory copy. Each insertion checks an exact source location. The observers read Vugg's numerical intermediates at the end of step 199 diffusion, at the step boundary, during cell competition, before and after burial, at the fill check, in the formula budget and after the append. They call the simulator's native fingerprint and fluid projection routines for state identity. They never call a mineral engine, saturation function or allocator a second time. The debit is the difference between Vugg's own before and remaining reservoir values. These are simulator numbers, with no conversion to geological mass.
4. [Packing](pack.mjs) refuses any disagreement in run identity, terminal state or selected zone receipts. The reader verifies the production allocations, measured debits against the booked inventories, the sequence of reservoir balances, the complete manifest and the pinned projection. The simulator's intermediate values remain observations of this run. The independent control cannot certify an intermediate that Vugg does not retain.

This is a deliberately narrow witness. A future Vugg version, different cell, rejection, dissolution, trace-only debit or genuinely rationed claim needs a reviewed capture and corresponding checks. The current reader never silently updates pins.
