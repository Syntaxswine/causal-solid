# What should we measure next?

The follow-up [measurement order experiment](../order-46/README.md) tests whether taking the same measurements in reverse order destroys a distinction, when waiting helps, and what to do when cutting is necessary.

**Starting with all six models, count unburied ferrimolybdite crystals throughout the vugg at step 139 with #46 present.** The four possible readings separate 13 of the 15 model pairs. At most two models remain. A single follow-up in a second run separates either remaining pair.

**If we already have the original recorded history**, it fits two models. Go directly to the run where #46's registration was withheld. Count unburied ferrimolybdites in chemistry cell 843 at step 135. Two favor five slots with burial freeing a place. Three favor six slots with burial still occupying a place.

This is an experiment in choosing observations. The [six-model study](../epistemic-46/README.md) already contains both histories. We deliberately hide the source label and reveal readings one at a time. Once those two counts are known, there is no residual model ambiguity in this panel.

## Try it

Use Node 22 or later from the Causal Solid root. The reader uses the committed evidence and Node built-ins.

```sh
node --test experiments/measurement-46/measurement.test.mjs
node experiments/measurement-46/run.mjs
```

Open `runs/measurement-46/measure.html`. **Use recorded count** follows the simulator, one observation per click. The numbered buttons let you choose another outcome. Try **With #46 only** after the first recorded count, then enable both runs. Changing the detection floor or switching acquisition modes starts a fresh study.

**Measurement receipt** shows every outcome and its consequence for #38. Download the prospective plan with **Save JSON**. The dropdown keeps earlier plans available. The two local plans also appear in `receipt-843.json` and `receipt-843-half-mm.json`. The companion `results.json` contains rankings, trees, challenges, observed transcripts, cost scenarios and a commitment.

**Plan with costs** asks whether we can afford to finish. Leave sectioning enabled and the budget at six. Switch **Plan for** between **Next reading only** and **Every possible outcome**. Try a count of 5 in the first case or a length of 22.7 mm in the second. Both keep the same two models.

Run both sets of checks with `node --test experiments/measurement-46/*.test.mjs`.

## What a measurement receipt means

The [contract](protocol.mjs) joins a question to its exact observation rule, evidence, remaining models, instrument resolution, run, time, restrictions, cost and effect on future access. The receipt includes the full six-candidate scope, simulator and evidence pins, goal, prior readings and score. Each possible outcome lists the models it would eliminate **from the current pool**, the survivors, and a separate prediction for each survivor. The prediction is the signed difference in #38’s c-axis length at step 200, withheld minus original, under the ordinary undisturbed histories. These lengths are labels for evaluating outcomes. The ranking never uses an end length as an instrument.

For example, after a whole-vugg count of 5 in the original run, the next count excludes both buried and dissolved ferrimolybdites in cell 843 without #46. The all-size test is at step 135. A 0.5 mm minimum delays it to 137.

| Count | Eliminates | Survives | Predicted change in #38 |
| ---: | --- | --- | ---: |
| 2 | Six, count buried | Five, exclude buried | +1.538 mm |
| 3 | Five, exclude buried | Six, count buried | −3.242 mm |

The [producer](producer/README.md) saves a plan before starting each simulator run. Its separate observation carries the actual value. A stored plan alone says nothing about which outcome occurred. The reader can reconstruct the complete plan from the trusted panel and the declared inputs. Replay checks internal consistency. It cannot prove who made the plan or whether a field measurement took place.

## Can we still answer after we measure?

**Invented experiment.** Prices are abstract units. Two specimens stand for the original and withheld histories of the same seed. Each has its own clock. The first reading without #46 pays a two-unit setup charge once. Each clock may stay at the same step or move forward. A step deadline limits waiting. We assign no price to elapsed steps. The archive mode continues to allow free, read-only access in any order.

| Method in the cost exercise | Price | What remains possible |
| --- | ---: | --- |
| Count one cell | 1 | Keep this specimen |
| Measure one length to 0.1 mm | 2 | Keep this specimen |
| Count the whole vugg by sectioning | 6 | Read a fixed snapshot, then consume this specimen |
| Prepare #10 chemically to inspect its host | 1 | Always refused because the state would change **before** observation |

A section is assumed to recover the count of the **pre-cut** snapshot exactly under the chosen detection limit. The timing of the disturbance matters. Permission to section never authorizes borrowing a prediction for changed chemistry. After sectioning, the step-200 forecast describes what the original uncut history would have done. No new physics or post-cut growth has been simulated. These method assignments test the planner and make no claims about laboratory feasibility.

**Observed results of applying those rules to the six histories**

