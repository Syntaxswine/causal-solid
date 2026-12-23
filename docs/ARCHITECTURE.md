# Architecture sketch

This architecture separates spatial state, reaction, transport, and lineage so that every point does not carry the entire world. It is an invented design candidate, not implemented behavior.

The symbol convention is fixed throughout the project:

```text
C : (A, B, neighbors, rule_version) -> H
T : (H, A, B, measure, dt)          -> (dA, dB)
```

- `A` is solid/material state.
- `B` is broth/environmental state.
- `H` is a signed, possibly multichannel activity field.
- `T` proposes reaction deltas.
- `apply` performs numeric or structural state changes.
- `transport` moves broth between cells and across boundaries.

## 1. Cartesian fields

Dense or chunked arrays hold environmental values such as temperature, pressure, pH, species activities, flow, or experimental information channels. Local neighborhoods are implicit in grid coordinates rather than stored as per-cell lists.

The update is operator-split explicitly:

```text
H_t                    = C(A_t, B_t, neighbors, rule_version)
(dA_t, dB_t)           = T(H_t, A_t, B_t, measure, dt)
A_(t+1)                = apply(A_t, dA_t)
(B_(t+1), E_t)         = transport(
                           apply(B_t, dB_t),
                           boundary_conditions,
                           dt)
```

The first kernel names this ordering
`reaction-then-transport/v1`. Reaction-then-transport is a design choice, not a
mathematical necessity; transport-then-reaction, Strang splitting, or a fully
coupled solver may produce different results. Every event records the
`step_order_id`, and replay uses the identical ordering and version.

`apply` is not arithmetic addition: it may change phase, orientation, topology, graph relations, or refinement. `transport` operates even in cells that never meet solid and returns boundary exchange `E_t`.

## 2. Sparse material/interface state

Detailed state exists only where matter or an active interface requires it. A cell or surface element may hold compact identifiers for phase, orientation, composition, latest event, object membership, and surface patch.

Uniform interiors and empty space should be chunked, run-length encoded, or represented by an adaptive tree rather than expanded point by point.

A candidate leaf record is:

```text
I_i = {
  hilbert_range,
  dimension,
  tree_level,
  patch_id,
  bounds_cache,
  measure,
  solid_state,
  broth_state,
  latest_event
}
```

On a flat lattice, range and level determine bounds and nominal measure, so stored copies are caches. A 2-D surface embedded in 3-D requires a patch/chart identity and its own measured area.

## 3. Spatial frames and ordering

The adaptive Cartesian hierarchy is fixed in the **specimen frame**, not the world frame. Crystallographic predicates use the parent crystal's lattice frame. Translating a specimen in the world must not change an intrinsic compatibility result.

Hilbert or Morton ordering may serialize adaptive leaves, but ordering is not topology. Face, edge, and corner neighbors are recovered from spatial coordinates and hierarchy. Because a Hilbert key may change if the root expands, the implementation must reserve a root domain or include a versioned root identity in every address.

## 4. Object/contact graph

Persistent geological relationships live at the object level:

- nucleated-on;
- impinged-with;
- enclosed;
- replaced;
- inherited-surface-from;
- fractured-from.

Ephemeral proximity is calculated spatially. Only relationships that carry meaning through time become graph edges.

## 5. Compatibility and channel competition

For process channel `m`:

```text
rate_m = k_m
       * drive_m(saturation, ...)
       * chemical_gate_m
       * surface_gate_m
       * causal_gate_m
```

`drive_m` is signed: positive grows and negative dissolves. Gates lie in `[0, 1]`. A multichannel implementation evaluates every candidate from the same pre-state and uses a documented conflict resolver; loop order may not decide site ownership accidentally.

## 6. Component-wise conservation

For every conserved component `k`—at minimum each chemical element and charge—with `E_k` positive for net amount leaving the modeled domain:

```text
sum_i [ n_k(dA_i) + n_k(dB_i) ] + E_k = 0
```

Internal transport cancels globally. Each implementation declares its numerical tolerance and checks the balance at every step.

## 7. Shared event DAG

Many intervals may point to one immutable event. A million sites produced by one growth pulse do not duplicate its chemistry or ancestry.

A minimal event record is:

```text
event = {
  id,
  parents: [event_id, ...],
  affected: [hilbert_range, ...],
  rule_id,
  rule_version,
  step_order_id,
  inputs_hash,
  delta: {dA, dB, E},
  outputs_hash,
  boundary_conditions,
  sim_time,
  dt,
  seed,
  rng_stream,
  evidence_level,
  confidence
}
```

The [first fixture](../proposals/2026-12-13-four-node-keyed-plane.md) separates
`latest_encounter_event` from `material_origin_event`. A rejected encounter
can advance the former without creating matter. Dissolution can edit a layer
while its surviving material keeps its growth origin. Earlier history is
recovered through site-specific parents. Full states may exist as derived
checkpoints for replay performance, but ordinary event records do not embed
`before` and `after` snapshots.

## Query contract

Every durable geometric feature should eventually answer:

```text
why(feature_id) -> event lineage + governing predicates + source state
```

The answer must distinguish stored evidence from derived interpretation and unavailable history.

