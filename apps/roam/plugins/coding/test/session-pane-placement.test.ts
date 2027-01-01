// Coding offers only renderable, safe groups and uses the first valid answer, without reporting open data.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { groupOf, zoomPane } from "@earendil-works/pi-roam/v1/web/layout";
import { type AreaView, FRESH_AREA, openView, paneOfView, TRANSCRIPT } from "../area-grid.ts";
import type { OpenInputs } from "../area-moves.ts";
import type { SessionPanePlacementContext, SessionPanePlacementPolicy } from "../contract.web.ts";
import { messages } from "../messages.ts";
import { choosePaneDestination } from "../session-pane-placement.ts";
import type { SidePart } from "../session-parts.ts";

const VIEW = { kind: "part", part: "test.opened", tabs: "each", piece: ["not for the policy"] } as const;
const CHAT = groupOf(FRESH_AREA.tree, TRANSCRIPT)!;
const INPUTS: OpenInputs = {
	tree: FRESH_AREA.tree,
	source: TRANSCRIPT,
	focused: TRANSCRIPT,
	view: VIEW,
	alreadyOpen: false,
	focus: true,
	pending: false,
};

const REGISTERED: SidePart = {
	slot: "side",
	part: "test.registered",
	title: messages.message("chat"),
	icon: () => null,
	component: () => null,
	pieceOf: () => [],
	placement: "below",
	opens: "open",
	tabs: "one",
	tabTitle: () => undefined,
	keepMounted: false,
};

/** A stored side view with no registered part. */
const HIDDEN = { kind: "part", part: "test.hidden", tabs: "one", piece: [] } as const;

/** Each of these opens makes a new group below Chat, most recent closest to Chat. */
const below = (grid: typeof FRESH_AREA, view: AreaView) =>
	openView(grid, view, { focus: true, focusedGroup: CHAT.paneGroup, placement: "below" });

const unexpectedReport = (what: string, reason: string) => assert.fail(`${what}: ${reason}`);

describe("session pane placement", () => {
	it("tries each policy once until a valid answer, with only view identity and value-free diagnostics", () => {
		const called: string[] = [];
		const offered: SessionPanePlacementContext[] = [];
		const reports: [string, string][] = [];
		const other = groupOf(below(FRESH_AREA, HIDDEN).tree, paneOfView(HIDDEN))!;
		const policies: SessionPanePlacementPolicy[] = [
			{ id: "test.decline", choose: () => undefined },
			{
				id: "test.throw",
				choose: (context) => {
					throw context;
				},
			},
			{ id: "test.invalid", choose: () => other.paneGroup },
			{ id: "test.valid", choose: (context) => context.eligibleGroups[0] },
			{ id: "test.unused", choose: () => CHAT.paneGroup },
		];
		const traced = policies.map(
			({ id, choose }): SessionPanePlacementPolicy => ({
				id,
				choose: (context) => {
					called.push(id);
					offered.push(context);
					return choose(context);
				},
			}),
		);
		const next = choosePaneDestination(INPUTS, {}, [], traced, (what, reason) => reports.push([what, reason]));
		assert.equal(next, FRESH_AREA.tree);
		assert.deepEqual(called, ["test.decline", "test.throw", "test.invalid", "test.valid"]);
		const expected = {
			tree: FRESH_AREA.tree,
			source: TRANSCRIPT,
			focused: TRANSCRIPT,
			view: { kind: "part", part: VIEW.part },
			focus: true,
			pending: false,
			eligibleGroups: [CHAT.paneGroup],
		};
		assert.deepEqual(offered, [expected, expected, expected, expected]);
		assert.deepEqual(reports, [
			['pi.coding: session pane placement "test.throw"', "choose threw"],
			['pi.coding: session pane placement "test.invalid"', "choose returned an ineligible group"],
		]);
	});

	it("offers groups in tree order, including things and registered side views even when zoom hides them", () => {
		const thing = { kind: "thing", thing: ids.thing("unavailable"), piece: [] } as const;
		const side = { kind: "part", part: REGISTERED.part, tabs: "one", piece: [] } as const;
		const { views, tree: unzoomed } = below(below(below(FRESH_AREA, thing), HIDDEN), side);
		const tree = zoomPane(unzoomed, TRANSCRIPT);
		const hidden = groupOf(tree, paneOfView(HIDDEN))!;
		const sideGroup = groupOf(tree, paneOfView(side))!;
		const thingGroup = groupOf(tree, paneOfView(thing))!;
		const offered: SessionPanePlacementContext[] = [];
		const reports: string[] = [];
		const next = choosePaneDestination(
			{ ...INPUTS, tree },
			views,
			[REGISTERED],
			[
				{ id: "test.hidden", choose: () => hidden.paneGroup },
				{
					id: "test.inspect",
					choose: (context) => {
						offered.push(context);
						return thingGroup.paneGroup;
					},
				},
			],
			(what) => reports.push(what),
		);
		assert.equal(next, thingGroup);
		assert.deepEqual(
			offered.map((context) => context.eligibleGroups),
			[[CHAT.paneGroup, sideGroup.paneGroup, thingGroup.paneGroup]],
		);
		assert.deepEqual(reports, ['pi.coding: session pane placement "test.hidden"']);
	});

	it("skips a focused preview's group only for a background preview, and calls nobody without a destination", () => {
		const { tree, views } = openView(FRESH_AREA, VIEW, {
			focus: true,
			focusedGroup: CHAT.paneGroup,
			tab: "pending",
			destination: CHAT,
		});
		const thing = { kind: "thing", thing: ids.thing("background"), piece: ["not for the policy"] } as const;
		const inputs = { ...INPUTS, tree, view: thing, source: undefined, focused: paneOfView(VIEW), pending: true };
		const offered: SessionPanePlacementContext[] = [];
		const policies: SessionPanePlacementPolicy[] = [
			{
				id: "test.inspect",
				choose: (context) => {
					offered.push(context);
					return context.eligibleGroups[0];
				},
			},
		];
		assert.equal(
			choosePaneDestination({ ...inputs, focus: false }, views, [], policies, unexpectedReport),
			undefined,
		);
		assert.deepEqual(offered, []);
		assert.equal(choosePaneDestination(inputs, views, [], policies, unexpectedReport), tree);
		assert.equal(
			choosePaneDestination({ ...inputs, focus: false, pending: false }, views, [], policies, unexpectedReport),
			tree,
		);
		assert.deepEqual(
			offered.map(({ view, eligibleGroups }) => ({ view, eligibleGroups })),
			[
				{ view: { kind: "thing", thing: thing.thing }, eligibleGroups: [CHAT.paneGroup] },
				{ view: { kind: "thing", thing: thing.thing }, eligibleGroups: [CHAT.paneGroup] },
			],
		);
	});
});
