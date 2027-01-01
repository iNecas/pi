// Contributes the other-pane choice to Coding's shared session frame.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { SessionPanePlacements } from "@earendil-works/pi-roam/v1/web/coding";
import { chooseOtherGroup } from "./placement.ts";
import { twoPanePolicyPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	self.contribute(SessionPanePlacements, [{ id: twoPanePolicyPlugin.id("other-group"), choose: chooseOtherGroup }]);
});
