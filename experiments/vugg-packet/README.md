# One cell, four Vugg growth decisions

**Can Causal Solid read an actual production decision without running the chemistry or assigning it to an invented surface?** This read-only adapter checks one group from the [MVT-200 run](../hilbert-volume/README.md). It implements the frozen comparison boundary in the [mineral initiative proposal](../../proposals/2026-12-21-mineral-initiative-surface-barriers.md).

## Result

The pinned Vugg run at step 200 assigned all four positive requests in chemistry cell 1041 their full graduated allocation. Three mineral scores served four crystals. The two greenockites had the same score and different requests. A later crystal-specific decision further changed one of them.

| Crystal | Vugg σ | Initiative | Requested µm | Allocation | Appended µm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Galena #5 | 1.54451 | 18.91594 | 99.58072 | 100% | 99.58072 |
| Greenockite #8 | 1.79871 | 21.57369 | 19.69994 | 100% | 19.69994 |
| Greenockite #17 | 1.79871 | 21.57369 | 22.45447 | 100% | 2.69454 |
| Barite #86 | 1.03389 | 17.18657 | 0.55063 | 100% | 0.55063 |

**Where did the difference enter?** The [growth loop](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/85-simulator.ts) applied a burial multiplier of 0.12 to #17 after allocation. The observer recorded the raw engine thickness on either side, 4.490893867484298 and 0.5389072640981158. Vugg's time scale was 5. The cavity fill multiplier was 1. The formula budget accepted the resulting 2.6945363204905792 µm.

For #17 the allocation listed **0.201928551857564 mg/kg Cd**. The actual Cd reservoir went from **0.7112601529471736** to **0.687028726724266** mg/kg, a debit of **0.024231426222907637 mg/kg**. Capacity was finite. The recorded Cd ceiling at the budget call was 79.09217962672066 µm, well above the final request. Calling this a stock shortage would give the wrong causal answer.

## Open the record

The consumer needs only Node.js. From the repository root, run

```sh
node --test experiments/vugg-packet/packet.test.mjs
node experiments/vugg-packet/run.mjs
```

Open `runs/vugg-packet/growth.html` offline. Expand a crystal to compare the reservoir debit with its allocated quantity and inspect the exact records. The same command writes `projection.json`. All table values above are rounded for display.

```js
import {open,query,whatIf} from './experiments/vugg-packet/adapter.mjs'

const view=open()
const receipt=query(view,17)
console.log(receipt.score,receipt.candidate.capacity,receipt.candidate.debits)
console.log(whatIf(view,17,['unbury']).status) // outside_frozen_model
```

The [reader](adapter.mjs) verifies the pinned [packet](packet.json) and [unmodified control](control.json), then [checks parity](parity.mjs) before exposing an immutable view. The pins are SHA-256 commitments to canonical JSON using the project's existing stable object-key ordering. Array order is significant. These checks establish identity relative to this reviewed checkout. They do not establish external authorship.

A query needs a crystal ID because the two greenockites share a score. A missing candidate returns `unavailable`. A read with no changes returns the recorded event. Every nonempty edit list returns `outside_frozen_model` without a hypothetical result. This is distinct from a search proving a goal unreachable under the [synthetic repair rules](../surface-initiative/README.md). A new physical decision needs a new simulator run.

## What the packet preserves

| Evidence | Scope and treatment |
| --- | --- |
| Run and state | Vugg commit, exact normalized source and model digests, SIM 286, MVT, seed 42, shape seed 3, step 200. Native fingerprints before step 200, before cell allocation, immediately before each sequential formula debit, and after the run. The packet includes local fluid projections. The fingerprints identify the larger states without embedding a restart image. |
| Transport | Before and after the preceding step's grid diffusion at boundary voxel (ring 8, cell 81, depth 0), plus the grid rate and the check that allocation read the same fluid object. These are cell observations. No per-face flux or invented transport multiplier is inferred. |
| Drive | The production engine issued a positive candidate. Vugg's σ, local temperature, original modifier reasons and score travel together. Physical Ω and free-energy affinity remain null. |
| Initiative | The [scorer](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/43-initiative.ts) uses a mineral category for surface energy. The competition modifier depends on the active minerals in this chemistry cell. Each crystal references its mineral's score in this cell. No physical face inherits that score as its own measurement. |
| Allocation | The [shared budget](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/44-graduated-competition.ts) records demand, granted quantities, scaling, limiting species and rounds per crystal. It is a separate operation from the score modifier named competition. |
| Application | Actual burial flag and multiplier when applied, fill scope, each [formula reservoir](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/19-mineral-stoichiometry.ts), coefficient, available amount, demand per µm, supported thickness, before/after values, measured debit, zone index and booked inventory per µm. Sulfide and sulfate retain distinct reservoir IDs. |

The [manifest](manifest.mjs) names 30 observations at their source stages. A scalar carries its original value and a compound receipt carries its digest. Each appears once with zero further applications in Causal Solid. The simulator's aggregate is copied directly. The actual greenockite temperature term (+2) and competition term (−2) cancel. Tests reject duplicating or dropping both, reassigning a term to a surface, changing individual debits, or substituting evidence behind an unchanged verdict.

## Reproduce from Vugg

The [optional producer](producer/README.md) is separate from the reader. Two pairs of fresh processes produced byte-identical control, observation and packet files. With and without observation, the simulator's terminal fingerprint and the four selected committed zones agreed exactly. The production zone supplies the independent check on accepted thickness, allocation and booked inventory. Intermediate capacities and modifier values come from the observed run.

## Boundary

The [three growth fixtures](../vugg-competition/README.md) reuse this record as a burial control and add separate porphyry evidence for partial grants, explicit skips and reruns with one birth withheld.

This is a parity test for four appended zones in a single selected cell, including one post-allocation reduction. All four grants were full. It does not exercise a binding shared-reagent limit, a rejected candidate or a counterfactual rerun. It does not map a chemistry cell to a Hilbert node, infer a microscopic growth surface or validate geological rates. Neither the simulator nor the existing synthetic growth scheduler depends on the adapter.
