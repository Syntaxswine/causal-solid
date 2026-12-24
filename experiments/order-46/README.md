# Which test goes first?

**At step 139, the test that separates 9 of 15 pairs must precede the one that separates 14.** In the paired-section exercise, doing them in that order identifies every model. Reversing them destroys the only remaining evidence that could distinguish two models predicting opposite effects on #38.

This is a bounded control on the [measurement planner](../measurement-46/README.md). It uses the [same six recorded histories](../epistemic-46/README.md) for Vugg SIM 286, porphyry seed 42 and shape seed 4. The measurement times, prices, simultaneous handling of the two specimens, and effects of each procedure are **invented**. We never simulate a cut or claim that a laboratory section would recover a complete census.

## Try both orders

From the repository root with Node 22 or later, run

```sh
node --test experiments/order-46/*.test.mjs
node experiments/order-46/run.mjs
```

Open `runs/order-46/order.html`. **Same step** starts with both specimens intact. Inspect **B** and choose **5 / 6**. Restart and instead take **A**, choose **18.3 mm**, then take **B** with the same **5 / 6** result. Repeat with **17.9 mm**. The second reading has not changed. Its ability to identify the model depends on the earlier length measurement.

**Save receipt** exports the prospective decision, including alternatives and each possible post-measurement state. Earlier decisions are available from the buttons above the specimens. Changing the design starts a fresh exercise. The report in `results.json` includes seven policies, 42 masked walks, the reverse-order control, the alternative to sectioning and a commitment. The generator writes the individual receipts beside it.

## What the records say

Each model specifies a specimen-wide ferrimolybdite nucleation limit and whether a buried crystal occupies a slot. The observer always excludes buried and dissolved crystals and counts lengths **at least 1 mm**. In this experiment, “exposed” means the recorded burial and dissolution flags are both false. A length reading uses #38's c-axis rounded to the nearest 0.1 mm. The original specimen keeps #46. The second withholds its registration at step 116.

| Model | A · length with #46 at 139 | B · paired count at 139 | C · paired count at 140 | Δ #38 at 200 |
| --- | ---: | ---: | ---: | ---: |
| 5-count | 18.3 mm | 4 / 5 | 4 / 5 | +1.484 mm |
| 5-skip | 18.3 mm | 5 / 5 | 5 / 5 | +1.538 mm |
| 6-count | 18.3 mm | **5 / 6** | **5 / 6** | **−3.242 mm** |
| 6-skip | 17.9 mm | **5 / 6** | **6 / 6** | **+1.669 mm** |
| 7-count | 17.9 mm | 5 / 7 | 6 / 7 | +1.483 mm |
| 7-skip | 17.9 mm | 6 / 7 | 7 / 7 | +1.755 mm |

Paired readings always give the count **with #46 first, without #46 second**. The last column is the length without #46 minus the length with #46 in the original undisturbed histories. These are predictions attached to the competing models. A cut specimen has no continuing growth trajectory here. The paired growth-draw diagnostic must agree on every instrument reading. It supplies no extra evidence.

**Why waiting works.** In the original six-slot model where burial frees a place, unburied #50 grows from 0.909 mm at 139 to 1.085 mm at 140. It becomes detectable. The other six-slot model has no such crystal in the original run. [The crossing check](study.mjs) inspects #50 only after the policies are fixed. The planner never measures #50 directly.

## Three observation times

Both specimens start at step 139. Only the following one-use appointments are offered. They deliberately restrict the much larger [archive menu](../measurement-46/panel.mjs). This makes it possible to inspect every complete strategy. A missed appointment cannot be reopened.

| Step | Action | Evidence | Price before setup | Physical effect |
| ---: | --- | --- | ---: | --- |
| 139 | A | Length of #38 with #46 | 2 | Preserve |
| 139 | B | Both whole-vugg counts | 12 | Consume both after fixing the snapshots |
| 140 | C | Both whole-vugg counts | 12 | Consume both after fixing the snapshots |
| 157 | D | Length of #38 with #46 | 2 | Preserve |
| 157 | E | Count cell 843 without #46 | 1 | Preserve |
| 157 | F | Count cell 840 without #46 | 1 | Preserve |

The first reading of the withheld specimen adds two units once. A paired census is one indivisible procedure with two billed components. It reveals both values together. The technique preserves the **pre-cut** reading by assumption. Changing the chemistry before measurement would invalidate that assumption and is outside this schedule.

**Wait** costs zero units and advances each living specimen to the next listed appointment. It records elapsed steps, expires opportunities and returns no reading. No other action advances time. The shared clock and mandatory wait are a change from the earlier experiment with independent clocks. Time is constrained by a deadline. The price of an earlier or later result in real life remains open.

## Controls and decisions

