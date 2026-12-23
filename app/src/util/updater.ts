import { get } from "svelte/store";
import { eventStore } from "../stores/event";
import { settingsStore } from "../stores/settings";
import { userStore } from "../stores/user";

export const LATEST_EXTENSION_VERSION = "1.26.33";

interface Version {
	changelog?: string;
	update?: () => void;
}

/**
 * Compare two dotted version strings numerically (segment by segment). Needed
 * because a plain string sort/compare orders "2.7.9.10" BEFORE "2.7.9.9"
 * (lexicographically "1" < "9"), which broke update detection once the 4th
 * segment reached double digits. Returns <0, 0, or >0 like a sort comparator.
 * For any all-single-digit versions this matches the old string comparison,
 * so existing behaviour is unchanged.
 */
export function compareVersions(a: string, b: string): number {
	const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
	const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
	const len = Math.max(pa.length, pb.length);
	for (let i = 0; i < len; i++) {
		const d = (pa[i] ?? 0) - (pb[i] ?? 0);
		if (d !== 0) return d;
	}
	return 0;
}

export const VERSIONS: { [key: string]: Version } = {
	"2.7.13.20": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.33</h2>
        <ul>
        <li>Use SignalR off by default</li>
        <li>Setup wizard keeps the extension's stored settings</li>
        <li>No FMS team or match log polling during a match when scraping</li>
        </ul>
        `,
	},
	"2.7.13.19": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.32</h2>
        <ul>
        <li>Reports its own errors to the server so they can be diagnosed without a screen share</li>
        </ul>
        <h2 class="font-bold mt-2">Admin</h2>
        <ul>
        <li>Logs tab: Range filter, data on request, many more server events and integration payloads</li>
        <li>Event cards: "FMS Notepad" chip, Auto events chip removed</li>
        </ul>
        `,
	},
	"2.7.13.18": {
		changelog: `
        <ul>
        <li>Fixed being signed out of the installed app</li>
        </ul>
        `,
	},
	"2.7.13.17": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.31</h2>
        <ul>
        <li>Needed for remote enable/disable and the admin per-event switch</li>
        <li>Radio kiosk: the connect page keeps the kiosk's own spinner after Program; no "Programming" panel left on the success or waiting screens</li>
        </ul>
        `,
	},
	"2.7.13.16": {
		changelog: `
        <h2 class="font-bold mt-2">Admin dashboard</h2>
        <ul>
        <li>Events, Analytics and Logs tabs</li>
        <li>Extension switch per event</li>
        <li>Extensions can be enabled or disabled remotely</li>
        </ul>
        <h2 class="font-bold mt-2">Extension</h2>
        <ul>
        <li>Notice on the field monitor and event settings when an admin has switched extensions off</li>
        <li>Keeps a once-a-minute connection so it can be managed while disabled</li>
        </ul>
        `,
	},
	"2.7.13.15": {
		changelog: `
        <h2 class="font-bold mt-2">FTC dashboard</h2>
        <ul>
        <li>Progress bars follow the BioBuzz playoff bracket</li>
        <li>League meets without playoffs</li>
        <li>Practice matches not counted</li>
        </ul>
        `,
	},
	"2.7.13.14": {
		changelog: `
        <h2 class="font-bold mt-2">FTC dashboard</h2>
        <ul>
        <li>League meets hidden unless "League meets" is checked</li>
        <li>Faster first load</li>
        </ul>
        `,
	},
	"2.7.13.13": {},
	"2.7.13.12": {
		changelog: `
        <h2 class="font-bold mt-2">Notepad</h2>
        <ul>
        <li>Type @ in a note reply to mention someone; they get a notification</li>
        <li>iOS: push notifications no longer stop after a few</li>
        </ul>
        `,
	},
	"2.7.13.11": {
		changelog: `
        <h2 class="font-bold mt-2">Notepad</h2>
        <ul>
        <li>The feed shows every note by default, not only open ones</li>
        </ul>
        `,
		// "Open" was the old default, so a saved "Open" is almost always the default, not a choice.
		update: () => {
			settingsStore.update((s) => {
				if (s.supportFeedStatusFilter === "Open") s.supportFeedStatusFilter = "all";
				return s;
			});
		},
	},
	"2.7.13.10": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.28</h2>
        <ul>
        <li>Radio kiosk connect screen: large team number and one Program button</li>
        <li>Radio kiosk programming screen: amber page, large spinner, team, "Do not unplug" and the status checks</li>
        <li>Radio kiosk success screen: "You may now unplug the radio"</li>
        <li>Radio kiosk firmware screen: both versions large and one Update firmware button</li>
        </ul>
        `,
	},
	"2.7.13.9": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.27</h2>
        <ul>
        <li>Gold confetti on the radio kiosk success screen</li>
        </ul>
        `,
	},
	"2.7.13.8": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.8</h1>
        <ul>
        <li>Troubleshooting chat now reads the screenshots posted in CSA Slack threads, not just the text</li>
        </ul>
        `,
	},
	"2.7.13.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.7</h1>
        <ul>
        <li>Click anywhere on the station log graph to jump the Driver Station events to that moment</li>
        </ul>
        `,
	},
	"2.7.13.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.6</h1>
        <ul>
        <li>The upload page now says plainly that logs arrived, with the team, event and match it worked out</li>
        <li>The welcome tour no longer opens over the upload, shared log and public note pages</li>
        </ul>
        `,
	},
	"2.7.13.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.5</h1>
        <ul>
        <li>Sending the same files twice returns the first upload instead of making a second one</li>
        <li>Uploads can be re-read after a parser fix, so old ones pick up the team and the corrected times</li>
        </ul>
        `,
	},
	"2.7.13.4": {
		changelog: `
        <h2 class="font-bold mt-2">Extension v1.26.26</h2>
        <ul>
        <li>Radio kiosk turns the whole page green when a radio programs, until the next radio</li>
        </ul>
        `,
	},
	"2.7.13.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.3</h1>
        <ul>
        <li>Driver Station log uploads find the team number on their own</li>
        <li>Driver Station log times were five hours late, so match windows and battery minimums were taken from the whole session instead of the match</li>
        </ul>
        `,
	},
	"2.7.13.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.2</h1>
        <ul>
        <li>Fixed losing your role and admin access on some page loads</li>
        </ul>
        `,
	},
	// Same feature, finished: only-unset towers, test match by match number, and
	// the copy trimmed. The bump is what makes deployed clients reload.
	"2.7.13.1": {},
	"2.7.13.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.13.0</h1>
        <ul>
        <li>Score Autofill: test and practice matches commit without filling in the scoring panel</li>
        <li>Only the selections a ref never made are filled in</li>
        <li>Off by default, and only in test and practice</li>
        <li>Set it in the host wizard, from Event Management, or from the new cog on the Scorekeeper page</li>
        </ul>
        `,
	},
	"2.7.12.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.12.0</h1>
        <ul>
        <li>Teams can send you their logs and robot code from a public page</li>
        <li>Takes Driver Station logs, WPILib data logs, CTRE Hoot, telemetry CSVs, SystemCore bundles and zipped code</li>
        <li>Unified match station log shows FMS log, uploaded DS log, and DS events log</li>
        <li>AI Troubleshooting chat can read FMS and uploaded logs</li>
        <li>Privacy policy updated</li>
        </ul>
        `,
	},
	"2.7.11.4": {},
	"2.7.10.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.10.1</h1>
        <ul>
        <li>New Sources page from the chat, showing everything answers come from</li>
        <li>The WPILib, REV, CTRE and Vivid docs we download are now browsable page by page</li>
        <li>Current limits: added REV smart current limits alongside the Talon FX stator and supply pair</li>
        <li>Corrections across the guides from a full content review, including brownout voltages, Driver Station tab names and the field static IP</li>
        <li>Status lights: photo of the OM5P radio in the Archive</li>
        </ul>
        `,
	},
	"2.7.10.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.10.0</h1>
        <ul>
        <li>New Troubleshooting section in the sidebar - pick what you are seeing and it walks you through the fix, step by step</li>
        <li>Separate guides for on the field and in the pit, since what you check first is different</li>
        <li>Chat that answers from WPILib, REV, CTRE and Vivid docs, past CSA tickets and the CSA Slack, with a source on every answer</li>
        <li>Paste a team's public GitHub repo in the chat and it will read their code</li>
        <li>Troubleshooting notes: a knowledge base written from resolved CSA tickets and Slack, grouped by topic</li>
        <li>Status lights: tap any row for what it means and what to do</li>
        <li>Status lights: roboRIO 1 and 2 split where they differ, SystemCore added, radio now listed by LED like every other device</li>
        <li>Status lights: new Archive section at the bottom for retired hardware, starting with the OM5P radio</li>
        <li>More controller troubleshooting: the F310 X/D switch, and checking Device Manager when a controller does not show up</li>
        <li>Field monitor: the team dialog is full screen and uses the new step by step format</li>
        </ul>
        `,
	},
	"2.7.9.15": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.15</h1>
        <p class="my-1 font-bold">Field monitor</p>
        <ul>
        <li>Average cycle time no longer jumps to 7m00s during a match - a schedule update mid-match was resetting the displayed average to its fallback</li>
        </ul>
        `,
	},
	"2.7.9.14": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.14</h1>
        <ul>
        <li>Scorekeeper: much larger text throughout - big match number, larger cycle stat cards, and a substantially bigger schedule table (incl. team numbers)</li>
        </ul>
        `,
	},
	"2.7.9.13": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.13</h1>
        <ul>
        <li>Scorekeeper: the page no longer starts scrolled down - only the match schedule scrolls to the live match, the page stays at the top</li>
        <li>Removed the redundant "(current)" tag on the level tabs</li>
        </ul>
        `,
	},
	"2.7.9.12": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.12</h1>
        <ul>
        <li>Scorekeeper view now uses the full laptop width, with larger match/cycle cards and a much larger, more readable match schedule table</li>
        </ul>
        `,
	},
	"2.7.9.11": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.11</h1>
        <ul>
        <li>Field monitor: on desktop the current battery voltage is now larger and the match-minimum smaller, for a clearer at-a-glance hierarchy</li>
        </ul>
        `,
	},
	"2.7.9.10": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.10</h1>
        <ul>
        <li>Field monitor: fixed the desktop battery current voltage being clipped on the right (the trailing "v" is now always visible)</li>
        </ul>
        `,
	},
	"2.7.9.9": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.9</h1>
        <ul>
        <li>Field monitor: on desktop the battery match-minimum sits in the bottom-left and the current voltage in the bottom-right, both clear of the graph. Mobile is unchanged.</li>
        </ul>
        `,
	},
	"2.7.9.8": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.8</h1>
        <ul>
        <li>Field monitor: the battery match-minimum marker is now a 🦆</li>
        </ul>
        `,
	},
	"2.7.9.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.7</h1>
        <ul>
        <li>Field monitor: the battery match-minimum voltage now has a 🪫 marker so it stands apart from the current voltage at a glance</li>
        </ul>
        `,
	},
	"2.7.9.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.6</h1>
        <ul>
        <li>Field monitor: the battery match-minimum voltage is now larger and brighter, so it is readable at a glance on desktop instead of blending into the cell</li>
        </ul>
        `,
	},
	"2.7.9.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.5</h1>
        <p class="my-1 font-bold">Field monitor</p>
        <ul>
        <li>Tapping a robot's battery, net, or any status cell now opens that team's detail - it was always opening the first team</li>
        <li>iPhone: the current and minimum battery voltages no longer overlap - the big current reading is centered with the gray match-minimum right below it</li>
        <li>iPhone: the Net box no longer overflows its cell when a team is focused</li>
        </ul>
        <p class="my-1 font-bold">Display</p>
        <ul>
        <li>New Light / Dark / System theme option in Settings - pick System and the app follows your phone's light/dark setting live (default stays Dark)</li>
        <li>Fixed text overlap and horizontal scrolling on iPhone across the scorekeeper, checklist, notes, match logs, flashcards, event settings, and toast messages</li>
        </ul>
        `,
	},
	"2.7.9.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.4</h1>
        <ul>
        <li>Scorekeeper schedule now shows one level at a time - defaults to the current level (so practice hides once quals start) with tabs to flip back to earlier levels</li>
        <li>The schedule is a scrollable box with a sticky header and auto-scrolls to keep the current match in view</li>
        </ul>
        `,
	},
	"2.7.9.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.3</h1>
        <ul>
        <li>Fixed QR/link event invites sometimes showing a "missing authorization header" error before the sign-in state finished loading</li>
        </ul>
        `,
	},
	"2.7.9.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.2</h1>
        <ul>
        <li>Scorekeeper lineups: much bigger team numbers so practice, test, and playoff lineups are easier to read at a glance</li>
        </ul>
        `,
	},
	"2.7.9.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.1</h1>
        <ul>
        <li>Lineup Entry: each station now saves on its own, so a red-side and a blue-side volunteer can enter at the same time without overwriting each other, and each sees the other's cells fill in live</li>
        </ul>
        `,
	},
	"2.7.9.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.9.0</h1>
        <p class="my-1 font-bold">New Scorekeeper view</p>
        <ul>
        <li>One live, auto-updating view of the whole event - browse any match, past or upcoming, like the notepad</li>
        <li>Alliances import automatically from FMS after selection, including backup robots - no manual entry</li>
        <li>File playoff lineup cards for T613: one card per alliance holds both its red-side and blue-side lineup, and the latest card carries forward to every match</li>
        <li>Rich match table: scheduled time, actual start, schedule delta, cycle time, and final scores, with team numbers and a search box</li>
        <li>Replay finder: find the best slot to re-run a match so no team ends up back-to-back</li>
        <li>New "Lineup Entry" page for roaming volunteers to set practice/test field lineups from a phone, synced live to the scorekeeper</li>
        </ul>
        <h2 class="font-bold mt-2">Extension v1.26.20</h2>
        <ul>
        <li>Schedule sync now includes team numbers, final scores, and match status, and imports alliances directly from FMS</li>
        </ul>
        `,
	},
	"2.7.8.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.8.1</h1>
        <ul>
        <li>Reconfigure a connected extension from any device - event settings now works through the server, not just the browser the extension is installed in</li>
        <li>Extension <strong>v1.26.19</strong>: manage every setting, including the field system and Cheesy Arena port, from the popup</li>
        </ul>
        `,
	},
	"2.7.8.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.8.0</h1>
        <ul>
        <li>Added Cheesy Arena support for offseason events not running official FMS, with a configurable port</li>
        </ul>
        `,
	},
	"2.7.7.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.7.2</h1>
        <ul>
        <li>Added ability to merge tickets</li>
        <li>Added ability to create ticket from Slack message</li>
        <li>Handle @ mentions from Slack correctly</li>
        <li>Fix a bunch of combined view bugs</li>
        <li>Fixed handling of new lines in Nexus requests</li>
        <li>Added backup data source for match list when creating a ticket, for when extension is not in use</li>
        </ul>
        `,
	},
	"2.7.7.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.7.1</h1>
        <ul>
        <li>Fix Slack integration not using the user's username</li>
        <li>Added QR Code for joining event</li>
        <li>Added link to support Discord server</li>
        <li>Fixed light mode bugs</li>
        <li>Combined view checklist shows all sub-events now</li>
        </ul>
        `,
	},
	"2.7.7.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.7.0</h1>
        <strong>Happy DCMP Update!</strong>
        <ul>
        <li>Add refused help status for notes</li>
        <li>Meshed event improvements</li>
        <li>Remove &gt;&gt;&gt; from Nexus messages</li>
        <li>Backend performance improvements</li>
        <li>Ability to manually remove team from event</li>
        <li>Use Nexus API to get event status when missing FMS integration</li>
        <li>Add proper support for inter-divisional playoffs</li>
        </ul>
        `,
	},
	"2.7.6.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.6.0</h1>
        <ul>
        <li>Magic link for joining events - copy from event settings or click the button in the CSA Slack channel</li>
        <li>All Slack note and log links now auto-join the event when clicked</li>
        <li>Checklist: click column headers (Present, Inspected, Radio, Connection) to sort incomplete teams first</li>
        </ul>
        `,
	},
	"2.7.5.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.5.2</h1>
        <ul>
        <li>Add schedule start time & cycle time to notepad field view</li>
        <li>Fix slack integration messing up assignees</li>
        </ul>
        `,
	},
	"2.7.5.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.5.1</h1>
        <ul>
        <li>Nexus pit map: find any team's pit directly from the checklist, team history, or a note</li>
        </ul>
        `,
	},
	"2.7.5.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.5.0</h1>
        <ul>
        <li>Local account improvements: access the notepad and create notes without signing in</li>
        </ul>
        `,
	},
	"2.7.4.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.4.1</h1>
        <ul>
        <li>Added the ability to select a CSA or RI or neither for a note</li>
        <li>Sync notes from Nexus via Slack bot</li>
        </ul>
        `,
	},
	"2.7.4.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.4.0</h1>
        <ul>
        <li>In the notepad feed if you type a team number you can view their team history</li>
        </ul>
        `,
	},
	"2.7.3.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.3.2</h1>
        <ul>
        <li>Fixed cycle time data from scraping extension</li>
        <li>Added "FTA Buddy Native" to extension, add FTA Buddy features to the official field monitor</li>
        <li>Fix match log fetching in scraping and notepad only mode</li>
        </ul>`,
	},
	"2.7.3.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.3.1</h1>
        <ul>
        <li>Made the extension poll for schedule details since don't have SignalR for that anymore</li>
        <li>Fixed a bug where the exact ahead/behind was not calculated if schedule details were uploaded late</li>
        </ul>
        `,
	},
	"2.7.3.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.3.0</h1>
        <ul>
        <li>Updated the extension to scrape the field monitor page instead of connecting to SignalR</li>
        </ul>
        `,
	},
	"2.7.2.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.2.0</h1>
        <ul>
        <li>New step-by-step event creation flow</li>
        <li>Notepad Only mode: Use FTA Buddy without SignalR integration</li>
        <li>Extension now automatically uploads match logs that were missed</li>
        <li>Event Settings page accessible from the sidebar at any time</li>
        </ul>`,
	},
	"2.7.1.9": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.9</h1>
        <ul>
        <li>Fixed the field monitor on the stupid FTA Laptop screen</li>
        <li>Improvements to the note report, and AI report</li>
        <li>Linkify autodetected events</li>
        <li>Wrong match in team history</li>
        </ul>`,
	},
	"2.7.1.8": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.8</h1>
        <ul>
        <li>Assign notes to any user who has joined the event</li>
        <li>Back button now works correctly when opening notes or logs from Slack links</li>
        <li>Navigating back from a note in field view returns to the same match you were viewing</li>
        <li>Match log button added to Slack message when a match is attached to a note after creation</li>
        </ul>`,
	},
	"2.7.1.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.7</h1>
        <ul>
        <li>Added a "Resolved by" field to notes so you can see who closed a note</li>
        </ul>`,
	},
	"2.7.1.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.6</h1>
        <ul>
        <li>Fixed field view match navigation (prev/next arrows)</li>
        <li>Fixed layout shift from LIVE/SCHEDULED badge</li>
        </ul>`,
	},
	"2.7.1.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.5</h1>
        <ul>
        <li>Fixed event link redirects not recognizing the current event</li>
        <li>Fixed support field view DS colors to match field monitor</li>
        <li>Browse upcoming scheduled matches in notepad field view</li>
        <li>Field view now only shows notes from the current event</li>
        <li>Yellow warning badge on teams with open notes in field view</li>
        <li>Click team name/number on a note to go to team history</li>
        <li>Auto-detected events converted to notes now post to Slack</li>
        </ul>`,
	},
	"2.7.1.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.4</h1>
        <ul>
        <li>Ability to link your FTA Buddy and Slack accounts</li>
        <li>Or it falls back to your Slack nickname</li>
        </ul>`,
	},
	"2.7.1.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.3</h1>
        <ul>
        <li>Fixed message duplication from Slack sync</li>
        <li>Extension update: On-Site column detected correctly in Nexus</li>
        </ul>`,
	},
	"2.7.1.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.2</h1>
        <ul>
        <li>Fixed some QR Codes in the references section</li>
        </ul>`,
	},
	"2.7.1.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.1</h1>
        <ul>
        <li>Removed duplicate text on Slack messages</li>
        <li>Added event code to URLs so your app switches to the correct event</li>
        <li>Added a previous event selector on the login page</li>
        </ul>`,
	},
	"2.7.1.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.1.0</h1>
        <ul>
        <li>Probably fixed the memory leak</li>
        <li>Auto-link newly created match events to an existing open note for the same team/match</li>
        <li>Sort notes/feed by updated_at and gray out resolved notes</li>
        </ul>`,
	},
	"2.7.0.8": {
		changelog: "",
	},
	"2.7.0.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.7</h1>
        <ul>
        <li>Subtract overnight hours from ahead/behind calculation</li>
        </ul>`,
	},
	"2.7.0.6": {
		changelog: "",
	},
	"2.7.0.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.5</h1>
        <ul>
        <li>Back button on team history and note pages now correctly returns to the previous page</li>
        <li>Next match details shown on note and team history view</li>
        <li>Matches played since a note was created are shown on the view note page</li>
        <li>AI event report improvements</li>
        <li>SSE reconnects faster after connection loss</li>
        <li>Fixed memory leaks on field monitor</li>
        </ul>`,
	},
	"2.7.0.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.4</h1>
        <ul>
        <li>Fix BWU being off scale on match logs</li>
        <li>Hopefully make fullscreen detection work better</li>
        </ul>`,
	},
	"2.7.0.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.3</h1>
        <ul>
        <li>Fixed most recent reply showing wrong role on note cards</li>
        <li>Issue severity is now used to determine the primary issue type on match events (DS > Radio > RIO > Code > others)</li>
        <li>Match logs with no teams assigned are now discarded</li>
        </ul>`,
	},
	"2.7.0.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.2</h1>
        <ul>
        <li>Combine multiple match events into one card</li>
        <li>Save filters on the notes page</li>
        </ul>`,
	},
	"2.7.0.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.1</h1>
        <p>Week 1 bug fixes</p>
        <ul>
        <li>Test matches with blank teams now have the log downloaded correctly</li>
        <li>Fixed a bug with FTA App sync causing duplicate notes</li>
        <li>Added a "Field Monitor" switch to the extension so you don't have multiple extensions pushing updates simultaneously</li>
        <li>Fixed extension configuration from the web app</li>
        </ul>`,
	},
	"2.7.0.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.7.0.0</h1>
        <ul>
        <li>Auto-generated match events: detected issues from match log analysis now appear on the notepad feed</li>
        <li>AI-generated event report summarizing field issues across the whole event</li>
        <li>Push notifications are now working reliably</li>
        <li>Updated 2026 status light reference</li>
        <li>Updated field manual references</li>
        <li>Improved match log charts</li>
        <li>Added FMS FTA App sync</li>
        <li>Added Nexus inspection status sync</li>
        <li>Mobile UI fixes for iOS and Android</li>
        <li>Settings pages cleaned up</li>
        </ul>`,
	},
	"2.6.9.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.9.0</h1>
        <ul>
        <li>Made the event code automatically correct if the FIRST code differs from TBA</li>
        <li>Added a extension reconfigure button on the "See Event Pin" page</li>
        <li>Extension <strong>v1.25</strong> Major rework, now with status indicators</li>
        </ul>`,
	},
	"2.6.8.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.8.7</h1>
        <ul>
        <li>Fixed meshed events for not admin users</li>
        </ul>`,
	},
	"2.6.8.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.8.6</h1>
        <ul>
        <li>Fixed the exit fullscreen button not showing</li>
        </ul>`,
	},
	"2.6.8.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.8.5</h1>
        <ul>
        <li>Allowed rotation in PWA</li>
        <li>Fix event dashboard for meshed event</li>
        </ul>`,
	},
	"2.6.8.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.8.4</h1>
        <ul>
        <li>Added Pokemon Music Pack</li>
        </ul>`,
	},
	"2.6.8.3": {},
	"2.6.8.2": {},
	"2.6.8.1": {},
	"2.6.8": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.8</h1>
        <ul>
        <li>Moved to using one subscription for everything to try and fix weird issues with changes in field state not being detected</li>
        <li>Some changes to cycle time display which should make it work better after reloading the page</li>
        </ul>`,
	},
	"2.6.7": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.7</h1>
        <ul>
        <li>Fixed cycle timer not resetting when match starts</li>
        <li>App should load faster on slow connections</li>
        <li>Extension <strong>v1.23</strong> should be more stable</li>
        </ul>`,
	},
	"2.6.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.6</h1>
        <ul>
        <li>Added exact ahead/behind time</li>
        <li>Notes page actually filters to the team in the url (like when you click on the team in the field monitor)</li>
        <li>Extension <strong>v1.20</strong> fixes a problem with Nexus checklist syncing</li>
        </ul>`,
	},
	"2.6.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.5</h1>
        <ul>
        <li>Fixed iOS Login</li>
        <li>Extension <strong>v1.19</strong> can be installed on WPA kiosk to automatically check off teams when they program their radio</li>
        </ul>`,
	},
	"2.6.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.4</h1>
        <ul>
        <li>Added 98th percentile min voltage for battery</li>
        <li>Added abiity to join event with event token and not have to login</li>
        <li>Extension <strong>v1.18</strong> can scrape Nexus team list page and sync inspection status, physically here, and radio programming if you create a custom column for that</li>
        </ul>
        `,
	},
	"2.6.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.3</h1>
        <ul>
        <li>Fixed the audio alerts not working</li>
        <li>Changed A stop to be A with green background</li>
        <li>Extension <strong>v1.15</strong> can scrape Nexus inspection page and automatically check off teams as they get inspected</li>
        </ul>`,
	},
	"2.6.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.2</h1>
        <ul>
        <li>Made the average cycle time now a rolling average of 10 matches</li>
        <li>New Slack integration for tickets</li>
        <li>Ability to attach match log to existing ticket</li>
        </ul>`,
	},
	"2.6.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.1</h1>
        <ul>
        <li>Fixed the bug where the field monitor didn't work until the match preview was gone</li>
        <li>Made signal strength larger and colored</li>
        <li>Other assorted bug fixes</li>
        </ul>`,
	},
	"2.6.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.6.0</h1>
        <ul>
        <li>Welcome to 2025 Reefscape!</li>
        <li>Complete overhaul of the ticket system</li>
        <li>Added ability to change your role in the settings menu</li>
        <li>Created different layout of the app for CSAs</li>
        <li>Added a notifications page</li>
        <li>Added way more information to the references page</li>
        <li>Made reference pages public</li>
        <li>FTC event status tracker</li>
        </ul>
        <h2 class="font-bold">Extension v1.13</h2>
        <ul>
        <li>2025 support</li>
        </ul>`,
		update: () => {
			eventStore.set({ code: "", pin: "", teams: [], users: [] });
			userStore.set({
				email: "",
				username: "",
				id: 0,
				token: "",
				eventToken: "",
				role: "FTA",
				admin: false,
			});
		},
	},
	"2.5.6": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.6</h1>
        <ul>
        <li>Radio will show green if a signal is detected, even if DS is still not connected</li>
        <li>Add a open ticket warning emoji</li>
        <li>New radio signal display</li>
        <li>Finally fixed the link to a team's notes from the monitor</li>
        <li>Event Dashboard</li>
        <li>Event Reports</li>
        <li>Match log analysis</li>
        </ul>`,
	},
	"2.5.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.5</h1>
        <ul>
        <li>Fix the graphs on the monitor</li>
        </ul>`,
	},
	"2.5.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.4</h1>
        <ul>
        <li>Graph for ping</li>
        <li>Button to test music in settings menu</li>
        </ul>`,
	},
	"2.5.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.3</h1>
        <ul>
        <li>Added Lofi music genere</li>
        <li>Music is syncronized, so everyone with the same genere selection hears the same track</li>
        <li>WIP on push notifications</li>
        </ul>`,
		update: () => {
			settingsStore.update((s) => {
				s.notificationCategories.robot = false;
				s.notifications = false;
				return s;
			});
		},
	},
	"2.5.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.2</h1>
        <ul>
        <li>More reliable cycle time tracking</li>
        <li>Ticket notifications</li>
        <li>Redesigned the monitor page</li>
        <li>Added more cycle time and schedule data</li>
        <li>Music during field reset</li>
        <li>Automatic update prompts</li>
        </ul>`,
	},
	"2.5.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.1</h1>
        <ul>
        <li>Light theme for you heathens</li>
        <li>Fixed problem with FMS event code not matching TBA</li>
        <li>Match Logs (non team-specific)</li>
        </ul>
        `,
	},
	"2.5.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.5.0</h1>
        <p class="my-2 font-bold">Yay! Big update</p>
        <ul>
        <li>New event creation flow</li>
        <li>Added match logs</li>
        <li>Synced radio/inspection checklist</li>
        <li>🔍 when an uninspected team is in a match</li>
        <li>Direct SignalR connection</li>
        <li>Use FTA Buddy as your primary monitor</li>
        <li>Automatic extension configuration</li>
        <li>New vivid hosting radio in references</li>
        <li>Maybe IOS will let you install this as an app now lol</li>
        <li>FIM specific packing instructions</li>
        <li>Share button in match log will generate QR code to share that station's log with the team</li>
        </ul>`,
		update: () => {
			eventStore.set({ code: "", pin: "", teams: [], users: [] });
			userStore.set({ ...get(userStore), eventToken: "" });
		},
	},
	"2.4.5": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.5</h1>
        <ul>
        <li>A fullscreen mode</li>
        <li>Google sign in! If you already created an account using the same email as your gmail, you can sign in with either.</li>
        <li>You can click on the QR Codes in references to navigate to the PDF yourself.</li>
        <li>Radio signal strength is now displayed</li>
        </ul>
        `,
	},
	"2.4.4": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.4</h1>
        <ul>
        <li>More robust websocket connection</li>
        <li>Audio alerts! (enable in settings)</li>
        </ul>
        `,
	},
	"2.4.3": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.3</h1>
        <ul>
        <li>Server side time tracking so it's more accurate</li>
        <li>Reset time tracking when prestart completes</li>
        <li>Larger text on flashcards</li>
        <li>General UI Improvements</li>
        </ul>`,
	},
	"2.4.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.2</h1>
        <ul>
        <li>👀 on a team row if a status takes longer than normal to improve</li>
        <li>Make the battery graph update in detailed view</li>
        <li>Corrected RIO status lights in references</li>
        </ul>`,
	},
	"2.4.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.1</h1>
        <ul>
        <li>Added a timer in the detailed status view that shows how long since the last status change</li>
        </ul>`,
	},
	"2.4.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.4.0</h1>
        <ul>
        <li>Vibrations when a robot looses connection during a match</li>
        <li>Hamburger menu for easier use in web browser</li>
        <li>Fixed the graphical bug with the battery graph being in the wrong position</li>
        <li>Improved some troubleshooting information</li>
        </ul>
        <p class="font-bold mt-2">Chrome extension (v1.4):</p>
        <ul>
        <li>Handle A-Stops</li>
        <li>Toggle to enable/disable extension</li>
        <li>Automatically disable extension after the event ends</li>
        <li>Option to manually specify server url (for development)</li>
        </ul>`,
	},
	"2.3.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.3.2</h1>
        <ul>
        <li>Larger text on desktop for easier reading</li>
        </ul>`,
	},
	"2.3.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.3.1</h1>
        <ul>
        <li>Better battery monitoring</li>
        <li>Handles A-Stops</li>
        </ul>`,
	},
	"2.3.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.3.0</h1>
        <ul>
        <li>Major overhaul of the backend</li>
        <li>Added authentication for events</li>
        <li>WIP on redoing the notes and tickets page</li>
        </ul>`,
	},
	"2.2.2": {
		changelog: `
        <h1 class="text-lg font-bold">v2.2.2</h1>
        <ul>
        <li>Event feed in notes for CSAs</li>
        <li>Notification icon on notes tab</li>
        <li>Various bug fixes</li>
        </ul>`,
	},
	"2.2.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.2.1</h1>
        <ul>
        <li>Monitor will auto-reconnect after the app is inactive for a longer period of time</li>
        <li>Handle rio but no code correctly for new 2024 monitor update</li>
        </ul>`,
	},
	"2.2.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.2.0</h1>
        <ul>
        <li>Added a welcome screen</li>
        <li>Error handling for websocket connection</li>
        </ul>`,
	},
	"2.1.1": {
		changelog: `
        <h1 class="text-lg font-bold">v2.1.1</h1>
        Fixed note store`,
	},
	"2.1.0": {
		changelog: `
        <h1 class="text-lg font-bold">v2.1.0</h1>
        <ul>
        <li>Made notes work</li>
        <li>Added a new settings page</li>
        <li>Added a new developer mode setting</li>
        </ul>`,
	},
};

export function update(
	currentVersion: string,
	newVersion: string,
	openWelcome: () => void,
	openChangelog: (arg0: string) => void,
	dontShowDialogs: boolean = false,
) {
	let changelog = "";
	if (currentVersion == "0") {
		currentVersion = newVersion;
		settingsStore.update((s) => {
			s.version = newVersion;
			return s;
		});
		if (!dontShowDialogs) openWelcome();
	} else if (currentVersion !== newVersion) {
		let updatesToDo = [];

		for (let v in VERSIONS) {
			if (compareVersions(v, currentVersion) > 0) {
				updatesToDo.push(v);
				if (VERSIONS[v].changelog) {
					changelog += VERSIONS[v].changelog;
				}
			}
		}

		const updateIsOnlyPatch =
			currentVersion.split(".").slice(0, 3).join(".") === newVersion.split(".").slice(0, 3).join(".");

		if (!dontShowDialogs && !updateIsOnlyPatch && changelog !== "") openChangelog(changelog);

		console.info("[AUTH] updater: queued migrations - " + updatesToDo.join(", "));

		for (let v of updatesToDo) {
			console.info("[AUTH] updater: running migration " + v);
			if (VERSIONS[v].update) VERSIONS[v].update();
			console.info("[AUTH] updater: migration " + v + " complete");
		}

		currentVersion = newVersion;
		settingsStore.update((s) => {
			s.version = newVersion;
			return s;
		});

		console.log("Sucessfully updated to " + newVersion);
	}
}
