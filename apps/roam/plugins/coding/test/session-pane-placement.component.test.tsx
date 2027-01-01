// A page facet uses the public placement registry in both shared session frames. A declined open still uses the side part's hint.

import assert from "node:assert/strict";
import { it } from "node:test";
import { defineFacet, plugin, Translations } from "@earendil-works/pi-roam/v1";
import { DESKTOP } from "@earendil-works/pi-roam/v1/testing";
import { Components, componentOf, FolderIcon, plugin as webPlugin } from "@earendil-works/pi-roam/v1/web";
import { SessionPanePlacements } from "@earendil-works/pi-roam/v1/web/coding";
import { SessionParts, sidePart, Transcript, useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { at, codingPage } from "../../../test/coding-page.tsx";
import codingFrameProbe from "../../../test/plugins/coding-frame-probe/web.tsx";
import { here, present } from "../../../test/world-page.tsx";

const placementPlugin = plugin("test.placement");
const placementWeb = webPlugin("test.placement");
const Selected = placementWeb.sidePart<undefined>("selected");
const Declined = placementWeb.sidePart<undefined>("declined");
const messages = placementPlugin.messages({ en: { selected: "Selected", declined: "Declined" } });

/** Issue opens from the transcript without focusing either target. */
function OpenButtons() {
	const side = useSessionSide();
	return (
		<>
			<button onClick={() => side?.open(Selected, undefined, { focus: false })} type="button">
				Open selected
			</button>
			<button onClick={() => side?.open(Declined, undefined, { focus: false })} type="button">
				Open declined
			</button>
		</>
	);
}

const placement = defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	self.contribute(Components, [componentOf(Transcript, OpenButtons, { replaces: true })]);
	self.contribute(SessionParts, [
		sidePart({
			token: Selected,
			title: messages.message("selected"),
			icon: FolderIcon,
			component: () => null,
			placement: "below",
		}),
		sidePart({
			token: Declined,
			title: messages.message("declined"),
			icon: FolderIcon,
			component: () => null,
			placement: "below",
		}),
	]);
	self.contribute(SessionPanePlacements, [
		{
			id: placementPlugin.id("choose"),
			choose: ({ view, eligibleGroups }) =>
				view.kind === "part" && view.part === Selected.part ? eligibleGroups[0] : undefined,
		},
	]);
});

for (const placed of [false, true]) {
	it(`uses placement and fallback in ${placed ? "a placed SessionFrame" : "the Coding app"}`, async () => {
		const { page, deployFix } = await codingPage(
			{
				viewport: DESKTOP,
				conversations: true,
				facets: [
					{ name: "placement", facet: placement },
					...(placed ? [{ name: "coding-frame-probe", facet: codingFrameProbe }] : []),
				],
			},
			({ pi, p3, deployFix }) => ({
				address: placed ? `/w/${pi}/${p3}?app=roam-coding-frame-probe.app` : at([pi, p3, deployFix]),
			}),
		);
		const frame = `[data-coding-session='${deployFix}']`;
		const chatTab = await present(`${frame} [data-pane-tab='transcript']`);
		const chat = chatTab.closest("[data-pane-group]")?.getAttribute("data-pane-group");
		assert.ok(chat);
		const address = here();
		await page.user.click(await page.screen.findByRole("button", { name: "Open selected" }));
		const selected = await present(`${frame} [data-pane-tab='side:${Selected.part}']`);
		assert.equal(
			selected.closest("[data-pane-group]")?.getAttribute("data-pane-group"),
			chat,
			"opens into Chat's group",
		);
		assert.equal(document.querySelectorAll(`${frame} [data-pane-group]`).length, 1);
		await page.user.click(page.screen.getByRole("button", { name: "Open declined" }));
		const declined = await present(`${frame} [data-pane-tab='side:${Declined.part}']`);
		assert.notEqual(
			declined.closest("[data-pane-group]")?.getAttribute("data-pane-group"),
			chat,
			"the below hint splits",
		);
		assert.equal(document.querySelectorAll(`${frame} [data-pane-group]`).length, 2);
		assert.equal(here(), address);
	});
}
