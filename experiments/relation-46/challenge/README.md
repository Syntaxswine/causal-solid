# The seventh-model challenge

**Can a single independently specified growth mechanism reproduce the two instrument readings below and make A and B disagree?** A failed attempt that identifies exactly which constraint rules it out is a useful result.

This folder is self-contained for the brief and the numerical checks. It contains no candidate implementations, suggested mechanisms, raw hidden answers or intervention results. To work independently, download just [the case](case.json) and [the checker](check.mjs) alongside this file. Leave the surrounding experiment closed until you have frozen a prediction.

## The evidence you get

There are two synchronized runs of the same specimen. **Kept** admits crystal #46. **Withheld** omits its registration. Both continue to step 200. Starting at step 139 we wait to 140, then to 157. These waits yield no observations. The only measurements are the following, made at the end of step 157 without altering either specimen.

| Order | Run | Instrument | Reading |
| --- | --- | --- | --- |
| F, first | Withheld | Count detectable ferrimolybdite in chemistry cell 840 | **0 crystals** |
| D, second | Kept | Length of crystal #38 along its c-axis | **22.7 mm** |

F counts only ferrimolybdite whose buried and dissolved flags are both false and whose unrounded c-axis length is at least 1.000 mm. Zero permits undetectable crystals. D reports integer tenths by JavaScript `Math.round(10 * lengthMm)`. The required integer is 227. Do not fit an assumed exact length of 22.7000. No measurement of the second specimen's #38 is supplied.

The appointment budget was five abstract units. F used two for setup and one for the reading. D used two. There was no sectioning. The money constrains observation, never growth. Other readings in the wider project are outside the conditioning evidence for this challenge.

## What is claimed

* **A** means that in the withheld run ferrimolybdite #50 registered at step 135 on molybdenite #22 in cell 843. A proposed or later substitute birth does not count. Subsequent burial cannot undo a registration.
* **B** means that #38's unrounded c-axis length at the end of step 200 is strictly smaller in the withheld run than in the kept run. An exact tie gives false.
* Of six previously examined mechanisms, only two survive both readings. In one, A and B are both false. In the other, both are true. Thus agreement is invariant **conditional on these readings within the tested set**. No probability or causal necessity is asserted.
* A counterexample must produce either true/false or false/true while passing F and D. One such pair refutes extension of this invariant to the enlarged set. It leaves the earlier six-model calculation intact.

## Fixed conditions shared by the six

1. Use the [pinned Vugg Simulator](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde), SIM 286, porphyry, seed 42, shape seed 4. Preserve the initial specimen, forcing schedule, physical addresses, units and update order. Run both histories through step 200.
2. The two runs of a candidate follow the same mechanism, parameters and initialization. At step 116 the simulator proposes #46. In the withheld run skip its registration after consuming the same proposal ID, location and random draws. Suppress the corresponding success log. Allow later consequences, including any subsequent differences in random draws, to develop from the resulting state. No rewinding or renumbering.
3. Preserve the common history through step 115 and each run's reference state at the end of 116. [The case file](case.json) supplies the three simulator fingerprints for replay, using `simulationStateFingerprint`. Keep additional model state separately identifiable. If using another implementation provide a state mapping and flag any unverifiable comparison for review.
4. Preserve subject identity. #38 was born at 88, #46 at 116 and #50, if admitted, at 135. All three are ferrimolybdite on molybdenite #22 in cell 843. They share an anchor. Identity requires the ID and birth step too. The anchor digest is SHA-256 of the simulator's `JSON.stringify(c.wall_anchor)`. Track all births, including rejected proposals in the event history, and distinguish actual registration from presence at the final frame.
5. The six use the same observation rules. They do **not** all fit both readings. They explored specimen-wide nucleation limits of five, six and seven crossed with two policies for whether burial frees a slot. All other simulator rules were shared. There is no seventh setting inside that closed two-by-three family. You may introduce a different defensible mechanism. Identify every departure and preserve the fixed conditions above.

## A falsifiable attempt

Before seeing comparison results, freeze the proposed rule, parameter values, physical rationale, what could disprove it and a replayable version of the model. Use the same rule in both runs. It may respond to changed conditions. It may not read the run label, the answer key, the target readings or the desired sign. A table of desired endpoints, a renamed existing rule or a special-case override for #50, #38 or step 200 does not establish a distinct mechanism.

Submit the first event where your proposed mechanism makes a different decision, its inputs, and the path to the changed registration or length. Identify which material or growth constraints apply and check their accounting. A credible new mechanism must have independently inspectable behavior beyond these two readings. Supply one additional discriminating prediction with an instrument, time and rejection criterion.

As a common prospective check, also predict **E**, the same count as F in **cell 843** of the withheld run at step 157. Freeze E before consulting the existing results. This prediction is outside the five-unit evidence set. A match to an old candidate on E is permitted. A later failed prediction rejects that extension for the new evidence, without changing its fit to F and D.

## Submit and check

Provide source or a reproducible derivation, run instructions, a version identifier, a paired event trace and your projection as JSON. Use Node 22 or newer with the two accompanying files. No packages are needed for the checker.

```sh
node check.mjs --template
node check.mjs my-attempt.json
```

Copy the template output to a UTF-8 file. Fill the five prose fields, the two sides and `predictedE`. Each side contains the following.

* `births` lists **every registered ferrimolybdite** through 200, each with integer `id`, `born` and `cell`. Include `position` and `anchor` for the three named subjects. Exclude rejected proposals. Document them separately.
* `frame157` has one row for each of those births through 157, including buried and dissolved records, with `id`, `cell`, `lengthMm`, `buried` and `dissolved`. Use full-precision lengths and actual Boolean flags. Use the archived status for any retired record.
* `end38Mm` is the unrounded step-200 value. Set `complete` to true only for a complete inventory. Missing evidence cannot establish absence.

The checker reads data only. It never executes a submission. It recomputes the two readings, the prospective count, A and B. It can reject malformed records, changed subject identity, inconsistent projections, a failed observation or agreement that still holds. Only `candidate_counterexample` yields success. That status requests independent review. It cannot certify completeness, genuine novelty, causal consistency, pre-registration or simulator fidelity.

If an attempt fails, preserve the frozen version and report the first failed condition, predicted and required values, and any further failures. A revised mechanism is a new attempt. Failure of one attempt cannot prove that every possible mechanism agrees.
