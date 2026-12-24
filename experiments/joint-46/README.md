# Can we still answer both questions?

**The decision was to count cell 840 first at step 157.** On the recorded zero, both specimens survived. Each question still had a guaranteed answer on its own. We could no longer guarantee both answers in the same experiment.

The questions concern a single birth opportunity at step 135, ferrimolybdite #50 on molybdenite #22 in cell 843.

1. Did #50 form with crystal #46 present?
2. Did #50 form when we withheld #46 at step 116?

These are two questions about paired simulations. The [six candidate rules](../epistemic-46/README.md) give three distinct answer combinations. We only need to distinguish those combinations. Identifying the entire model can cost more.

## Replay the decision

Use Node 22 or later from the repository root.

```sh
node --test "experiments/joint-46/*.test.mjs"
node experiments/joint-46/run.mjs
```

Open `runs/joint-46/together.html` offline. **Cell 840 first** loads the decision. Try **Length of #38 first** to replay an alternative on the same simulated history. Use the trail to rewind, or choose a different possible reading. **Change the questions** keeps the observations and recomputes the diagnosis for any two of five questions. **Save receipt** exports the displayed trace.

The generator writes the initial trace to `decision.json` and all eleven examples and eighteen walks of the alternative plans to `results.json`. The viewer embeds the same solver and inputs. No server or simulator installation is required.

## The step-157 record

