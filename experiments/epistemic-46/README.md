# Which conclusions depend on a provisional value?

**Two rules reproduce the same observed vugg and predict opposite effects when crystal #46 is removed.** This experiment extends [the 200-step comparison](../ripple-200/README.md). It tests the evidence attached to two inputs of one simulator decision. The receipts and substitution rules are an invented ledger experiment.

## Try it

Use Node 22 or newer in the Causal Solid root. No simulator, server or package install is required to read the evidence.

```sh
node --test experiments/epistemic-46/experiment.test.mjs
node experiments/epistemic-46/run.mjs
```

Open `runs/epistemic-46/assumptions.html`. Select **Six · count buried**, then **Five · exclude buried**. Try matching the growth draws. To inspect a partially answerable question, set the limit to six and the burial rule to **Unknown**. Scroll to the count check. The adjacent `results.json` contains the numeric comparisons.

## One history, two predictions

Vugg SIM 286 counts ferrimolybdite across the specimen. Its [count loop](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/js/85b-simulator-nucleate.ts#L703-L721) excludes dissolved and formally enclosed crystals. Geometric burial alone leaves a crystal in the count. Test two choices independently.

* How many countable ferrimolybdites can the simulator admit? Test five, six and seven.
* Should the `_buried` flag alone free a place? Either retain the shipped rule or skip buried candidates during this count only. The buried crystals still grow and participate in chemistry.

Run each model with #46 present and with its registration withheld at step 116. Withholding preserves the proposed birth, its ID and its random draws. All histories start from the same porphyry seed 42, shape seed 4.

| Observation | Six, count buried | Five, exclude buried |
| --- | ---: | ---: |
| With #46, first different tally at step 122 | 3 | 2 |
| With #46, final length of #38 | 33.238 mm | 33.238 mm |
| Without #46, count check at step 131 | Pass | Block |
| Without #46, birth of #50 at step 135 | Yes | No |
| Without #46, final length of #38 | 29.996 mm | 34.776 mm |
| Effect of withholding #46 | **−3.242 mm** | **+1.538 mm** |

With #46 present, the two counts differ after burial, and so do the caps. Every count verdict agrees. Across all 86 sampled steps from 115 through 200, every retained crystal field, fluid digest and shared RNG end state agrees. Enclosure receipts and terminal simulator fingerprints also match. The rule receipts differ. This comparison covers the recorded projections only.

With #46 withheld, **step 131** distinguishes the decisions. The new permission does not immediately produce a crystal. **Step 135** distinguishes the visible births. Only the six-slot case registers #50. **Step 136** is the first difference in the retained fields of #38 between these two ordinary runs without #46. A measurement of the original final size alone cannot select between these explanations.

## Full sensitivity study

All numbers are final c-axis length **without #46 minus with #46**, in millimeters. The arrow follows the same intervention. The last column is the paired growth-draw diagnostic for #38.

| Limit | Count buried? | #50 born | Δ #38 | Δ #44 | Host of #10 | Δ #38 matched |
| ---: | :--- | :--- | ---: | ---: | :--- | ---: |
| 5 | Yes | No → No | +1.484 | +1.757 | #38 → #38 | +1.805 |
| 5 | No | No → No | +1.538 | +1.805 | #38 → #38 | +1.740 |
| 6 | Yes | No → Yes | −3.242 | −3.293 | #38 → #47 | −3.178 |
| 6 | No | Yes → Yes | +1.669 | +1.601 | #47 → #47 | +1.774 |
| 7 | Yes | Yes → Yes | +1.483 | +1.414 | #47 → #47 | +1.480 |
| 7 | No | Yes → Yes | +1.755 | +1.686 | #47 → #47 | +1.727 |

* **Stable across the tested settings.** At step 116, #38 gains 7.39481 µm when #46 is withheld. The change for #44 is zero.
* **Conditional.** Only the six-slot rule that counts buried crystals makes both neighbors finish shorter. Only that setting switches the enclosing host of all three arsenopyrites #8, #10 and #11. Either single edit to the count or the burial rule can reverse the conclusion.
* **Control.** Both signs and all three host-switch classifications survive matching the shared crystals' growth draws within each pair. The pairing depends on the extra birth in that pair. Compare first divergence **between** models using the ordinary histories. A change of draw pairing can itself alter a diagnostic history.

These are six deliberately chosen settings, one seed and a simulator proxy. Their frequency says nothing about probabilities in nature. The study does not isolate the contribution of #50 from all other downstream effects.

## The three states

The [receipt book](assumptions.mjs) separates an input's value from its justification. The [producer](producer/README.md) reads the book before executing the count rule. Each revision names its slot, scope, unit, parent and content ID. Revising one slot leaves the other head intact.

| State | Meaning in this experiment |
| --- | --- |
| Established | The shipped simulator rule is directly verifiable. Only six and counting buried crystals are established for that scope. Geological calibration remains open. |
| Provisional | A typed working value, source, rationale, alternatives, missing evidence and replacement condition. Repeated use never promotes it. |
| Unknown | No value key. No full trajectory is selected. A frozen count can still be proved when its whole range passes or blocks. |

With a known limit of six and burial unknown, the original step-135 tally is five or six. The verdict is unresolved. Without #46 the tally is five either way, so the count passes. Over the two **complete Boolean alternatives** the final length of #38 without #46 is also identical, 29.996 mm. Its length with #46 could be 33.238 or 28.327 mm. The difference remains unresolved. The integer limit has a wider domain, so three trials cannot resolve an unknown limit.

**A frozen question and a fresh history can have different inputs.** Apply a limit of five to the shipped step-135 census with #46 present and six candidates are visible. Run five from the start and there are only five. The first changed verdict came at step 129 and #49 never formed at step 130. The frozen query evaluates only the count. It never fabricates a draw or a birth.

## Query a receipt

```js
import {simulator, trial, revise} from './experiments/epistemic-46/assumptions.mjs'
import {open, why, compare, effect, sensitivity, frozen, underUnknown}
  from './experiments/epistemic-46/experiment.mjs'

const data = open()
const shipped = simulator()
const proposed = trial(6, true)
const alternate = trial(5, false)
const incomplete = revise(proposed, 'countBuried', {state:'unknown'})

compare(data, shipped, proposed, 'kept')      // new receipts, identical samples
compare(data, proposed, alternate, 'kept')    // first tally change at 122
compare(data, proposed, alternate, 'withheld') // first decision change at 131
why(data, alternate, 'withheld', 200, 50)    // count_blocked at 135
effect(data, proposed, 38, 200, 'aligned')   // paired diagnostic
sensitivity(data, 38, 200)                    // single edits that reverse direction
frozen(data, incomplete, 'kept', 135)        // unresolved
underUnknown(data, incomplete, 'withheld', 200, 38) // independent
```

`why` links the query receipt and the archived capture receipt, the queried encounter and the original birth opportunity. The ancestry list records first use of each relevant count input upstream in that run. This is conservative. A recorded read alone cannot show that the requested feature changed. Use `compare` to inspect a replacement, including first changed decision, observed sample, per-crystal fields and enclosure relationship.

An absent birth is distinct from a withheld registration, a future birth, missing evidence (`unavailable`), an unknown working input (`unresolved`) and a valid value outside the captured grid (`untested`). Identical values may reuse the verified projection under a new justification. The original receipt is retained. The offline reader neither runs chemistry nor resumes a simulation from a checkpoint.
