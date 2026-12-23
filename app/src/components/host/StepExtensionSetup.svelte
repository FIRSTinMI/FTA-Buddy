<script lang="ts">
	import { Button, Indicator, Input, Select, Toggle } from "flowbite-svelte";
	import { onMount } from "svelte";
	import type { ExtensionConfig } from "../../../../shared/types";
	import { navigate } from "../../router";
	import { hostWizardStore } from "../../stores/hostWizard";
	import { LATEST_EXTENSION_VERSION } from "../../util/updater";

	let extensionDetected = $state(false);
	let extensionEnabled = $state(false);
	let extensionUpdate = $state(false);
	let fmsDetected = $state(false);
	let extensionVersion = $state("unknown version");
	let teams: number[] = [];
	let waitingForFirstConnectionTest = $state(true);
	let fieldMonitor = $state(!$hostWizardStore.notepadOnly);
	let useSignalR = $state($hostWizardStore.useSignalR ?? false);
	let fmsApiEnabled = $state($hostWizardStore.fmsApiEnabled ?? true);
	let scoreAutofill = $state($hostWizardStore.scoreAutofill ?? false);
	let sourceMode = $state<"fms" | "cheesy">($hostWizardStore.sourceMode ?? "fms");
	// Cheesy Arena's IP is fixed by FRC convention (10.0.100.5); only the port is configurable.
	let cheesyPort = $state($hostWizardStore.cheesyPort ?? 8080);

	/** Settings changed on this page; the extension's stored values no longer replace them. */
	const changed = new Set<string>();

	/** Turns the extension on. Carries only the settings passed, so nothing stored is overwritten. */
	function sendEnable(settings: ExtensionConfig = {}) {
		window.postMessage({ source: "page", type: "enable", ...settings }, "*");
	}

	function changeSetting(settings: ExtensionConfig) {
		for (const key of Object.keys(settings)) changed.add(key);
		sendEnable(settings);
	}

	function showStored(stored: ExtensionConfig) {
		if (!changed.has("fieldMonitor")) fieldMonitor = stored.fieldMonitor ?? fieldMonitor;
		if (!changed.has("useSignalR")) useSignalR = stored.useSignalR ?? useSignalR;
		if (!changed.has("fmsApiEnabled")) fmsApiEnabled = stored.fmsApiEnabled ?? fmsApiEnabled;
		if (!changed.has("scoreAutofill")) scoreAutofill = stored.scoreAutofill ?? scoreAutofill;
		if (!changed.has("sourceMode")) sourceMode = stored.sourceMode ?? sourceMode;
		if (!changed.has("cheesyPort")) cheesyPort = stored.cheesyPort ?? cheesyPort;
	}

	// Friendly name for the selected field system (the detection indicator uses it).
	let fieldSystemName = $derived(sourceMode === "cheesy" ? "Cheesy Arena" : "FMS");

	$effect(() => {
		// Re-ping shortly after a field-system switch so the indicator updates
		// promptly instead of sitting on "Not Detected" (the extension needs a
		// moment to rebuild its data source for the new mode).
		sourceMode;
		const t = setTimeout(() => window.postMessage({ source: "page", type: "ping" }, "*"), 600);
		return () => clearTimeout(t);
	});

	let canAdvance = $derived(
		extensionDetected && extensionEnabled && (fmsDetected || (!fieldMonitor && !fmsApiEnabled)),
	);

	window.addEventListener("message", (event) => {
		if (event.data.type === "pong") {
			waitingForFirstConnectionTest = false;
			extensionDetected = true;
			extensionVersion = "v" + event.data.version;
			extensionUpdate = event.data.version < LATEST_EXTENSION_VERSION;
			extensionEnabled = event.data.enabled;
			fmsDetected = event.data.fms;
			teams = event.data.teams ?? [];
			// Extensions before 1.26.33 send no `stored`, and their `fieldMonitor: false` may be an unset default.
			showStored(event.data.stored ?? { ...event.data, fieldMonitor: event.data.fieldMonitor || undefined });

			if (fmsDetected) window.postMessage({ source: "page", type: "getEventCode" }, "*");
		}
	});

	async function checkConnection() {
		window.postMessage({ source: "page", type: "ping" }, "*");
		await new Promise((resolve) => setTimeout(resolve, 3000));
		if (!extensionDetected || !extensionEnabled || !fmsDetected) {
			waitingForFirstConnectionTest = false;
			checkConnection();
		}
	}

	onMount(() => {
		sendEnable();
		window.postMessage({ source: "page", type: "ping" }, "*");
		setTimeout(() => {
			if (!extensionDetected) window.postMessage({ source: "page", type: "ping" }, "*");
		}, 500);
		setTimeout(() => {
			checkConnection();
		}, 1000);
	});

	function advance() {
		hostWizardStore.set({
			notepadOnly: !fieldMonitor,
			useSignalR,
			fmsApiEnabled,
			scoreAutofill,
			sourceMode,
			cheesyPort,
			teams,
		});
		navigate("/manage/host/create");
	}