We use the [order experiment's appointments](../order-46/README.md). Start at step 139 with five units and forbid sectioning. Wait to 140, then wait to 157. Both waits preserve a guaranteed solution. The first measurement of the vugg without #46 incurs a one-time setup fee of two. A cell count costs one. Measuring #38 in the original costs two.

| Candidate | #50 with #46 | #50 without #46 | D · #38 with #46 | E · cell 843 without #46 | F · cell 840 without #46 |
| --- | --- | --- | ---: | ---: | ---: |
| 5-count | No | No | 22.8 mm | 2 | 0 |
| 5-skip | No | No | 22.7 mm | 2 | 0 |
| **6-count** | **No** | **Yes** | **22.7 mm** | **3** | **0** |
| 6-skip | Yes | Yes | 21.1 mm | 3 | 0 |
| 7-count | Yes | Yes | 21.1 mm | 3 | 1 |
| 7-skip | Yes | Yes | 21.0 mm | 3 | 1 |

The number in the candidate name is the nucleation limit. Count or skip describes whether buried crystals occupy a slot. The instrument always excludes buried and dissolved crystals and counts ferrimolybdite with c-axis length at least 1 mm. D rounds #38's c-axis to 0.1 mm. The [fixture](questions.mjs) checks births against the archived crystal inventories, anchor identity and step-135 gate records. The observer only gets readings. A birth record supplies the answer key for evaluating plans.

**The choice and its outcome are distinct.** F first risks losing the guarantee. A reading of one identifies two candidates which already agree on both answers. Zero leaves the first four rows. We spent three units including setup. Two remain.

Among the four survivors all six candidate pairs are individually distinguishable. Two comparisons explain precisely why that is insufficient.

| Required comparison | Why it matters | Only remaining reading | Cost |
| --- | --- | --- | ---: |
| 5-skip vs 6-count | Disagree on #50 without #46 | E | 1 |
| 6-count vs 6-skip | Disagree on #50 with #46 | D | 2 |

Both comparisons involve **6-count**, the shipped rule. In that world D returns 22.7 mm and E returns three. Each result leaves a different ambiguity. Whichever measurement we take, the remaining funds cannot buy the other. This is a stronger result than losing a guarantee. On that particular history even a favorable choice cannot get both answers. Some other histories can still succeed. For example, E returning two would settle both questions immediately.

## Rewind or repair

| Change | Guaranteed result |
| --- | --- |
| Keep both waits, replace F with D | If the length is 22.7 mm, take E. Otherwise stop. Worst total 5. |
| Keep both waits, replace F with E | If the count is three, take D. Otherwise stop. Worst total 5. |
| Keep the zero from F | One more unit is necessary and sufficient. The setup is already paid. Worst total 6. |

Both replacements work for **all six candidates**, even those that would have returned one at F. A replacement has no access to the discarded result. With the shipped rule, both strategies give **no with #46, yes without #46**. At D = 21.1 mm the answer is yes in both specimens even though two candidates survive.

## Controls that prevent false attribution

* **Physical loss.** Allow 16 units and paired sectioning at step 139. Sectioning first (B) reports 5 / 6 under the shipped rule and consumes both specimens. The surviving six-slot rules disagree about #50 in the original. Unlimited money and a later deadline cannot recover that measurement. First take A, the length of #38. At 18.3 mm follow with B. At 17.9 mm both answers are already yes. Making the census read-only also allows B first at this budget.
* **Impossible from the outset.** At step 139 with 14 units and a paired section, either question is feasible individually. No first decision caused their incompatibility. All 15 candidate pairs can individually be distinguished. Only 16,640 of the 32,768 subsets of distinctions fit a single strategy. There are six minimal conflicts over all pairs, two of which concern these questions. Another two units, waiting to 140 for C at the original price, or allowing separate cuts at 139 all solve the original problem. With separate procedures, count the vugg without #46 first and measure the original only if needed. The worst bill is ten.
* **Unavailable evidence.** A missing result, a result outside the panel and a blocked procedure have distinct responses. None licenses an inference of loss. A measured zero is evidence.

## Query and verify

```js
import {fixture} from './experiments/joint-46/questions.mjs'
import {jointPlanner} from './experiments/joint-46/planner.mjs'

const planner = jointPlanner(fixture())
const history = [{id:'wait'}, {id:'wait'}, {id:'F',value:[0]}]
const receipt = planner.trace({
  questions:['with','without'], budget:5, deadline:157, sections:false
}, history)
const lost = receipt.steps[receipt.firstLoss] // zero-based index 2
lost.after.individual.map(x => x.plan.furtherCost) // [2,1]
lost.prevention.map(x => x.id)                     // ['D','E']
lost.diagnosis.extraBudget                         // 1
planner.verify(JSON.parse(JSON.stringify(receipt)))
```

Other question keys are `limit`, `burial` and `direction` (whether #38 grew longer or shorter at 200 when #46 was withheld). Use `jointPlanner(fixture(),'separate')` or `'preserve'` for the procedure controls. Length observations are integer tenths of millimeters. A paired result gives the reading with #46 first.

### What the search certifies

The [search](reach.mjs) represents a question by all surviving model pairs giving different answers. A strategy answers both questions exactly when every terminal group agrees on both answers. It can leave irrelevant distinctions unresolved.

1. Include the option to stop. For each allowed action, group models by the actual instrument reading. Keep every attainable set of distinctions, with one preferred tree witnessing each set. Combine continuations only after observable results diverge. Pooling the powers of incompatible first moves would give a false guarantee.
2. Compare policies by the [earlier planner's](../order-46/planner.mjs) priorities. Minimize irreversible pair losses, then specimens consumed, bill, completion step and reading count, comparing the worst terminal world first. For funding repairs, search for the smallest sufficient budget separately.
3. [Replay](planner.mjs) each prefix. Record whether the action risked the guarantee and whether the observed branch actually lost or recovered it. Record any initial infeasibility separately. At a loss, list every alternative first move that works on all outcomes with the original prefix and constraints.
4. Find every inclusion-minimal set of incompatible required comparisons. Removing any member makes the remaining set feasible. For a particular surviving world, a favorable outcome is possible if one plan separates it from every world with a different answer tuple. This retrospective test never chooses the prospective policy.
5. Recheck the post-decision state with more money, a later deadline, and all schedule restrictions relaxed. Keep the readings, used appointments, elapsed time, paid setup and physical damage fixed. Verification recomputes the receipt from the pinned fixture and supplied history. It cannot authenticate the origin of an observation.

The [independent check](oracle.test.mjs) uses answer tuples and remaining appointments directly. It checks all ten pairs of questions across 3,600 designs and all 32,768 sets of pair distinctions for the constrained step-139 case. The [trace tests](joint.test.mjs) also cover lucky recovery, substitution, and unchanged observations under different choices.

**Scope.** The data are archived SIM 286 projections from one porphyry seed (42, shape seed 4), with matched growth-draw checks on readings. The appointment menu, prices, permission rules and effects of sectioning are invented. The borrowed instrument restrictions are essential to this result. Other instruments, replacement specimens or more models could change it. There is no geological calibration or probability distribution.
