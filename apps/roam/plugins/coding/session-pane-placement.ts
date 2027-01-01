// Resolves a new Coding session open into an eligible group, without changing the open or the tree.

import { groupsOf, type PaneGroup } from "@earendil-works/pi-roam/v1/web/layout";
import { type AreaGrid, TRANSCRIPT } from "./area-grid.ts";
import type { OpenInputs } from "./area-moves.ts";
import type { SessionPanePlacementContext, SessionPanePlacementPolicy } from "./contract.web.ts";
import { rendersView, type SidePart, sideEntryOf } from "./session-parts.ts";

/** Offers and validates the same set of groups, returning the first eligible group a policy chooses. */
export function choosePaneDestination(
	{ tree, source, focused, view, focus, pending }: OpenInputs,
	views: AreaGrid["views"],
	entries: readonly SidePart[],
	policies: readonly SessionPanePlacementPolicy[] | undefined,
	report: (what: string, reason: string) => void,
): PaneGroup | undefined {
	if (policies === undefined || policies.length === 0) return undefined;
	const eligible = groupsOf(tree).filter(
		(group) =>
			(focus || !pending || group.pending !== focused) &&
			group.tabs.some((pane) => {
				if (pane === TRANSCRIPT) return true;
				const tab = views[pane];
				return rendersView(tab, sideEntryOf(tab, entries));
			}),
	);
	if (eligible.length === 0) return undefined;
	const context: SessionPanePlacementContext = {
		tree,
		source,
		focused,
		view: view.kind === "part" ? { kind: "part", part: view.part } : { kind: "thing", thing: view.thing },
		focus,
		pending,
		eligibleGroups: eligible.map((group) => group.paneGroup),
	};
	for (const policy of policies) {
		let id: ReturnType<SessionPanePlacementPolicy["choose"]>;
		try {
			id = policy.choose(context);
		} catch {
			// A thrown value could contain the open context. Report only the policy and failure.
			report(`pi.coding: session pane placement "${policy.id}"`, "choose threw");
			continue;
		}
		if (id === undefined) continue;
		const group = eligible.find((group) => group.paneGroup === id);
		if (group !== undefined) return group;
		report(`pi.coding: session pane placement "${policy.id}"`, "choose returned an ineligible group");
	}
	return undefined;
}
