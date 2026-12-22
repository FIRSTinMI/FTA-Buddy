// Landing list for /troubleshoot. Ordered by how a volunteer describes the problem, not by part.
// Each entry opens a tree at its start node.

export interface Symptom {
	readonly label: string;
	readonly detail: string;
	readonly tree: string;
}

export const symptoms: readonly Symptom[] = [
	{
		label: "Robot won't connect on the field",
		detail: "Field monitor not green before or during a match.",
		tree: "field-connection",
	},
	{
		label: "Robot won't connect in the pit",
		detail: "DS cannot reach the robot on a tether or the team's own radio.",
		tree: "pit-connect",
	},
	{
		label: "Robot cuts out, reboots, or lags during a match",
		detail: "Dies, browns out, drops its connection, or goes laggy once the match runs.",
		tree: "match-drops",
	},
	{
		label: "Motors or mechanisms do not respond",
		detail: "One device or a whole section is dead, CAN errors in the DS.",
		tree: "can",
	},
	{
		label: "Main breaker trips, or the robot browns out",
		detail: "Breaker pops under load, voltage sags, PDH or PDP lights look wrong.",
		tree: "power",
	},
	{ label: "Code will not deploy", detail: "Deploy fails from the team laptop in the pit.", tree: "code-deploy" },
	{
		label: "SystemCore lights look wrong, or it reboots",
		detail: "Status red, no lights, DS cannot see it.",
		tree: "systemcore",
	},
	{ label: "roboRIO lights look wrong", detail: "Status blinking, Power red or amber, Comm off.", tree: "roborio" },
	{
		label: "Radio lights look wrong, or no Wi-Fi in the pit",
		detail: "Power, PoE vs barrel, link lights, programming.",
		tree: "radio",
	},
	{
		label: "Joysticks or the DS laptop are the problem",
		detail: "Joystick unavailable, USB, firewall, Ethernet vs Wi-Fi.",
		tree: "driver-station",
	},
];
