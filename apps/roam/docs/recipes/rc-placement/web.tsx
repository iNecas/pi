// Open new Steps tabs in the first eligible group of Coding's session frame.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { SessionPanePlacements } from "@earendil-works/pi-roam/v1/web/coding";
import { StepsPane } from "@earendil-works/pi-roam/v1/web/transcript";
import { placementPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	self.contribute(SessionPanePlacements, [
		{
			id: placementPlugin.id("steps-first-group"),
			choose: ({ view, eligibleGroups }) =>
				view.kind === "part" && view.part === StepsPane.part ? eligibleGroups[0] : undefined,
		},
	]);
});
