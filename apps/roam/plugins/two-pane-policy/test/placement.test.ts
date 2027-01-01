// The other-pane policy uses the source group when available and only chooses from the groups Coding offers.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SessionPanePlacementContext } from "@earendil-works/pi-roam/v1/web/coding";
import { groupOf, type PaneId, paneTree, splitPane } from "@earendil-works/pi-roam/v1/web/layout";
import { chooseOtherGroup } from "../placement.ts";

// Layout hosts name their panes; these are the panes of this test's host.
const A = "a" as PaneId;
const B = "b" as PaneId;
const C = "c" as PaneId;

const start = paneTree([A, B, C]);
const tree = splitPane(splitPane(start, C, start.paneGroup, "right"), B, start.paneGroup, "right");
const a = start.paneGroup;
const b = groupOf(tree, B)!.paneGroup;
const c = groupOf(tree, C)!.paneGroup;
const open: SessionPanePlacementContext = {
	tree,
	source: B,
	focused: A,
	view: { kind: "part", part: "test.side" },
	focus: true,
	pending: false,
	eligibleGroups: [a, b, c],
};

describe("Two-pane view placement", () => {
	it("uses the source group rather than the focused group", () => {
		assert.equal(chooseOtherGroup(open), a);
	});

	it("uses the focused group when there is no source", () => {
		assert.equal(chooseOtherGroup({ ...open, source: undefined }), b);
	});

	it("chooses the first offered alternative when several are eligible", () => {
		assert.equal(chooseOtherGroup({ ...open, source: A }), b);
	});

	it("declines when Coding offers no other group", () => {
		assert.equal(chooseOtherGroup({ ...open, eligibleGroups: [b] }), undefined);
	});
});
