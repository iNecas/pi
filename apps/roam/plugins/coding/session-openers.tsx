// The session's openers, bound to a pane only around its content.

import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { PaneId } from "@earendil-works/pi-roam/v1/web/layout";
import { SubagentPane } from "@earendil-works/pi-roam/v1/web/subagents";
import {
	type OpenConversation,
	OpenConversationProvider,
	SessionSideProvider,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { type ReactNode, useCallback, useMemo } from "react";
import { TRANSCRIPT } from "./area-grid.ts";
import type { AreaActions, AreaMoves } from "./area-moves.ts";

/** Provides both existing openers with the same source, or no source for frame controls. */
export function SessionOpeners({
	sideFor,
	focus,
	main,
	pane,
	children,
}: {
	readonly sideFor: AreaMoves["sideFor"];
	readonly focus: AreaActions["focus"];
	readonly main: ConversationKey | undefined;
	readonly pane?: PaneId;
	readonly children: ReactNode;
}) {
	const side = useMemo(() => sideFor(pane), [sideFor, pane]);
	// A subagent's tab in this area (a chip of a transcript, a row of the summary's list, a command); the main
	// conversation's transcript focused.
	const open = useCallback<OpenConversation>(
		(conversation) => {
			if (conversation === main) focus(TRANSCRIPT, { by: "tab" });
			else side.open(SubagentPane, conversation);
		},
		[focus, side, main],
	);
	return (
		<OpenConversationProvider value={open}>
			<SessionSideProvider value={side}>{children}</SessionSideProvider>
		</OpenConversationProvider>
	);
}
