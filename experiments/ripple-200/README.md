# How far did the absence of crystal #46 reach?

The missing crystal gave its two older neighbors an early advantage. **Both finished more than 3 mm shorter.** A later crystal occupied the vacancy, and three arsenopyrites ended up inside a different host. One of those three, #10, retained exactly the same final length and enclosure step in the two ordinary histories.

These are measurements in one [Vugg Simulator](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde) porphyry specimen, SIM 286, seed 42, shape seed 4. The original and alternate runs reproduce the [step-116 experiment](../vugg-competition/README.md), then continue independently to step 200. A third run checks sensitivity to the simulator's shared sequence of random draws.

## Explore the specimen

From the Causal Solid root, use Node 22 or later. No packages, server or simulator are needed to open the recorded results.

```sh
node --test experiments/ripple-200/ripple.test.mjs
node experiments/ripple-200/run.mjs
```

Open `runs/ripple-200/ripple.html`. Try steps **116**, **135**, **147** and **200**. Choose **Align growth draws** to view the separate diagnostic. Change the molybdenum cutoff to see which parts of the cavity have small differences. The companion `results.json` contains the timeline and final comparisons. All differences use the run without #46 minus the recorded run.

## What happened on molybdenite #22

| Step | What the simulator recorded |
| ---: | --- |
| 115 | The two histories have identical state fingerprints, crystal records and diffusion fields. |
| 116 | Withhold #46 at registration, preserving its proposed ID and birth draws. #38 adds 7.39481 µm more and #44 has unchanged growth. Before diffusion only cell 843 differs, in Mo and Fe. After diffusion its four wall neighbors and first inward neighbor also differ. |
| 121 | In the original history, Vugg marks #46 buried. It keeps growing at a reduced rate. It still counts toward the nucleation cap. |
| 133–134 | Without #46, the accumulated leads of #38 and #44 peak at 676.026 and 646.671 µm respectively. |
| 135 | The [birth check](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/85b-simulator-nucleate.ts#L701-L721) counts six eligible ferrimolybdites in the original run and five in the alternate. The cap is six. Only the alternate registers #50, on #22 in cell 843. #50 remains exposed through the end. |
| 146–147 | #44 falls behind at 146, #38 at 147. Both remain behind in every subsequent sample. These steps also match in the draw-aligned check. |
| 169–171 | The original history puts arsenopyrite #8, #10 and #11 inside #38. Both runs without #46 put them inside #47. |
| 200 | Each specimen has 49 crystals. There are 48 shared identities, one withheld birth and one alternate-only birth. |

### Final lengths in millimeters

| Crystal | Recorded | Without #46 | Without #46, draws aligned |
| --- | ---: | ---: | ---: |
| #38 | 33.23816 | 29.99598 | 30.05976 |
| #44 | 25.38633 | 22.09295 | 22.07110 |
| #46 | 3.48122 | Absent | Absent |
| #50 | Absent | 12.50653 | 12.43090 |

The table uses Vugg's c-axis length. The viewer and growth comparisons use accumulated growth in µm, including losses. The two measures need not coincide for every crystal. No comparison subtracts a fictitious zero-length crystal. #50 has its own birth, ID, position and history.

### What size misses

At step 169, arsenopyrite #10 was enclosed in both ordinary runs. Both ended with the same 161 zones by count and the same length of 8.521602642133868 mm. Vugg's [enclosure records](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/85c-simulator-state.ts#L2624-L2690) identify different hosts. In the aligned diagnostic, #10 stayed active one extra step and lost another 20 µm. Its new host remained #47.

| Arsenopyrite | Recorded host / step | Without #46 | Draws aligned |
| --- | --- | --- | --- |
| #8 | #38 / 170 | #47 / 169 | #47 / 170 |
| #10 | #38 / 169 | #47 / 169 | #47 / 170 |
| #11 | #38 / 171 | #47 / 170 | #47 / 171 |

Vugg assigned these relationships by geometric overlap of modeled footprints. An enclosing crystal is a spatial relationship. The records establish no transfer of material from #46 to any of the guests.

## How far the difference reached

The [diffusion grid](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/24-geometry-voxel-grid.ts#L375-L549) has 16 rings × 120 columns × 4 radial depths, or 7,680 voxels. Distance is the shortest number of possible stencil edges from wall cell 843 at ring 7, column 3, depth 0. Columns wrap, rings and depths stop at their boundaries. Deeper slabs update less frequently. These distances locate differences. They cannot recover a particular transport route or a physical radius.

At step 200, **21 of 48 shared crystals** differed in accumulated growth by more than 1 µm in the ordinary pair. In the aligned comparison eight had any numerical difference, but only **three** exceeded 1 µm, namely #38, #44 and #10. All three changes of enclosing host persisted.

| Absolute Mo difference above, mg/kg | Ordinary voxels | Farthest grid steps | Aligned voxels | Farthest grid steps |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 7,586 | 70 | 2,957 | 33 |
| 0.000001 | 4,426 | 64 | 1,487 | 20 |
| 0.001 | 1,587 | 57 | 526 | 11 |
| 0.1 | 154 | 52 | 115 | 6 |
| 1 | 11 | 49 | 6 | 1 |

The table covers **molybdenum only**. At step 200 all 7,680 voxels differed numerically in at least one of 49 diffusion fields in the original pair. In the aligned comparison that count was 2,972. Exact comparisons include floating-point differences. The stricter cutoffs are descriptive choices with no claimed geological significance.

### Why the third run matters

The [ferrimolybdite engine](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/55-engines-molybdate.ts#L65-L86) used one shared random draw for #46 in each of the 85 steps from 116 through 200. Without that call, other crystals can see different draws even with identical local fluid. At step 117 there were already 76 numerically different voxels, compared with 19 in the aligned run. The ordinary streams were 19 draws apart at the end.

The diagnostic reserves #46's one growth draw in its former position after #45. From step 135, #50 uses that slot. The check preserves the usual engine order and actual demand calculations. It verifies matching entry and exit states for every common growth call and identical end-of-step shared RNG states. An unmatched dissolution call at step 170 consumed zero draws. The diagnostic is a deliberate pairing of random inputs. It still allows chemistry, competition, count limits and geometry to interact. It does not isolate diffusion, prove that #50 alone caused the reversal, or establish how common this outcome is across seeds.

## Query and reproduce

```js
import {open,query,summary} from './experiments/ripple-200/experiment.mjs'
const data=open()
query(data,'without',200,10)     // deltaUm 0, hostChanged true
query(data,'without',200,46)     // birth_withheld
query(data,'aligned',134,50)     // not_yet_born
query(data,'without',135,50)     // new_birth
summary(data,'without').survivors
```

The [reproduction instructions](producer/README.md) cover controls, full-precision source fields and the [portable evidence](evidence.json.gz). The reader distinguishes missing observations from a known absent birth. Only the modeled interval from step 115 through 200 is queryable here.