### Material ancestry and influence ancestry

**Invariant.** Include a reaction in a packet's material path only when that
reaction actually moved the packet between phases. Include a transport step
only when that packet crossed the named edge. Sharing a site, batch or donor
does not establish material descent.

An influence record explains what constrained supply. Keep the donor's stock
before and after reaction, its prior broth reference, the edge request, grant
and shortfall, and the competing claims when a limit binds. One influence
record may explain many packets or a refused delivery with no packets at all.
A missing receipt must remain distinguishable from a recorded zero grant.

In the first fixture, `A.3` moves from A's broth to B's broth and grows at B.
A's growth consumes `A.1` and `A.2`. It constrains the supply to B and belongs
only in B's influence history. The two answers share an event ID for step 1.
The operation and the packet membership within that event distinguish them.

The [interior-donor fixture](../experiments/interior-donor/README.md)
applies this invariant to simultaneous competing demands. Its invented
allocation policy uses specimen-owned edge identities for integer ties.

### Epistemic ancestry

The [crystal #46 experiment](../experiments/epistemic-46/README.md) adds
a third question to the ledger. Which working assumptions support this
answer? A reference to a shared, immutable receipt identifies a value and
its justification. A provisional receipt supplies a typed value and a
replacement condition. An unknown input supplies no value. Established
claims name the scope in which they have evidence.

Changing a justification can preserve every measured field while changing
the testimony. Changing a value can change which events occur. A recorded
use is distinct from a demonstrated effect, so the experiment pairs each
revision with a comparison of decisions and measured histories. The
experiment covers two inputs to one simulator gate. It leaves the core
material and transport records unchanged.

### When a patch can merge

The [layout experiment](../experiments/layouts/README.md) tests two linear
quadtrees over the same fixed specimen square. A physical leaf couples the
surface and broth counts. A history leaf selects an immutable record. The
intrinsic address joins these projections, even when their leaf sizes differ.

Split a physical region wherever one pair of per-site counts no longer
represents it. Coalesce only four equal, aligned siblings. Multiply each
per-site count by the represented area in unit sites to recover inventory.
Refine the history index separately wherever a single record reference would
discard a predecessor or local decision. At query time each site supplies
its own intrinsic identity and physical neighbors to the shared record.

Matching quantities and matching dates do not establish a common past.
The [regrowth control](../experiments/regrowth/README.md) directly checks
that boundary. In these tests phase, measure, transform, chemistry and rules
are uniform or recoverable from coordinates. Heterogeneous versions would
need explicit compatibility checks before merging.

### Location and node lifetime

The [reversible subdivision fixture](../experiments/resolution/README.md)
keeps the address of a location stable while its live owner changes.
The owner of A follows `P@0 → A@1 → P@4 → A@6`. The birth step
distinguishes successive lifetimes of the same named patch.

A merge retains a predecessor for every child address. The next shared
reaction can read just the parent quantities when all inputs to its rule
are uniform. Later, a query carries its address back across the merge to
select the appropriate predecessor. Structural changes belong to the
ownership history. Only actual packet movement enters material ancestry.
This condition would need revisiting for any rule that depends on local
history, including a rate that changes after prior dissolution.

### Shared faces and packet ownership

In the [coarse–fine transport fixture](../experiments/coarse-fine/README.md),
a coarse patch stores one uniform concentration through its amount and
volume. Contact geometry determines which intrinsic locations supply each
unit of shared length. Those locations keep separate budgets, and two faces
touching the same location compete for the same budget.

Recheck uniformity after all transfers. Equal incoming and outgoing totals
can conceal a new gradient inside a patch. Even if the concentrations remain
uniform, the packet at a particular location may have changed. The next
transport step reads that ownership from current state. The older chain of
transfers can stay in the archive.

### When the receiver creates the gradient

In the [coupled fixture](../experiments/coupled/README.md), growth at K
consumes its dissolved stock. G's supply stays constant during reaction. The difference
between those two locations now draws `G.1` across the face. Record the
reaction and broth amounts at both ends of a transfer. K's first growth
belongs to the explanation of demand. The packet enters the solid only
on the next pulse.

Repartition after transport using both the solid and the broth. Uniform
broth can conceal unequal heights. Even when both phases are uniform,
a newest-layer-first rule needs the local deposition order for packet
selection. The live state in this fixture retains deposition steps while
the full event chain can stay detached.

### Letting the key request finer inspection

The [spatial key experiment](../experiments/spatial-key/README.md) separates
the squares needed to check an encounter from the squares needed to store
its physical result. Start each pulse at the current physical nodes. A
spatial equation can bound its targets on a whole square. If every target
lies above or below the uniform surface and drive is constant, one failed
decision covers the square. If alignment remains possible and targets
vary, subdivide before choosing any packets. Varying drive also requires
inspection because two equal deposits can have different limiting causes.

The plan belongs to the encounter. Rebuild the physical cover from both
phases after transport. With the drive off, seven planned regions leave
the original parent intact. A query still distinguishes K's aligned but
blocked encounter from L's mismatch. With drive on, the same pattern of
checks leads to growth at K and thirteen live nodes after transport.