| Goal and restrictions, all sizes | First choice with #46 | Cost now | Minimum to reserve for later |
| --- | --- | ---: | ---: |
| Identify the rule, 6 units, pay for the next reading only | Count the vugg at 139 | 6 | 3 needed on some branches, none left |
| Identify the rule, 6 units, guarantee completion | Measure #38 at 157 | 2 | 3 |
| Identify the rule, 9 units, guarantee completion, sections allowed | Count the vugg at 139 | 6 | 3 |
| Predict only the sign, 4 units, guarantee completion | Count cell 843 at 135 | 1 | 3 |

The first two choices separate the same 13 pairs out of 15. When planning just one reading, a whole-vugg count of 4 or 7 settles the question. A count of 5 or 6 strands the study. A length of 22.7 mm instead leaves the two models above and enough money to measure cell 843. For 21.1 mm the second question concerns cell 840. The **minimum worst-case** cost across all initial choices was five units for identification and four for direction at **each of the five detection thresholds**. The [independent budget check](protocol.test.mjs) exhausts affordable raw readings below those minima and verifies a feasible path at each minimum. All 60 funded model, threshold and goal combinations reach the right answer.

**Even unlimited funds cannot undo some cuts.** Suppose we section the original at step 135 and count 6. Three models survive. With the second specimen we can still distinguish six/exclude from the two seven-slot rules. The two seven-slot rules have identical retained observations without #46. The original could have separated them at 139. The section has removed that opportunity. The planner rejects this opening when every branch must remain answerable.

### How the budget check works

For each informative action, the [planner](planner.mjs) charges the reading and any first-use setup, advances only that run and applies its specimen effect. It then asks how much the cheapest complete continuation would cost for each outcome. The largest of those costs is the reserve. A resolved goal needs zero. A branch with no complete continuation needs an infinite reserve. Every exact informative reading shrinks the model pool, so the search terminates. It caches the surviving models and both clocks, including whether each specimen has been consumed. Future cost excludes money already spent.

Within that continuation search, an earlier accessible reading with the same partition, method and run dominates a later one. It costs the same and permits every continuation that the later one permits. The initial menu still includes all admissible readings. Once the guarantee is met, the original discrimination ranking decides among them. A cheaper plan can exist than the selected one. No probability distribution is used.

The guarantee assumes exact outcomes and unchanged future restrictions. Missing, bounded or out-of-panel evidence can break that guarantee. When all informative actions are forbidden, the result is `inadmissible`. Identical usable predictions under the query filters produce `indistinguishable`. Neither is evidence against any model.

## The experiment selected by the six histories

The two inputs are a specimen-wide nucleation limit and a rule for whether burial counts against it. In every case the measuring instrument counts only unburied, undissolved ferrimolybdite crystals. Keeping that instrument fixed is essential. Inspecting the simulator's private tally would reveal part of its rule directly.

| Whole-vugg count at 139 | Compatible models | Second count without #46 | Interpretation |
| ---: | --- | --- | --- |
| 4 | 5, count buried | Finished | One model |
| 5 | 5, exclude buried · 6, count buried | Cell 843 at 135 | 2 selects five. 3 selects six. |
| 6 | 6, exclude buried · 7, count buried | Cell 840 at 139 | 0 selects six. 1 selects seven. |
| 7 | 7, exclude buried | Finished | One model |

The first reading also attains the ceiling for a single observation in one run. The intact crystal records, fluid digests and enclosure records at all 86 sampled steps group the models into sets of sizes **1, 2, 2, 1**. The withheld records group them into **2, 2, 2**. Even an exact reading computed from the entire retained projection of one run cannot separate equivalent records. The two projections together distinguish all six models. This rules out a one-reading guarantee and the tree demonstrates a two-reading guarantee for these models.

The second step number can be lower because it belongs to another run from seed. The intervention withholds registration at step 116. It never deletes a grown crystal at step 139.

### If we only want the direction of change

For **will #38 finish shorter or longer without #46?**, only five pairs predict opposite signs. Counting across the intact vugg at **step 135** separates four of those five. A count of four or six settles the sign as longer. A count of five requires the cell 843 follow-up. Three there predicts shorter, two predicts longer. The same test cannot identify which of the three longer-predicting models produced a first reading of six. It can answer the narrower question four steps earlier.

## How the planner values an observation

The [panel](panel.mjs) reads the verified [18 histories](../epistemic-46/evidence.json.gz). The measurement menu and the utility function are invented design choices. The search covers **334,390** single readings at each detection floor, from steps 115 through 199, on each of two ordinary histories per model.

