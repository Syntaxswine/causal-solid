# Independent study of crystal #46

**Do the two measurements below require A and B to have the same truth value?** Develop a growth mechanism independently. Show what it predicts and how a new observation could refute it. A well-documented failed attempt is useful.

## The two propositions

- **A** means that the run without #46 registered ferrimolybdite #50 on molybdenite #22 in chemistry cell 843 at step 135. A proposal alone is insufficient. Later burial cannot undo registration.
- **B** means that at the end of step 200, the unrounded c-axis length of #38 in the run without #46 is strictly smaller than its length in the run with #46. An exact tie gives false.

## Admissible observations

Both specimens were intact. There were no readings at steps 139 or 140. The following measurements occurred in order at the end of step 157. Neither measurement changed its specimen.

| Reading | Specimen | Measurement | Result |
| --- | --- | --- | --- |
| F | Without #46 | Detectable ferrimolybdite in chemistry cell 840 | 0 |
| D | With #46 | C-axis length of #38 | 22.7 mm |

F counts a crystal only if its buried and dissolved flags are both false and its unrounded c-axis length is at least 1 mm. D uses JavaScript `Math.round(10 * lengthMm)` and returns 227 integer tenths. No additional measurement is supplied.

## Fixed conditions

Use [Vugg Simulator SIM 286](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde), porphyry seed 42 and shape seed 4. Preserve the initial specimen, physical addresses, forcing schedule, units, update order and the original random stream policy. Run both histories to 200.

In the kept run, admit #46 at step 116. In the withheld run, omit registration and its success log after consuming the same proposal ID, position and random draws. Do not rewind the stream or renumber later arrivals. Allow subsequent events to follow the resulting state.

Match the shared history through 115 and each specimen’s state at the end of 116. The three reference fingerprints and the crystal identities are in [case.json](case.json). They use `simulationStateFingerprint` and an anchor digest computed as SHA-256 of `JSON.stringify(c.wall_anchor)`. The subjects share an anchor. Check ID and birth step as well. If using a separate implementation, supply the state mapping and flag comparisons you cannot verify.

## What makes a candidate distinct?

The reference family varies only a specimen-wide nucleation limit of five, six or seven and whether burial frees a slot. Propose a mechanism outside that family. Describe its physical motivation, the quantities it uses, and any change to the simulator rules. Apply the same rule and parameters in both runs. A rule cannot consult the run label, desired outcome or target readings. Explain the first distinct decision and check material accounting along its consequences.

## Freeze before comparison

1. Record a version of your method, parameters, assumptions, replay instructions and rejection conditions. Use only the supplied observations for fitting. Keep a record of any earlier exposure to other results.
2. Preserve the two histories, the predicted F and D readings, the step-135 registration decision, both unrounded final lengths, and the resulting values of A and B.
3. Predict **E**, the count in cell 843 without #46 at step 157 using the F instrument. Also nominate a separate discriminating observation with a time, instrument, prediction and result that would falsify your mechanism.
4. Save the source or derivation, predictions and traces together under a fixed version or digest before requesting comparison data. If a condition fails, preserve this version and identify the first mismatch. Treat any later revision as a separate attempt.

The optional [submission template](submission.json) records both projections. List every registered ferrimolybdite through 200 in `births` with `id`, `born` and `cell`. Include `anchor` and `position` for the named subjects. Include a row in `frame157` for each registered through 157 with `id`, `cell`, `lengthMm`, `buried` and `dissolved`. Retain retired records and distinguish missing evidence from absence. Set `complete` to true only for a complete inventory. Attach the method and prospective test separately.

First establish that the candidate fits both readings and the fixed conditions. Then evaluate the relation. Report these conclusions separately. One candidate can demonstrate a possibility. A failed search cannot exclude mechanisms outside its scope.
