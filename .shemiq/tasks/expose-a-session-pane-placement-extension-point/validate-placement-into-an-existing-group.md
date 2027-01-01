# Validate placement into an existing group
:::shemiq
type: task
parent: ./top-level.md
status: done
uuid: 295e1448-0864-4e3f-a704-047e2f61462f
:::

## Context

- Verify that Coding can open a new side part or thing into a supplied group without changing the existing tab, focus, history, or persistence rules.
- `apps/roam/plugins/coding/area-moves.ts` already resolves the view and open flags and reads the current tree at the open. It observes reopens too. `apps/roam/plugins/coding/area-grid.ts` already accepts a group for **+**, but that means “open from this group,” not “open into this group.” For example, a **+** pick with a `below` hint from Chat can split below it; an exact destination of Chat's group must open a tab there.

## Approved implementation plan

- Add an internal destination input to Coding's existing `SessionSide.open` path. Consume a destination already resolved against the same current pane tree used for the open. Use it only for a new view. An already-open view stays in its own group and follows its existing reopen rules. When no destination is supplied, use today's placement, including the registered `beside`, `below`, or `grouped` hint. Preserve the pre-open capture, the separate **+** behavior, and the paths for Back, reload, and deep links.
- Open into the exact group, including Chat's group, without creating a split, moving an existing tab, or changing the renderer. Use the existing kept-tab and preview mechanics. A preview replaces only that group's previous preview, including removing the replaced pane from the existing view, unseen, and recent state. Keep other groups' previews and all kept tabs. Chat can be hidden behind another tab, but it cannot be closed. Width and zoom alone do not change the destination.
- For a background open, leave session focus and the address alone. The new tab may become active in a different group; a safe preview open into the focused group keeps the focused tab showing. The registry task owns rejecting the destination if a background preview would evict the focused tab itself.
- Use Coding's existing navigation rules after placement. On desktop, a focused open adds a history step unless it replaces the currently focused preview, which replaces the current entry instead. On a phone, Chat ↔ view adds a step and view → view replaces it, even between groups. A background open writes no history.
- Save the resulting area as usual, with no format changes. Exact placement does not update `lastThing`, the group remembered for ordinary `beside` opens. For example, a policy can put a document into Chat's group while Files is focused; when the policy is off, the next ordinary document still goes into the remembered Files group. The first document stays where it was placed.

## Staging and verification

- Supply destinations from tests only through the same internal input the registry will use later. Ordinary opens in this stage supply no destination. No public API, caller hint, policy, feature flag, new debug control, or change to **Open trace**.
- Use the existing area-grid tests to verify exact placement for new side-part and thing views, including a destination whose placement hint would otherwise split or choose a different group. Check unchanged split layout, independent previews, kept tabs, and a safe background preview in the focused group. Confirm a subsequent open without a destination uses the previous `beside` destination.
- Use the area-moves component tests to check the history effects of a supplied destination: desktop push versus focused-preview replace, phone Chat-to-view push versus view-to-view replace across groups, and no navigation on a background open. Retain the existing reopen, **+**, and fallback checks. The live workflow with a policy on and off belongs to the policy task.

## Handoff and boundaries

- **Connect the Coding placement registry** owns the public contract and policy invocation. Coding checks group existence in the current tree, renderable tabs, and background-preview focus protection there, at the page-side selection boundary. Use one eligibility rule to offer IDs and to check returned IDs. Report and skip invalid answers there; pass only a valid destination to the operation built here. That task also owns ordering, decline and throw handling, fallback, and the author recipe. This task does not implement a second validator or change server admission.
- **Ship the switchable other-pane policy** owns choosing a group and enabling and verifying the policy on the dev Pi and by default. **Cleanup: remove development tools and stubs** owns removing the existing **Open trace** wiring. Neither is a prerequisite for this task.
- Pause and ask before making any unapproved decision about shared interfaces, validation ownership, observable behavior, persistence, or another task's scope. Do not document such a decision only after implementing it.

## Implementation notes

- `useAreaMoves` accepts an internal destination resolver for new `SessionSide.open` requests. It uses the same pre-open inputs as the trace and passes the resolved group to `openView`. Only tests supply a resolver in this stage.
- `openView` places new kept tabs and previews in the exact group without splitting or changing `lastThing`. It removes replaced previews from view, unseen, and recent state and keeps the focused group's shown tab on a safe background open.
- The existing storage and navigation paths are unchanged. Eligibility, diagnostics, and registry wiring remain with the registry task.
- `npm run check` and 65 targeted Roam tests passed. The tests cover exact placement, preview isolation, fallback, and desktop and phone history.
