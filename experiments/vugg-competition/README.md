# What if one crystal never formed?

**Without the birth of ferrimolybdite #46, #38 grew 7.39481 µm more in the same step. Its neighbor #44 grew exactly the same amount.** All three shared a single mineral score and drew on the same chemistry cell.

This experiment compares two porphyry encounters with three controlled Vugg reruns, alongside the original [MVT burial control](../vugg-packet/README.md). The reader uses saved measurements. A new question about a different birth needs a new simulation.

## Try it

From the Causal Solid repository root, with Node.js 22 or later and no packages, run

```sh
node --test experiments/vugg-competition/competition.test.mjs
node experiments/vugg-competition/run.mjs
```

Open `runs/vugg-competition/competition.html` offline. Start with **#38 without #46**, then choose **#44 without #46**. The charts compare the actual thickness of the layer added during one step. Select **Exhausted zinc** to see how an unchanged result can hide a changed request. `answers.json` holds all six paired answers and four frozen decisions at full precision.

## Three tests of the same question

How much of a positive request became a layer, and which earlier decisions explain the difference?

### 1. A shared supply limits growth

In porphyry cell 843, seed 42, step 116, ferrimolybdite #38 and #44 had grown on molybdenite #22 since steps 88 and 102 respectively. The third crystal, #46, first formed at step 116. That gave us a natural place to branch the run. The two older crystals kept their entire prior histories.

| Crystal | Requested Mo (mg/kg) | Granted Mo (mg/kg) | Grant | Actual growth (µm) | Without #46 (µm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| #38 | 6.62420 | 6.45392 | 97.43% | 280.26382 | 287.65863 |
| #44 | 5.18380 | 5.18380 | 100% | 225.10856 | 225.10856 |
| #46 | 7.46895 | 6.45392 | 86.41% | 280.26382 | Birth withheld |

Each request could draw all its iron and molybdenum from the starting pool alone. Together they requested 19.27696 mg/kg Mo from 18.09163 available. #44 needed less than an equal share. Vugg granted that request in one round. The other two received equal amounts of Mo over two rounds, meeting different fractions of their requests. For both surviving crystals, the pre-allocation fluid, engine entry random state, requested thickness, sigma and initiative matched across runs.

**Why did some Mo remain after a fully allocated round?** The order matters.

| Mo in mg/kg | Recorded | Without #46 |
| --- | ---: | ---: |
| Available at allocation | 18.09163 | 18.09163 |
| Granted | 18.09163 | 11.80800 |
| Returned by #22 after allocation | +0.15352 | +0.15352 |
| Debited by the new layers | −18.09163 | −11.80800 |
| Remaining before the next diffusion | 0.15352 | 6.43715 |

The host lost a 20 µm layer. Its dissolution returned Mo and sulfur to the cell before the first positive debit. It could not change a grant already issued. Both the recorded and alternate runs contain this return. Counting the return as available at allocation, or ignoring it at debit, would give a false account of the event.

The evidence for **influence** is the change in #38's growth when #46 is withheld. The evidence for **material** is the measured reservoir debit for #38's new layer. These records do not identify individual ions or show that any material moved from #46 to #38. They also do not establish that some of the host's returned Mo entered a particular layer.

### 2. A competitor disappears and the blocker remains

At porphyry step 25, cell 500, chalcopyrite #16 grew 116.81580 µm. Tetrahedrite #17 and tennantite #18 each requested a layer on #16, but the fluid had zero zinc. The two positive requests were rationed to zero. Each has its own allocation, skip in the Vugg log, null entry in the second growth pass, and zero zones. Neither reached a formula debit.

With either zinc user withheld at registration, the survivor gained one initiative point and still grew zero. There is an important asymmetry. Without #18, #17 made the same request. Without #17, #18 entered its engine at a different random state and requested **163.41406 µm** instead of **150.81833 µm**. The [tennantite engine](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/61-engines-sulfide.ts#L1434-L1451) draws a random growth factor. That comparison includes the changed draw. It cannot establish the isolated effect of initiative on demand.

### 3. A full grant still produces a thin layer

The [frozen MVT packet](../vugg-packet/README.md) provides the control at step 200, cell 1041. Greenockite #17 received its full allocation for a 22.45447 µm request. Post-allocation burial multiplied growth by 0.12. Vugg appended 2.69454 µm and debited 0.02423 mg/kg Cd. The other greenockite, #8, retained its full layer. No MVT birth intervention was run. Crystal numbers belong to their own scenario and run.

## Ask a question

```js
import {open,query,without} from './experiments/vugg-competition/experiment.mjs'

const experiment=open()
query(experiment,'burial',17)             // recorded, full grant, burial
without(experiment,'molybdenum',38,46)    // paired_rerun, +7.394809651977766 µm
without(experiment,'molybdenum',44,46)    // paired_rerun, zero change
without(experiment,'zinc',18,17)          // request changed, growth stayed zero
without(experiment,'zinc',17,17)          // birth_withheld, no alternate thickness
without(experiment,'molybdenum',38,44)    // outside_frozen_model
query(experiment,'zinc',999)              // unavailable
```

A paired answer links both records and their common pre-step and proposed-birth fingerprints. It distinguishes changes in initiative, engine random state, demand and achieved thickness. The target's absence has no growth delta. A recorded zero grant has a measured zero. Missing evidence and an unsupported intervention have separate statuses.

## What the comparison establishes

The [producer](producer/README.md) starts fresh runs from the seed and withholds one specific proposed birth at registration, preserving the reserved ID and proposal draws. It then lets Vugg compute the rest of that step. Each comparison ends on the birth step. It tests the effect of withholding that registration, including downstream effects on the random sequence. It cannot answer what would have happened over a lifetime if a much older crystal had never formed.

The [review](review.mjs) checks all recorded controls, identity and history, per-reservoir balances, and the [contribution manifest](../vugg-packet/manifest.mjs). Before and after amounts, recorded subtractions, zone bookings, and the complete observed porphyry fluid projection before diffusion must match exactly. The sum of displayed grants can differ from the pool by rounding. At full binary precision, the three Mo grants sum to 18.09163030859412 against 18.091630308594116. The aggregate audit permits eight machine epsilons relative to the larger magnitude. No tolerance changes a decision, creates stock, excuses a negative balance, or classifies a growth difference.

This is a simulator experiment with one seed. A neighbor here shares a chemistry cell. The model supplies no evidence of face-to-face contact, geological rate calibration, or a one-to-one mapping from that cell to a Hilbert volume. The reader has no Vugg dependency and never reruns chemistry or reapplies scores.
