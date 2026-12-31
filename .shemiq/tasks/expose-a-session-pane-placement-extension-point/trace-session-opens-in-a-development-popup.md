# Trace session opens in a development popup
:::shemiq
type: task
parent: ./top-level.md
status: done
uuid: f31f9d5d-81d5-4948-bf57-16a2148a8f63
:::

## Context

- Coding currently gives the session frame one `SessionSide` opener. A link can issue an open from an unfocused pane, and a file link can finish resolving after focus or the tree changes. Focus is not the source of the request.
- Verify the inputs that the placement registry will later consume, without selecting a destination or changing today's placement. Use the existing pane tree and open path in `apps/roam/plugins/coding/`.

## Approved capture and handoff

- Coding binds the existing opener to pane content in the transcript and side views. Preserve `SessionSide.open` and the shared `SessionSide.area` key; callers do not pass an extra argument. Pane content opening a subagent tab through `OpenConversation` carries the same source. Frame-level controls and agent-driven opens outside pane content use the unbound opener.
- The pane-bound opener holds its source pane ID, not its group or focus, so an async caller keeps its source. At open time, check the ID against the current tree. A moved pane still supplies its ID; an unbound or closed source supplies no usable source. Keep current focus separate so the later policy can use it as a fallback without mistaking it for the source.
- Capture the inputs once Coding has resolved the target view and normalized the flags, before any placement mutation: current pane tree, source pane ID if usable, focused pane ID, resolved side-part or thing identity, and effective focus and preview flags. Keep the capture internal to Coding; both debug presentation now and registry integration later use these same inputs, not independently inferred values.
- Observe accepted `SessionSide.open` requests, including reopens. Mark a target as new or already open using Coding's existing view identity so a repeat is useful for verification. This does not make reopens policy candidates. Rejected requests and opens via **+**, Back, reload, or deep links are outside the trace.

## Approved development check

- On the development checkout, use a temporary session control with a non-modal popup showing the latest accepted open. Capture the latest snapshot even when the popup is closed; never open it automatically or steal focus on an open. Display the pre-open tree, source (or none), focus, resolved target identity, new or already open, and effective focus and preview flags.
- Keep only one snapshot in the current session frame. Do not retain arbitrary caller payloads, keep a rolling log, persist or transmit the trace, or show the previous session's snapshot after a session change.
- On the running dev Pi, inspect a file link from the unfocused transcript (source differs from focus, preview requested), a non-file open from pane content (source identifies that pane), and an agent-driven background open (no source, focus off, address unchanged). Record these observations in the task's implementation notes.
- Keep a focused regression test for source surviving a delayed request while the tree and focus are read at open time. Use the existing area-move checks to guard unchanged behavior.
- Approved follow-up: keep **Open trace** in the development diff and on the dev Pi for continued inspection. The final **Cleanup: remove development tools and stubs** task owns removal before shipping.

## Boundaries

- Do not change placement hints, tabs, focus, history, admissions, layout rendering, or stored-area format. Do not introduce a public opener or registry API, destination override, eligible-group calculation, or policy. This task works before any policy is enabled and does not depend on the other subtasks.
- **Validate placement into an existing group** owns opening into a supplied destination and preserving the existing tab and history rules there. **Connect the Coding placement registry** owns public names and types, eligibility and returned-ID validation, policy invocation and fallback, and the author recipe. **Ship the switchable other-pane policy** owns the policy's group choice, packaging, and enablement. Nothing deferred to those tasks blocks this trace.
- Pause and ask before making any unapproved change to shared interfaces, validation ownership, behavior, persistence, or another task's scope. Do not document such a decision only after implementing it.

## Implementation notes

- Coding binds `SessionSide.open` and `OpenConversation` to the pane's ID around transcript and side-view content, with one `SessionSide.area` key. Frame controls and agent events still use the unbound opener.
- `area-moves.ts` captures accepted opens after target and flag resolution, before changing the area. It checks the source against the current tree and distinguishes new views from reopens without choosing a destination. The delayed-open regression moves the source, changes focus, and checks the pre-open inputs.
- Running dev Pi, file: clicked a temporary fixture link using the real asynchronous Files opener inside the unfocused transcript. The source was `transcript`, focus was the Files pane, and the new File view requested a preview. The snapshot showed the two groups before the open.
- Running dev Pi, non-file: clicked a transcript activity row with the File view focused. The new Steps view reported source `transcript` and no preview.
- Running dev Pi, background: the agent's `open` tool opened a thing while Steps was focused. The snapshot reported no source and focus off; the address and focused pane stayed unchanged. Opens updated the snapshot while the popup was closed without opening it.
- Restored the popup to the development diff and reapplied Coding on the dev Pi. The file-link fixture remains removed.
- `npm run check` and 63 targeted Roam tests passed, including area moves, session layout, and agent opens at desktop and phone widths.
