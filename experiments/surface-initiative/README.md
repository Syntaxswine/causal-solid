# Four coatings and one packet

**What would have let the wall grow?** At wall contact `F022567` in the [MVT-200 reconstruction](../hilbert-volume/README.md), greenockite owners 32, 21, 11 and 8 each intercept the direct path from the fluid point. The same owners also contribute 20 faces inside the proposed cube. One intervention removes one coating owner, including every intersecting face.

This implements the first compatibility and ledger slice of the [mineral initiative proposal](../../proposals/2026-12-21-mineral-initiative-surface-barriers.md). Geometry comes from the frozen simulator display. The chemistry, interventions and allocation rule are invented controls.

| Two competing sites | Draw at 25% | Draw at 50% |
| --- | --- | --- |
| Any of the four coatings present | Galena #5 gets P1 | Galena #5 gets P1 |
| All four removed | The wall gets P1 | Galena #5 gets P1 |
| Smallest change to admit the original wall | Remove all four | Remove all four |
| Smallest change to give the original wall P1 | Remove all four | No solution using these edits |

At 50%, both sites can bid once the wall is clear. Their equal intervals are [0, ½) and [½, 1), so the same draw still selects galena. The winning site alone cannot tell us whether the wall was blocked or lost an open competition.

## Run and inspect

From the repository root with Node 24.15.0, no dependencies are needed.

```sh
node experiments/surface-initiative/run.mjs
node --test experiments/surface-initiative/initiative.test.mjs
```

Open `runs/surface-initiative/coatings.html` offline. Try **Remove nearest** four times, then switch to **50%** and inspect the recorded wall encounter. The schematic reads the computed trials. The same command writes the [evidence summary](evidence.json), all 32 two-site records in `two-site.json`, and the two pulses, checkpoints and ancestry in `six-probe.json`.

### Ask a specific question

```js
import {input,scene} from './experiments/surface-key/specimen.mjs'
import {initial,pulse,whatIf} from './experiments/surface-initiative/pulse.mjs'
import {query} from './experiments/surface-initiative/repairs.mjs'

const world=scene(input(),null,[22567,70483])
const before=initial(world)
const options={draw:[1,2]}
const {record}=pulse(world,before,options)
const answer=query(record,'F022567')
console.log(answer.outcome,answer.causal.access,answer.counterfactual)
const [remove]=answer.counterfactual.admission.sets
console.log(whatIf(world,before,options,remove))
```

- **Outcome** gives admission, the exact interval and the packet, if any. A lost draw preserves a successful admission.
- **Causes** include the hard gates, contribution ledger, all witnessed coatings, covers and collisions, and the rival bids. The nearest hit is diagnostic. A missing site returns `unavailable`.
- **Counterfactuals** give all inclusion-minimal sets separately for admission and allocation. `[[]]` means the goal already holds. `[]` means the permitted changes cannot achieve it. `removalAloneSufficient` tests admission and `removalAloneWins` tests allocation. Both are null for causes outside the intervention model.

## One pulse in order

1. [Survey the surfaces](sites.mjs) using the same contact, support and cubic geometry as [One key, two surfaces](../surface-key/README.md). Each registered opportunity has its own ID independent of the number of fragments, source locator, attachment frame, proposed square patch, owner, support chain, occupancy and shared chemistry cell. The earlier history of a frozen host is unavailable. The footprint contributes either its full area or zero accessible area under this direct-path rule.
2. Check the entire path and cube even when another gate already failed. Combine faces by physical owner, keeping distinct path and volume witnesses. A behind-wall label and an unsupported footprint are separate reasons. The small candidate tubes inherit the previous experiment's reach bound.
3. [Evaluate all bids](ledger.mjs) on the same broth. The fixture requires a matching slot height, stock, positive drive, positive local transport and geometric admission. For an admitted site the invented weight is `(5 − barrier) × affinity factor × drive × remaining packets × transport × exposed area / 230400`. Default barrier is 0, the other factors are 1, and area is in µm². Real affinity and unmodeled mechanisms remain null. Explicit nulls in required fixture controls fail validation.
4. Order by physical opportunity ID, assign half-open intervals and compare the declared rational draw by integer cross-products. One pulse offers one packet. Simultaneous shared stock lasts through evaluation. Only the chosen site consumes a neutral PbS unit. The next pulse sees the debit and all new geometry, including the new cap. Packet origin and support history remain separate.
5. [Search alternate worlds](repairs.mjs) from the same pre-state before publication. Each edit either removes one evidenced coating owner's surface geometry globally or restores one site's zero transport to unit access. The same draw and broth apply to every replay, including rivals. Try every subset in increasing size and keep a successful set only if it contains no smaller successful set. This supports multiple answers and nonmonotone changes of winner. Search refuses more than 12 editable causes.
6. [Commit the event](pulse.mjs) with separate outcome, causal and counterfactual records. A physical commitment covers the source, registered probes, key, rule version, history, exposure, exact weights, draw and deposit identity. A second checkpoint digest covers the actual layout's floating-point geometry. Use `replay(world,before,options,record)` before trusting a saved record. It regenerates the race and compares the contribution multiset and full testimony.

## What the checks establish

- The [study](study.mjs) reloads all 314,209 source triangles and regenerates the pinned 16³ and refined Hilbert layouts. It tests 16 coating subsets × 3 representations × 2 traversal orders for **each** draw. Every recorded repair is checked against the separately generated table of physical subsets. An independent full-source ray and separating-axis calculation checks the four hits and 20 intersections.
- The open wall and galena probes split into four and three fragments. Their weights stay 4 and 5 in the unequal-barrier control. The exact 480 × 480 µm footprint is authoritative. Cumulative fragment shares are rounded in canonical order and reconciled to that total. Using raw coverage for equal weights changes the 50% winner across layouts (wall, galena, wall). Conserved measure selects galena in all three.
- In the six-probe run a second, clear wall competes alongside the coated wall and galena. At 25%, clearing the coated wall admits it but the clear wall still wins. With two initial packets the clear wall takes P1, then its new cap takes P2. The second deposit has support through the first and distinct material ancestry.
- The [tests](initiative.test.mjs) also exercise finite stock, obstruction by the same owner, simultaneous gate failures, rival access, two moderate opportunities against one stronger opportunity, and duplicated or omitted signed contributions that cancel. The multiset check uses synthetic terms.

## Boundary

This is a bounded set of probes on the full source geometry. The IDs are declared for these footprints and their descendants. The controls do not infer a population of sites from a mesh. Coating removal is a hypothetical intervention with frozen broth and no release of dissolved material. The model cannot search for alternate fluid routes or remove the supporting crystal. A missing observation is never an instruction to remove a coating.

Live Vugg chemistry, the frozen Vugg comparison packet (proposal test 12), imported modifier accounting beyond the synthetic control for test 14, multi-mineral competition and geological calibration remain open.
