// Temporary development control for inspecting an accepted session open.

import { Button } from "@earendil-works/elanor-react";
import { Popover } from "@earendil-works/pi-roam/v1/web";
import { TitleBarItem } from "@earendil-works/pi-roam/v1/web/chrome";
import type { OpenInputs } from "./area-moves.ts";

/** Shows only the latest pre-open inputs, on demand. */
export function SessionOpenTrace({ inputs }: { readonly inputs: OpenInputs | undefined }) {
	return (
		<TitleBarItem>
			<Popover.Root modal={false}>
				<Popover.Trigger data-dev-open-trace="" render={<Button>Open trace</Button>} />
				<Popover.Portal>
					<Popover.Positioner sideOffset={4}>
						<Popover.Popup aria-label="Session open trace" initialFocus={false}>
							<pre data-dev-open-inputs="" style={{ maxHeight: "65vh", maxWidth: "85vw", overflow: "auto" }}>
								{inputs === undefined
									? "No accepted opens"
									: JSON.stringify({ ...inputs, source: inputs.source ?? null }, null, 2)}
							</pre>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		</TitleBarItem>
	);
}