</script>

{#if waitingForFirstConnectionTest}
	<div class="flex justify-center py-8">
		<div class="w-8 h-8 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
	</div>
{/if}

<div class={waitingForFirstConnectionTest ? "blur-sm pointer-events-none" : ""}>
	<h1 class="text-3xl font-bold mb-4">Extension Setup</h1>

	<p class="text-lg mb-6">
		FTA Buddy needs the Chrome extension installed and connected to your field system
		{#if sourceMode === "cheesy"}
			(Cheesy Arena at
			<code class="bg-neutral-200 dark:bg-neutral-900 px-2 py-0.5 rounded-lg">10.0.100.5:{cheesyPort}</code>)
		{:else}
			(FMS at
			<code class="bg-neutral-200 dark:bg-neutral-900 px-2 py-0.5 rounded-lg">10.0.100.5</code>)
		{/if}
		to stream live field data. Make sure you have the FTA's permission to connect to run this software.
	</p>

	<div class="flex flex-col gap-3 mb-6">
		<div class="inline-flex gap-2 font-bold">
			{#if extensionDetected}
				{#if extensionUpdate}
					<Indicator color="yellow" class="my-auto" />
					<span class="text-yellow-300">
						Extension Update Available ({extensionVersion} &rarr; {LATEST_EXTENSION_VERSION})
					</span>
					<a
						href="https://chromewebstore.google.com/detail/fta-buddy/kddnhihfpfnehnnhbkfajdldlgigohjc"
						class="text-blue-400 hover:underline"
						target="_blank">Update</a
					>
				{:else if extensionEnabled}
					<Indicator color="green" class="my-auto" />
					<span class="text-green-500">Extension Enabled ({extensionVersion})</span>
				{:else}
					<Indicator color="yellow" class="my-auto" />
					<span class="text-yellow-300">Extension Not Enabled</span>
					<button class="text-blue-400 hover:underline" onclick={() => sendEnable()}>Enable</button>
				{/if}
			{:else}
				<Indicator color="red" class="my-auto" />
				<span class="text-red-500">Extension Not Detected</span>
				<a
					href="https://chromewebstore.google.com/detail/fta-buddy/kddnhihfpfnehnnhbkfajdldlgigohjc"
					class="text-blue-400 hover:underline"
					target="_blank">Install</a
				>
			{/if}
		</div>
		{#if !extensionDetected}
			<div class="text-sm text-gray-500">You may have to refresh the page after installing the extension</div>
		{/if}

		{#if fieldMonitor || fmsApiEnabled}
			<div class="inline-flex gap-2 font-bold">
				<Indicator color={fmsDetected ? "green" : "red"} class="my-auto" />
				{#if fmsDetected}
					<span class="text-green-500">{fieldSystemName} Detected</span>
				{:else}
					<span class="text-red-500">{fieldSystemName} Not Detected</span>
				{/if}
			</div>
		{/if}
	</div>

	<div class="flex flex-col gap-4 mb-6">
		<!-- Card 0: Field System -->
		<div class="flex flex-col gap-3 border border-neutral-700 rounded-xl p-4">
			<div class="flex items-center justify-between gap-4">
				<div class="text-left min-w-0">
					<p class="font-semibold">Field System</p>
					<p class="text-sm text-gray-400">
						The field management system at your event. Choose Cheesy Arena if you are not running official
						FMS.
					</p>
				</div>
				<Select bind:value={sourceMode} onchange={() => changeSetting({ sourceMode })} class="w-44 shrink-0">
					<option value="fms">FMS</option>
					<option value="cheesy">Cheesy Arena</option>
				</Select>
			</div>

			{#if sourceMode === "cheesy"}
				<div class="flex items-center justify-between gap-4 border-t border-neutral-700 pt-3">
					<div class="text-left min-w-0">
						<p class="font-semibold">Cheesy Arena Port</p>
						<p class="text-sm text-gray-400">
							Port of the Cheesy Arena web server on <code>10.0.100.5</code>. Leave at the default
							<code>8080</code> unless you changed it.
						</p>
					</div>
					<div class="w-28 shrink-0">
						<Input
							type="number"
							min="1"
							max="65535"
							bind:value={cheesyPort}
							oninput={() => changed.add("cheesyPort")}
							onchange={() => changeSetting({ cheesyPort })}
							placeholder="8080"
						/>
					</div>
				</div>
			{/if}
		</div>

		<!-- Card 1: Field Monitor -->
		<div class="flex flex-col gap-3 border border-neutral-700 rounded-xl p-4">
			<div class="flex items-center justify-between gap-4">
				<div class="text-left min-w-0">
					<p class="font-semibold">Field Monitor</p>
					<p class="text-sm text-gray-400">
						Streams real-time field data to your device, including robot connection status, battery levels,
						and cycle timing.
					</p>
				</div>
				<Toggle bind:checked={fieldMonitor} onchange={() => changeSetting({ fieldMonitor })} class="shrink-0" />
			</div>

			{#if fieldMonitor && sourceMode === "fms"}
				<div class="flex items-center justify-between gap-4 border-t border-neutral-700 pt-3">
					<div class="text-left min-w-0">
						<p class="font-semibold">Use SignalR</p>
						<p class="text-sm text-gray-400">
							Connects to FMS via SignalR for a more integrated experience including live match state,
							cycle time tracking, and FMS note sync. When disabled, the extension scrapes the FMS
							FieldMonitor page instead.
						</p>
					</div>
					<Toggle bind:checked={useSignalR} onchange={() => changeSetting({ useSignalR })} class="shrink-0" />
				</div>
			{/if}

			{#if fieldMonitor && useSignalR && sourceMode === "fms"}
				<div class="flex items-center justify-between gap-4 border-t border-neutral-700 pt-3">
					<p class="font-semibold text-left min-w-0">Fill "Not Set" scores in Test/Practice matches</p>
					<Toggle
						bind:checked={scoreAutofill}
						onchange={() => changeSetting({ scoreAutofill })}
						class="shrink-0"
					/>
				</div>
			{/if}
		</div>

		<!-- Card 2: FMS API Calls -->
		<div class="flex flex-col gap-3 border border-neutral-700 rounded-xl p-4">
			<div class="flex items-center justify-between gap-4">
				<div class="text-left min-w-0">
					<p class="font-semibold">FMS API Calls</p>
					<p class="text-sm text-gray-400">
						Enables fetching match logs, team lists, and schedule details directly from FMS. When disabled,
						schedule data falls back to The Blue Alliance and match logs will not be captured.
					</p>
				</div>
				<Toggle
					bind:checked={fmsApiEnabled}
					onchange={() => changeSetting({ fmsApiEnabled })}
					class="shrink-0"
				/>
			</div>
		</div>
	</div>

	<Button disabled={!canAdvance} onclick={advance}>Next</Button>
</div>
