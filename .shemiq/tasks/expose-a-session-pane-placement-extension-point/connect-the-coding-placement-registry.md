# Connect the Coding placement registry
:::shemiq
type: task
parent: ./top-level.md
status: done
uuid: 9e743697-6222-4b0b-b32b-5887f988bec0
:::

## Context

- Source capture and exact group placement are implemented and verified separately. Connect them through Coding's public page registry using `useAreaMoves`'s existing `destinationFor` in `apps/roam/plugins/coding/area-moves.ts`. Don't add a second open path.
- The registry applies to Coding's shared session frame, in the Coding app and when another app places Coding's `SessionFrame`. Hosts with their own session area do not change.

## Approved public contract

- Export the version-1 `ViewPlacement` registry (`pi.coding.view-placement`) and the `ViewPlacementPolicy` and `ViewPlacementContext` types from `@earendil-works/pi-roam/v1/web/coding`. The approved rename does not change policy behavior or layout state.
- Each web facet contributes one array of policies. A policy has a read-only `id: string` (a plugin-namespaced ID, e.g. `myPlugin.id("placement")`) and `choose: (context: ViewPlacementContext) => PaneGroupId | undefined`. No registration helper or numeric priority. Follow Coding's named array registry pattern: Chord plugin order, then contribution array order; report duplicate IDs at composition and keep the first.
- The context has these read-only fields:
  - `tree: PaneNode`: the current pre-open tree, using Layout's existing read-only type. It may include stored tabs the frame does not render.
  - `source: PaneId | undefined`, `focused: PaneId`: the captured pane that issued the open, if it is still in the tree, and the pane focused at open time. A policy can use focus as its reference when source is absent.
  - `view: SessionTabPick`: the side-part ID or thing ID. Pass only that identity, not Coding's `AreaView`, resolved route piece, or caller payload. The planned policy needs no file-specific data.
  - `focus: boolean`, `pending: boolean`: the effective focus and preview flags, named as in `SessionSide.open`.
  - `eligibleGroups: readonly PaneGroupId[]`: Coding's eligible groups in tree order. Use the existing Layout types for the tree and IDs.
- `choose` is synchronous selection only: return an offered ID or `undefined` to decline. Do not mutate the context or tree or initiate another open.

## Approved selection and fallback

- Read the current page registry when resolving the destination for a new, accepted `SessionSide.open`, including background opens. Use the existing capture so a delayed open retains its source but reads focus and the tree at open time. An empty or unavailable registry does not block the open. Reopens, **+** picks, Back, reload, and deep links bypass policies.
- Coding owns group eligibility. Share the frame renderer's rule for whether a tab is renderable: the transcript, a thing view (including loading or unavailable content), or a side view with a registered part. Assess the current tree and registrations, not mounted or visible panes. Phone presentation and zoom do not disqualify groups. A group with no renderable tab is ineligible, as is a group whose pending tab is the focused pane when opening a background preview.
- Use that same eligible set to validate policy results and resolve the returned ID to the actual group from the captured tree. Skip policy calls when the set is empty. Continue after a silent decline, or after reporting a throw or invalid destination through the existing page error reporter. Identify the contribution and failure without attaching the open context. Use the first valid answer; give only that group to the existing exact placement operation.
- Without a valid answer, supply no destination. Today's `beside`, `below`, or `grouped` fallback still runs. This check is for exact policy destinations only: it doesn't change existing admission or fallback. Existing tab, focus, history, and persistence rules stay in charge. Don't change `SessionSide.open`, `SidePlacement`, view rendering, the address, or the stored-area format.

## Staging and verification

- Wire and serve the registry now with no active built-in policy. No new switch, flag, or parallel implementation. Keep the existing **Open trace** untouched.
- Use a test-only contributor through the public contract to prove the shared-frame wiring and fallback when there is no valid answer. Use focused pure tests for plugin order, duplicate IDs, decline, throw, invalid destination, first valid selection, and eligibility (including a hidden-only stored group and background-preview focus protection). Reuse the existing source-capture, exact placement, preview, and history regressions.
- Add a checked plugin-author recipe that selects an offered group for one side part and declines other opens; it is not a shipped built-in. Add the Coding extension index entry and link to the recipe from the existing session-opening docs. Document when the policy runs, how to decline, and what Coding still owns.

## Boundaries and handoff

- **Ship the switchable other-pane policy** owns the policy's group choice, packaging, default enablement, and the live on/off workflow. It contributes to this registry; the next new open after switching it off uses remaining policies or the unchanged fallback without resetting the layout. No decision from that task is required here.
- **Cleanup: remove development tools and stubs** owns removing the temporary trace wiring while retaining the source capture, tests, and registry. Caller hints, directional preferences, and enforcing a two-group limit remain out of scope.
- Pause and ask before making any unapproved material decision about the public contract, validation ownership, behavior, persistence, or another task's scope. Don't implement it first and document it afterward.

## Implementation notes

- Coding serves `ViewPlacement` and reads its current value on each new `SessionSide.open` in the shared frame. It reuses the captured source and tree, the renderer's tab eligibility rule, and the existing exact destination operation. No built-in policy is active; fallback and **Open trace** are unchanged.
- The first eligible destination wins. Duplicate IDs, policy throws, and unoffered destinations are reported without attaching the open context. The checked author recipe uses the public contract for one side part.
- 104 targeted Roam tests passed. The follow-up run passed 33 tests, including both shared-frame cases at 6× browser slowdown. Doc imports and Roam checks passed. Root `npm run check` remains blocked by unrelated `kimi-k2.7-code` type errors in two `packages/ai` tests.
- Follow-up: [Two-pane view placement](ship-the-switchable-other-pane-policy.md) now contributes to the registry by default, without changing its contract or host rules.
