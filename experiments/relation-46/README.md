# Two unknowns, one answer

**Independent challengers should start with the [blind brief](https://github.com/Syntaxswine/causal-solid/tree/b3cf028d0c84a494a3742da3b348db0aa1ca739f/experiments/relation-46/challenge)** and freeze their prediction before reading further. That commit contains the instruments, evidence, conditions and a standalone checker for a seventh model.

## The question

* **A** · Did the run without #46 register ferrimolybdite #50 on molybdenite #22 in chemistry cell 843 at step 135?
* **B** · Was the unrounded c-axis length of #38 at step 200 strictly smaller without #46 than with it?

A reading of **18.3 mm on the original specimen at step 139** settles that A and B agree. Either both are true or both are false. The reading leaves those alternatives open. A reading of **17.9 mm** settles that A and B disagree.

That is a complete answer to a question the [joint planner](../joint-46/README.md) did not previously ask. It holds across the six [archived simulations](../epistemic-46/README.md) at one seed. It is sensitive to the set of candidate mechanisms.

## Reproduce and explore

Use Node 22 or later from the repository root.

```sh
node --test "experiments/relation-46/*.test.mjs"
node experiments/relation-46/run.mjs
```

Open `runs/relation-46/relation.html` offline. Select **Before measuring**, then **18.3 mm**. Compare **Cell 840 · 0** under five and six models. At **Zero, then 22.7**, add the synthetic control. The readings stay fixed. **Save receipt** exports the active query. **Inspect effect** shows the intervention within its tested model. The slider reads the two newly simulated length trajectories from 135 through 200.

The generator writes `results.json`, `agreement.json`, `revision.json` and `effect.json`. The inputs include a pinned [intervention record](intervention.json). The [optional producer](producer/README.md) reruns the external simulator.

## What the readings exclude

The measurement protocol is the [same finite schedule](../order-46/README.md). Withholding #46 skips registration at step 116 after consuming the proposal ID and draws. Counts include unburied, undissolved ferrimolybdite at least 1 mm long. The length instrument rounds to 0.1 mm. The letters A and B below denote propositions. In raw histories, instrument IDs A and B retain their earlier meanings.

| Candidate | #38 with #46 at 139 | Cell 840 without #46 at 157 | #38 with #46 at 157 | A | B | A ↔ B |
| --- | ---: | ---: | ---: | --- | --- | --- |
| 5-count | 18.3 | 0 | 22.8 | No | No | True |
| **5-skip** | 18.3 | 0 | 22.7 | No | No | True |
| **6-count** | 18.3 | 0 | 22.7 | Yes | Yes | True |
| 6-skip | 17.9 | 0 | 21.1 | Yes | No | False |
| 7-count | 17.9 | 1 | 21.1 | Yes | No | False |
| 7-skip | 17.9 | 1 | 21.0 | Yes | No | False |

For the original five-unit trace, wait to 140 and then 157. Count cell 840 in the specimen without #46 (F = 0). Measure #38 with #46 (D = 22.7 mm). Two candidates survive, 5-skip and 6-count. The first predicts both false and the second both true. There is no money left. A and B are unknown individually, equality is true, opposition is false, and both directions of implication hold. The possible assignments are 00 and 11.

The evidence for agreement is smaller than the history. D alone excludes all three dissenters. F independently excludes two of them. The receipt retains every conflicting reading, even if the model was already eliminated. It also lists each inclusion-minimal subset sufficient to exclude every dissenter. These are subsets of evidence. An executable policy must still honor waits, costs and physical prerequisites.

## Price of the question

Minimum worst-case charge from step 139 through 157, five units available, both specimens intact, sections forbidden.

| Target | Units | One guaranteed policy |
| --- | ---: | --- |
| Agreement | **2** | Measure #38 on the original at 139. |
| A | 3 | Wait to 157 and count cell 843 without #46. |
| B | 5 | Wait to 157. Measure #38 on the original. Only at 22.7 mm, count cell 843 without #46. |
| Both values | 5 | The same contingent policy as for B. |

These are invented costs. No probabilities enter the search. A policy is guaranteed only if every terminal group agrees on the requested answer. The solver separates only model pairs with different values **of the chosen expression**. The [independent oracle](oracle.test.mjs) uses direct truth tables and searches unused physical appointments. It checks minimum charges and every funded policy leaf in 162 problems covering nine targets, three panels, three deadlines and two permissions.

## What can overturn the answer?

1. **Archived holdout.** Temporarily withhold 6-skip from the panel. F = 0 suffices to establish equality. Restore 6-skip, a real archived simulation. The exact same count now permits disagreement. Measuring D recovers the answer.
2. **Synthetic seventh candidate.** Copy the instrument predictions of 6-count, keep the birth, and set the final withheld length to an invented 34 mm. The original evidence now permits disagreement. No procedure on the schedule separates this candidate from 6-count, even with unlimited funding. This is a deliberately constructed test of retraction. It supplies no new growth mechanism.
3. **Independent attempt.** The [challenge](challenge/README.md) asks for a falsifiable mechanism and frozen predictions. A successful numerical screen can enter a provisional comparison. Admission to the archive still requires review of the mechanism, event record and reproducibility.

Each panel has a content ID and predecessor. Revisiting a receipt verifies it in its original scope, replays the same readings against the revised set, and records newly admitted survivors and whether the claim weakened. A new candidate that fails the readings does not weaken their conclusion. The original receipt continues to verify against the original panel.

## Separate causal experiment

We also ran a new paired intervention under the shipped six-slot rule with burial counted. In both runs #46 was withheld. The prefix through 134 and the #50 proposal, anchor and random state at 135 match. Only one run registers the proposed #50. The original with #46 provides the unchanged reference for B.

| Run | #38 at 200 | Difference from original | B |
| --- | ---: | ---: | --- |
| Original with #46 | 33.238 mm | — | — |
| Without #46, admit #50 | 29.996 mm | −3.242 mm | True |
| Without #46, veto #50 | 34.627 mm | +1.389 mm | False |

The difference first appears at 136. Vetoing registration adds **4.631 mm** to the final length of #38 relative to admission. This is the total effect of the registration policy under this one simulator configuration. In the veto run #51 registers at 139 in cell 840. Future registrations, material competition and random draws may all change. The intervention does not isolate a direct effect of #50 or establish a mechanism in every survivor.

The experiment changes the policy. It is separate from the observation menu and from the independent seventh-model challenge. A causal receipt carries the tested contrast. When 5-skip and 6-count both survive, coverage is partial and the panel-wide causal result remains unknown. Statistical independence also remains unevaluated because no sampling process or model probabilities were supplied.

## Programmatic replay

```js
import {evidence, provisional} from './experiments/relation-46/evidence.mjs'
import {relationalPlanner} from './experiments/relation-46/planner.mjs'

const f = evidence()
const p = relationalPlanner(f)
const history = [{id:'wait'},{id:'wait'},{id:'F',value:[0]},{id:'D',value:[227]}]
const original = p.query({target:'equal'}, history)
p.verify(original)
original.operands                 // { A:null, B:null }
original.invariant                // true
original.ancestry.minimalReadingSets  // [[3]], zero-based
p.query({target:'compatibility'}, history).assignments
p.query({target:'effect'}, history).coverage   // partial
relationalPlanner(f,'challenge').revisit(original).weakened // true
```

Logical targets include `equal`, `opposite`, `implies` (A → B), `reverse` (B → A), `bothTrue`, `bothFalse`, `A`, `B` and `joint`. The planner optimizes to determine the truth value, whichever it is. A false invariant means every survivor makes the expression false. A null invariant in a logical truth-value query means disagreement if status is ok. Missing, blocked or contradictory readings yield distinct statuses.

`compatibility` asks which assignments are possible now. It reports witnesses for each combination. `effect` asks about the registered intervention. `association` requests a statistical judgment. The latter two cannot be answered by a truth table alone.

To evaluate a screened candidate hypothetically, call `relationalPlanner(provisional(submission, earlier), 'submitted').revisit(original)`. The blind check only needs the submitted projections. Full planning also needs `earlier = {A:[tenths139], B:[kept139, withheld139], C:[kept140, withheld140]}` with the original length of #38 and both whole-vugg count pairs. These extra predictions are never borrowed from existing models. The submission stays labeled provisional and does not change the trusted six.
