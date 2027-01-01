// Selects an offered group other than the group the open came from.

import type { SessionPanePlacementContext } from "@earendil-works/pi-roam/v1/web/coding";
import { groupOf, type PaneGroupId } from "@earendil-works/pi-roam/v1/web/layout";

/** Chooses the first offered group other than the source's group, using focus when there is no source. */
export function chooseOtherGroup({
	tree,
	source,
	focused,
	eligibleGroups,
}: SessionPanePlacementContext): PaneGroupId | undefined {
	const reference = groupOf(tree, source ?? focused)?.paneGroup;
	return eligibleGroups.find((group) => group !== reference);
}