* One whole-vugg count and 1,920 individual chemistry-cell counts. A count uses the same minimum c-axis length for every crystal in every model. Empty cells are zero only because the complete inventory was verified.
* The lengths of the 45 crystals already identified at step 115, rounded to the nearest 0.1 mm using `Math.round(10 * lengthMm)`. These are simulator records, including interiors. The size cutoff is specific to the counting instruments.
* The enclosing host of arsenopyrite #10, including a known lack of enclosure.

The planner has no access to rule values as readings, script IDs, arbitrary fingerprints, aligned-only clues, cross-run differences or a step-200 sensor. Cell numbers refer to the simulator's chemistry addresses. They do not imply physical contact.

For each candidate, partition the surviving models by their predicted reading. Score one point for each pair that gives different readings. For the direction goal, only pairs with opposite predicted effects count. The [ranking](planner.mjs) maximizes the score, then minimizes the largest number of relevant pairs left in any outcome. Further ties favor keeping #46, measuring sooner, then cell count, census, enclosure and length in that order, then lower subject ID. This is a per-reading criterion. No monetary costs, probability distribution or global time optimum are assumed.

At zero detection floor the sparse scan drops 332,752 constants. Of the 1,638 discriminating readings, 437 change under the paired growth-draw control for at least one model. The default requires the same instrument output under both draw schedules for every surviving model. The control never supplies another vote. The remaining 1,201 include 104 tied on the top two scoring criteria.

| Best first reading by type | Step | Pairs separated | Maximum models left |
| --- | ---: | ---: | ---: |
| Count the intact vugg | 139 | 13 / 15 | 2 |
| Measure #38 to 0.1 mm | 157 | 13 / 15 | 2 |
| Count cell 843 in the intact vugg | 135 | 9 / 15 | 3 |
| Inspect the host of #10 | 169 | 9 / 15 | 3 |

If a local length measurement is much cheaper than a whole-vugg survey, the later measurement of #38 is a sensible alternative. The optional `bits` field reports the entropy of the reading under an explicitly hypothetical equal weighting. It does not influence ranking.

## Testing the advice

**Masked scenarios.** For each of five detection floors (0, 0.5, 1, 2 and 5 mm), each model and each goal, return only the requested value from that model. All 60 walks recovered the right answer in one or two readings. This is a closed-panel consistency test.

**Fresh simulator runs.** The [optional producer](producer/README.md) requested each reading before launching Vugg SIM 286 at porphyry seed 42, shape seed 4. It stopped at the requested step. It gave the planner only a count and checked labels, policy and individual identities separately afterward.

| Minimum size counted | Original run | Second run in cell 843 | Selected rule |
| ---: | --- | --- | --- |
| All sizes | 5 at 139 | 3 at 135, including #50 at 0.272 mm | Six, count buried |
| 0.5 mm | 5 at 139 | 3 at 137, including #50 at 0.670 mm | Six, count buried |

At a 0.5 mm cutoff both remaining models show two detectable crystals in cell 843 at step 135. Treating that as a perfect census would select the wrong rule. The planner delays the test to 137. A bounded report such as “two or three” keeps both models. A missing measurement yields `unavailable`, while an impossible result yields `outside_panel`. Neither selects a convenient explanation.

The four executions checked the recommendations against the simulator that supplied the panel. They supply no independent estimate of natural nucleation limits, error rates, other seeds or unmodeled mechanisms. A successful match never promotes a provisional assumption into established geology.

## Ask another question

```js
import {panel} from './experiments/measurement-46/panel.mjs'
import {planner} from './experiments/measurement-46/planner.mjs'

const q = planner(panel())
const best = q.rank().ranked[0]
const prior = [q.record(best.row.id, 5)]
q.rank({}, prior).ranked[0]                   // withheld/135/cell/843
q.rank({access:'kept'}, prior).status         // indistinguishable
q.tree({goal:'direction'})                    // all branches for the sign
q.rank({sensor:'length', until:175})          // restrict the next instrument
planner(panel(0.5)).tree()                     // different detection floor

const receipt = q.rank({}, prior).ranked[0].receipt
q.verify(JSON.parse(JSON.stringify(receipt))) // recompute the whole plan
const bench = planner(panel(), 'bench')
const terms = {allowSection:true, budget:6}
bench.rank(terms).ranked[0].receipt           // measure #38 and reserve three
bench.rank({...terms,reserve:false}).ranked[0].receipt  // section at 139
bench.rank({budget:4}).status                 // inadmissible
bench.rank({budget:4,goal:'direction'}).status // measure
```

Evidence names the panel commitment, acquisition mode, instrument and observed value. The original untagged records are archive observations. A record cannot cross detection floors or modes. Historical charges and consumed specimens persist when future permissions change. The menu stores informative rows only. The test suite independently expands all 334,390 readings at zero cutoff and checks the effect of pruning and the pair scores.