| Exercise | Goal and limits | Best guaranteed strategy |
| --- | --- | --- |
| Same step | Identify the model by 139, 16 units | A then B. B first consumes both and can leave the six-slot pair inseparable. |
| Read-only control | Same prices, data and time | Both orders work. B first needs A only for 5 / 6. |
| Wait one step | Identify by 140, 16 units | Wait, then C. All six give different answers for 14 units. |
| Keep both intact | Identify by 157, 5 units, sections forbidden | Wait twice, then D. Stop at 22.8 or 21.0 mm. At 22.7 mm take E. At 21.1 mm take F. |
| Necessary cut | Identify just the limit by 139, 14 units, paired procedure | B is the only guaranteed route. The 5 / 6 result identifies limit six and sacrifices the burial rule and the direction of #38's change. With 16 units, A before B preserves the distinction. |
| Effect on #38 | Predict just the sign by 139, 16 units | A first. At 17.9 mm all survivors predict longer, so stop. At 18.3 mm take B. |
| Separate cuts | Identify by 139, 14 units | Section the withheld specimen first. If its count is six, take A on the intact original. At five or seven, section the original. |

The last control changes the procedure menu. Each count can now be obtained for six units independently at 139. The withheld section (`Bw`) separates the three possible limits. The six-slot branch costs ten units total and spares the original. The other branches cost fourteen. Taking the original section (`Bk`) first can still destroy the crucial comparison. The necessity of a **paired** sacrifice depends on whether the procedure can be separated.

## How a decision earns its receipt

1. The [schedule](schedule.mjs) takes only stable individual readings from the pinned panel. The [planner](planner.mjs) groups the still-possible models by what the chosen instrument would actually report. A paired reading is an ordered tuple. A wait has one branch with no observation.
2. For each possible result the planner tries every available informative reading and every wait. A strategy must reach the selected goal on **all** branches. Choices on separate branches may differ only after their observations do. A constant measurement costs money and cannot open access, so the optimal search skips it. Its forced continuation can still be inspected. The result `no_guarantee` retains all competing explanations.
3. Score a complete strategy by its worst terminal world, then its second worst, and so on. Within each world minimize, in order, permanently unanswerable surviving pairs, specimens consumed, total units spent, completion step and number of tests. A deterministic ordering of the decision trees breaks exact ties. The priority order is a design choice. There are no probabilities. The immediate pair split is reported separately.
4. A test is **physically possible** when its specimens survive and the appointment remains unused and unexpired. **Admissible** also requires the current deadline, permission and remaining money. A future appointment may require waiting. A distinction is **restricted** if a physical witness exists but no such reading is currently affordable or permitted. A pair is permanently **unreachable within this schedule** only when no remaining physical reading distinguishes it. Here waiting only advances time and measurements only preserve or remove access, so a single possible witness suffices for pairwise reachability. Simultaneously settling every pair still requires a complete decision tree.
5. Only pairs whose two members both survive an observation can become newly lost. Each loss names the last available witnesses and the conflicting predictions. Eliminated models never count as sacrifices. The receipt records both specimen states, remaining appointments, rejection reasons, and references to each survivor's continuing step-end frames in the pinned evidence. A consumed specimen gets a null reference.
6. The planner also searches for a complete alternative under the same restrictions that leaves a superset of both physical and admissible test IDs for **every** possible starting world and loses no additional model pair, with a strict improvement somewhere. This is a separate check from the priority order. For example, examine C at 140 with a deadline of 157. Waiting to use D and its conditional local scans can answer the same question while preserving both specimens.

The comparison covers this finite menu, exact readings and closed set of histories. It does not value unmodeled questions, permit replacement specimens or calibrate geology. The [independent oracle](oracle.test.mjs) drops consumed and expired appointments directly, jumps to future times, and checks whether any complete strategy fits each of 1,080 combinations of design and budget. [Order tests](order.test.mjs) separately verify the measured inputs, counterexamples, missing readings and receipt replay.

## Replay a decision

```js
import {schedule} from './experiments/order-46/schedule.mjs'
import {futurePlanner} from './experiments/order-46/planner.mjs'

const planner = futurePlanner(schedule())
const a = {id:'A',value:[183]}   // integer tenths of a millimeter
const b = {id:'B',value:[5,6]}
planner.plan({},[a,b]).answer    // 6-count
planner.plan({},[b,a]).reasons   // consumed_kept
planner.plan({},[b]).before.unreachable
planner.plan({deadline:157},[{id:'wait'},{id:'wait'}]).recommended // D
const r = planner.receipt({goal:'limit',budget:14})
planner.verify(JSON.parse(JSON.stringify(r)))
```

Use `schedule('preserve')` for the read-only control or `schedule('separate')` for independent cuts at 139. A receipt is a conditional plan. Replaying it against the trusted schedule verifies consistency, including the post-state and alternative policy. It does not authenticate the origin of a supplied observation.
