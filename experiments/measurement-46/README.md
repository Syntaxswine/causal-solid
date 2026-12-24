# What should we measure next?

**Starting with all six models, count unburied ferrimolybdite crystals throughout the vugg at step 139 with #46 present.** The four possible readings separate 13 of the 15 model pairs. At most two models remain. A single follow-up in a second run separates either remaining pair.

**If we already have the original recorded history**, it fits two models. Go directly to the run where #46's registration was withheld. Count unburied ferrimolybdites in chemistry cell 843 at step 135. Two favor five slots with burial freeing a place. Three favor six slots with burial still occupying a place.

This is an experiment in choosing observations. The [six-model study](../epistemic-46/README.md) already contains both histories. We deliberately hide the source label and reveal readings one at a time. Once those two counts are known, there is no residual model ambiguity in this panel.

## Try it

Use Node 22 or later from the Causal Solid root. The reader uses the committed evidence and Node built-ins.

```sh
node --test experiments/measurement-46/measurement.test.mjs
node experiments/measurement-46/run.mjs
```

Open `runs/measurement-46/measure.html`. **Use recorded count** follows the simulator, one observation per click. The numbered buttons let you choose another outcome. Try **With #46 only** after the first recorded count, then enable both runs. Changing the detection floor starts a fresh study. The companion `results.json` contains rankings, both decision trees, the model challenges, the replay transcripts and a commitment.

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
```

Evidence names the panel commitment, instrument and observed value. A record from one detection floor cannot be applied to another. The menu stores informative rows only. The test suite independently expands all 334,390 readings at zero cutoff and checks the effect of pruning and the pair scores.
