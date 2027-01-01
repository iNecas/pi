# Expose a view placement extension point
:::shemiq
type: top-level
uuid: 23979ab6-3fc7-48bc-9dd1-823fe77d444b
status: refined
:::

## Description

Add an extension point to allow customizing view placement. It should not be limited to file links. Ideally, it would support behavior similar to Emacs’s “open in other window”: open a view in the other pane instead of replacing the current view or creating another split. The extension point should make it possible to keep a two-pane session layout and reuse those panes as views are opened.

## Context

- File links, thing mentions, and other side views already use `SessionSide.open` (`apps/roam/plugins/transcript/contract.web.ts`). Coding handles those requests in `apps/roam/plugins/coding/area-moves.ts` and owns placement and saved area state in `apps/roam/plugins/coding/area-grid.ts`.
- Coding keeps one `PaneNode` tree for a session. `apps/roam/plugins/coding/session-area.tsx` draws it as a split grid on wide screens or as one view with a tab strip on narrow screens. A group can already hold one pending (preview) tab independently of other groups.
- A link click does not itself move focus, and file links can resolve asynchronously. The pane that issued a request can differ from the pane focused when it opens.

## Interview

- A plugin should steer ordinary session opens without requiring changes at each call site. Preserve existing side-part placement hints and leave room for future caller hints without adding a hint API now.
- “Other pane” means another group in the same session grid, not a new layout layer. Either group can receive an open, including the transcript's group. Choose the group first, then apply the existing tab rules there.
- Use the pane that issued the open when known, otherwise the currently focused pane. Use the same placement rules on wide and narrow screens.
- Ship the working policy as a separate, switchable built-in plugin, on by default. Validate the open context in a development-only popup and the group-targeting behavior independently before wiring them together.

## Design

### Approved contract and behavior

- Add a page-side policy registry owned by Coding, following its existing web registry pattern. The registry does not replace `SessionSide.open`, `SidePlacement`, or the layout renderer. No new pane tree, address format, or stored-area format.
- Run a policy only for a new view requested through `SessionSide.open`, including background opens. An already-open view stays in its group. Back, reload, deep links, and **+** opens use their existing paths and do not call the registry.
- Pass each synchronous policy the current read-only pane tree, the requested view identity (side part or thing), source and focused pane IDs, focus and preview flags, and Coding's eligible group IDs. The source survives a delayed open; if it is unknown or no longer in the tree, focus is the reference. The policy returns an existing group ID or declines; it does not edit the tree.
- Coding owns eligibility and validates the returned ID. An eligible group exists in the current tree, has a renderable tab, and will not let a background preview evict the focused tab. Phone presentation and zoom alone do not disqualify a group. Existing admission checks are unchanged.
- Try policies in plugin order. A decline is normal; report and skip a throw or invalid destination. The first valid answer wins. With none, run the current placement rule, including the registered `beside`, `below`, or `grouped` hint.
- After placement, use the existing preview, kept-tab, focus, history, and persistence rules. A new preview replaces only the selected group's preview; kept tabs are not evicted. The transcript may be hidden by another tab in its group but cannot be closed. The policy does not create splits or move open tabs.

### Staging and verification

- First verify source capture without changing placement: a development-only popup shows source, focus, tree, target, and open flags. Inspect an unfocused-pane file link, a non-file open, and a background open. This is not a public extension point or ordinary session UI.
- Independently verify opening into a supplied group against the existing pane tree. Integrate those two pieces through the registry only after the open inputs and group-targeting rules are verified. The host can ship without any policy active; the fallback preserves current behavior during that gap.
- Enable the separate, non-required example plugin on the development Pi as soon as the host can exercise it. Ship it on by default. It chooses any eligible group other than the source group (or focused group when the source is unknown) and declines if there is none. No directional preference is promised for three or more groups. The existing Plugins switch removes the contribution for future opens without resetting the saved layout. With it off and no other policy active, use today's placement.
- Keep checks focused: policy order, decline/invalid/throw fallback, background focus protection, a file link from an unfocused group and a non-file open, two independent previews, narrow Back behavior, and fallback on the next new open after switching the policy off. Document the extension with a checked plugin-author recipe.

### Deferred decisions and ownership

- **Trace session opens in a development popup** owns the source-capture and debug presentation details. **Validate placement into an existing group** owns the internal group-targeting operation and its interaction with existing tab and history mechanisms. Refine both against the shared inputs and output above so neither needs to decide the public API.
- **Connect the Coding placement registry** owns exact exported names and types, contribution and diagnostics details, and the checked recipe. Refine its public contract before implementing **Ship the switchable other-pane policy**, which owns the example's choice among multiple eligible groups and its packaging details.
- Caller-supplied placement hints, their precedence, directional placement in larger layouts, and enforcing a hard two-group limit are out of scope. An implementer must pause and ask before making any unapproved impactful choice; documenting a deviation after implementation is not approval.

## Current status

- Coding captures the pre-open inputs with the source pane separate from focus. All three open paths were verified on the dev Pi. The temporary popup stays in the development diff until the final cleanup task.
- Coding can open a new view into a supplied group. Tests verify tab, preview, fallback, and history behavior.
- The public `ViewPlacement` registry is connected in Coding and in its placed `SessionFrame`, with a checked plugin-author recipe.
- **Two-pane view placement** is built in and on by default. Verified on the dev Pi that the Plugins switch changes the next new open without moving existing tabs or resetting the layout.
- **Open trace** is disabled, not removed. Development cleanup remains pending.

## Tasks

### Trace session opens in a development popup
:::shemiq
type: task
source: ./trace-session-opens-in-a-development-popup.md
status: done
:::

Capture the source pane and display it with the current tree and open inputs without changing placement.

### Validate placement into an existing group
:::shemiq
type: task
source: ./validate-placement-into-an-existing-group.md
status: done
:::

Verify that Coding can open into a supplied group while preserving preview, focus, and history rules.

The trace did not change `openView` or add a destination override.

### Connect the Coding placement registry
:::shemiq
type: task
source: ./connect-the-coding-placement-registry.md
status: done
:::

Connect the verified open inputs and group targeting through the public registry, with validation, fallback, and a checked author recipe.

Use `useAreaMoves`'s internal `destinationFor` in `apps/roam/plugins/coding/area-moves.ts`. It receives the pre-open inputs for new views only; return a group from that tree after checking eligibility.

### Ship the switchable other-pane policy
:::shemiq
type: task
source: ./ship-the-switchable-other-pane-policy.md
status: done
:::

Ship the default-on example plugin and verify the full workflow with it enabled and disabled.

Contribute to `ViewPlacement`; Coding reads the current registry at each eligible open. The live switch check remains with this task.

### Cleanup: remove development tools and stubs
:::shemiq
type: task
status: new
uuid: e372a7a5-eb5a-4c96-af80-d40a0f08e1b7
:::

Before shipping, remove the temporary Open trace popup, its frame-local snapshot and debug-only wiring, and any remaining development-only tools or stubs added for view placement verification. Retain the internal open-input capture, the regression tests, and the shipped registry and policy. Verify that no development control, setting, or enablement path remains.

The frame now passes both the trace callback and the registry resolver to `useAreaMoves`; remove only the trace callback. The live policy check's temporary controls have already been removed from the dev Pi.
