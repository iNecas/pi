// Contributes the other-pane choice to Coding's shared session frame.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { ViewPlacement } from "@earendil-works/pi-roam/v1/web/coding";
import { chooseOtherGroup } from "./placement.ts";
import { twoPaneViewPlacementPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
	self.contribute(ViewPlacement, [{ id: twoPaneViewPlacementPlugin.id("other-group"), choose: chooseOtherGroup }]);
});
