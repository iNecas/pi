# Ship the switchable other-pane policy
:::shemiq
type: task
parent: ./top-level.md
status: done
uuid: 15125cfd-5cb7-4315-8be6-6f7250c99553
:::

## Context

- Coding's shared session frame already uses `SessionPanePlacements` (`@earendil-works/pi-roam/v1/web/coding`), including when another app places `SessionFrame`. Coding reads the current registry at each eligible open. Until now no built-in policy has been active.
- Reuse the two groups people have arranged rather than creating another split for a new view. The policy works with any group count; it does not enforce a two-group layout.

## Approved behavior

- Contribute one synchronous, plugin-namespaced policy to the existing registry. Use the group containing `source` in the current tree, or the group containing `focused` if Coding supplies no source. Select the first ID in Coding's offered tree order that isn't the reference group. Decline if there is no eligible alternative. For example, with groups A, B and C in tree order, an open from B chooses A if offered, even when focus is in A. Tree order is deterministic without adding cycling or a directional preference.
- Apply the same rule to side parts and things, focused and background opens, and desktop and phone layouts. Only new, accepted `SessionSide.open` requests are candidates. Reopens, **+** picks, Back, reload, and deep links keep their existing paths.
- Coding remains the single owner of eligibility, validation of returned IDs, policy order and diagnostics, and fallback. The policy uses the offered IDs, does not recheck renderability or preview safety, and has no special precedence. Coding still owns tab, preview, focus, history, and persistence behavior. The policy doesn't mutate the tree, move tabs, or create splits; if no policy supplies a valid destination, the existing placement hints still apply and may split.

## Approved packaging and rollout

- Ship **Two-pane view placement** (`pi.two-pane-policy`) as a separate, non-required, web-only built-in, on by default through the ordinary plugin mechanism. A registry contribution doesn't need a manifest `requires` entry; neither Coding nor Layout depends on this plugin. Add no server or worker facet, setting, feature flag, or new public API.
- Apply it to the dev Pi in this task. The release uses the same default-on policy. The existing **Plugins** switch removes or restores only its registry contribution for future opens once the page receives the change. It must not reset the saved layout or relocate tabs. With it off, remaining policies still run; if none chooses, Coding uses its old placement rule.
- Document the Plugins switch and explain that the policy reuses an eligible group, not that it enforces a two-pane limit. Keep the existing checked author recipe separate.

## Verification

- Add a focused policy test for source taking precedence over focus, absent source using focus, tree order with several eligible groups, and declining when none other than the reference group is offered. Reuse Coding's regressions for eligibility, shared-frame wiring, preview and history rules, and fallback; keep tests of fallback scoped to that behavior.
- On the dev Pi with the plugin on, use a two-group session: open a new file from the unfocused group and verify the destination follows the source, then verify a non-file open. Check that previews in the two groups are independent, a background open leaves focus and address unchanged, and Back still behaves as before at phone width.
- Use **Plugins** to switch off, wait for the page to receive the change, then open a new view in a setup where fallback and the policy choose different groups. Check that the open uses fallback without resetting the layout or moving existing tabs. Switch back on and check that the next new open follows the policy again. Record the observed results here. No new automated full-page switch regression is required.

## Boundaries and handoff

- **Connect the Coding placement registry** already owns the public contract and host rules. Do not change those rules, add a second validator, or add another open path or stored format in this task.
- **Cleanup: remove development tools and stubs** owns removing **Open trace** and associated debug-only wiring before release. Leave that work to cleanup; it must retain source capture, regression tests, the registry, and this policy. Cleanup is not a prerequisite for implementing or verifying the policy on the dev Pi.
- Caller-supplied hints, directional placement, and a hard two-group limit are out of scope. Pause and ask before making any unapproved material change to shared interfaces, validation ownership, observable behavior, persistence, or another task's scope. Don't implement it first and document it afterward.

## Implementation notes

- Added the default-on, web-only **Two-pane view placement** (`pi.two-pane-policy`). It contributes one choice to Coding's existing registry and takes the first offered group other than the source group, or the focused group when there is no source. No changes to Coding's selection or layout state.
- Dev Pi, two groups: an asynchronous file link from unfocused Chat opened in the Files group. A file opened from Files previewed in Chat's group without evicting the first preview. Steps reused the Files group, and a background Session Info open there left focus, address, and history unchanged.
- At 390 px, Chat → Files pushed, Files → file replaced, and Back returned to Chat.
- In **Plugins**, switched off and waited for the page to receive the change. Group IDs, tabs, and split shares stayed the same; the next Terminals open used the below fallback. Switched back on; the layout stayed in place and the next Terminals open reused the Files group instead of splitting.
- Removed the temporary live-check controls from the dev Pi. The policy is on; **Open trace** remains for the cleanup task.
- 116 targeted Roam tests passed. The focused policy tests cover source precedence, focus fallback, offered order, and decline. The desktop Files test checks default placement, and Coding's remembered-group test runs without the policy. Root `npm run check` is blocked by pre-existing `kimi-k2.7-code` type errors in two `packages/ai` tests; the Roam checks passed.
