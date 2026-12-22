<script lang="ts">
	import Icon, { loadIcons } from "@iconify/svelte";
	// Preload the sidebar/nav icons so they don't pop in on first open.
	loadIcons([
		"mdi:television",
		"mdi:television-guide",
		"mdi:clipboard-outline",
		"mdi:clipboard-list-outline",
		"mdi:clipboard-edit-outline",
		"mdi:file-document",
		"mdi:message-alert",
		"mdi:account-switch",
		"mdi:package",
		"mdi:database-export-outline",
		"mdi:shield-crown-outline",
		"mdi:information",
		"mdi:cog",
		"mdi:cog-outline",
		"mdi:menu",
		"mdi:lightning-bolt",
	]);
	import {
		Button,
		CloseButton,
		Drawer,
		Indicator,
		Modal,
		Sidebar,
		SidebarGroup,
		SidebarItem,
		SidebarWrapper,
		Toast,
	} from "flowbite-svelte";
	import { Router as SvRouter } from "sv-router";
	import { onDestroy, onMount, tick } from "svelte";
	import { get } from "svelte/store";
	import { formatTime } from "../../shared/formatTime";
	import type { Profile, TeamList } from "../../shared/types";
	import SettingsModal from "./components/SettingsModal.svelte";
	import WelcomeModal from "./components/WelcomeModal.svelte";
	import { trpc } from "./main";
	import { navigate, route } from "./router";
	import { eventStore } from "./stores/event";
	import { saveEvent } from "./stores/savedEvents";
	import { fullscreen } from "./stores/fullscreen";
	import { installPrompt } from "./stores/install-prompt";
	import { notificationsStore } from "./stores/notifications";
	import { settingsStore } from "./stores/settings";
	import { userStore as user } from "./stores/user";
	import {
		ensurePushRegistration,
		setupSwMessageHandler,
		startNotificationSubscription,
		stopNotificationSubscription,
	} from "./util/notifications";
	import { POWER_MONITOR_UI } from "./util/features";
	import { authReady, currentIdToken } from "./util/firebase";
	import { registerToast } from "./util/toast";
	import { track } from "./util/telemetry";
	import { startActiveHeartbeat } from "./util/activeHeartbeat";
	import { startErrorReporter } from "./util/errorReporter";
	import { compareVersions, update, VERSIONS } from "./util/updater";
	import { getPlayoffViewLabel } from "./util/playoffViewLabel";

	// On mount check if the user's permissions have changed
	onMount(async () => {
		try {
			// Wait for Firebase to restore a persisted session before asking the
			// server who we are. Without this the request goes out with an empty
			// Authorization header, the server finds no user, and the branch below
			// reads that as an expired session and resets the profile - losing the
			// admin flag on a user who was signed in the whole time.
			await authReady;
			// Whether this request actually carried credentials. Only a request the
			// server could have authenticated is allowed to invalidate the profile.
			const sentToken = (await currentIdToken()) !== "";

			// Do NOT pass token here - the Authorization header uses the live Firebase
			// ID token via currentIdToken(). The token in userStore can lag briefly on
			// boot and cause the server to resolve the wrong user (or fail).
			const checkAuth = await trpc.user.checkAuth.query({
				eventToken: $user.eventToken,
			});

			if (checkAuth.user) {
				user.set({
					...checkAuth.user,
					token: $user.token,
					eventToken: $user.eventToken,
					meshedEventToken: $user.meshedEventToken,
				});
				// Reconcile push subscription in case it was rotated while the app was closed.
				// Non-blocking: run in background, errors are logged but don't affect startup.
				ensurePushRegistration().catch(() => {});
			} else if (sentToken) {
				// Server returned no user for a token we did send: it is invalid or
				// expired - clear it.
				console.warn("[AUTH] Session invalid - clearing token.");
				user.set({
					email: "",
					username: "",
					id: -1,
					token: "",
					eventToken: $user.eventToken,
					role: "FTA",
					admin: false,
				});
			} else {
				// Signed out, or Firebase has no session to restore. Nothing was
				// authenticated, so there is no verdict to act on - leave the stored
				// profile alone rather than overwriting it with a signed-out one.
				console.info("[AUTH] checkAuth ran without a token; keeping the stored profile.");
			}

			// The flag decides whether the Power item renders in the sidebar, and a
			// device that just joined has never seen a settings push for it.
			if (checkAuth.event) {
				const powerMonitoring = checkAuth.event.powerMonitoring;
				const extensionsEnabled = checkAuth.event.extensionsEnabled !== false;
				eventStore.update((e) => ({ ...e, powerMonitoring, extensionsEnabled }));
			}

			if (checkAuth.event?.archived) {
				const code = get(eventStore).code;
				user.update((u) => ({ ...u, eventToken: "", meshedEventToken: "" }));
				eventStore.set({ code: "", pin: "", teams: [], users: [] });
				toast(
					"Event Archived",
					`${code ? code.toUpperCase() + " has" : "Your event has"} been archived. Please join a new event.`,
					"red-500",
					8000,
				);
				navigate("/manage/login");
			}
		} catch (err: any) {
			// Network / server error - do NOT clear the token to avoid false logouts on flaky connections
			console.warn("[AUTH] checkAuth request failed (not clearing token):", err.message);
		}

		// Auto-join event from magic link ?token= query param (used in Slack deep-links)
		const urlParams = new URLSearchParams(window.location.search);
		// Back from the Slack user-scope OAuth flow: reopen Settings and report the outcome
		const slackResult = urlParams.get("slack");
		if (slackResult) {
			settingsOpen = true;
			if (slackResult === "connected") toast("Slack", "Workspace connected", "green-500");
			else toast("Slack", `Connection failed: ${urlParams.get("reason") ?? "unknown"}`);
			urlParams.delete("slack");
			urlParams.delete("reason");
			const rest = urlParams.toString();
			history.replaceState(null, "", window.location.pathname + (rest ? `?${rest}` : ""));
		}
		const magicToken = urlParams.get("token");
		if (magicToken && $user.token && $user.eventToken !== magicToken) {
			try {
				const res = await trpc.event.joinByToken.mutate({ token: magicToken });
				if (res.subEvents) {
					user.set({ ...$user, eventToken: res.token, meshedEventToken: res.token });
					eventStore.set({
						code: res.code,
						pin: res.pin,
						meshedEventPin: res.pin,
						label: res.label,
						teams: res.teams as TeamList,
						users: res.users as Profile[],
						subEvents: res.subEvents,
						meshedEventCode: res.code,
						startDate: res.startDate ?? undefined,
						endDate: res.endDate ?? undefined,
						extensionsEnabled: res.extensionsEnabled !== false,
						joinedAt: new Date().toISOString().split("T")[0],
					});
					saveEvent({
						code: res.code,
						token: res.token,
						pin: res.pin,
						label: res.label,
						teams: res.teams as TeamList,
						users: res.users as Profile[],
						subEvents: res.subEvents,
						meshedEventCode: res.code,
						startDate: res.startDate ?? undefined,
						endDate: res.endDate ?? undefined,
					});
				} else {
					user.set({ ...$user, eventToken: res.token });
					eventStore.set({
						code: res.code,
						pin: res.pin,
						label: res.label,
						teams: res.teams as TeamList,
						users: res.users as Profile[],
						startDate: res.startDate ?? undefined,
						endDate: res.endDate ?? undefined,
						extensionsEnabled: res.extensionsEnabled !== false,
						joinedAt: new Date().toISOString().split("T")[0],
					});
					saveEvent({
						code: res.code,
						token: res.token,
						pin: res.pin,
						label: res.label,
						teams: res.teams as TeamList,
						users: res.users as Profile[],
						startDate: res.startDate ?? undefined,
						endDate: res.endDate ?? undefined,
					});
				}
				// Strip the token param from the URL without reloading
				window.history.replaceState({}, "", window.location.pathname);
			} catch {
				// Ignore - token may be invalid; user can join manually
			}
		}
	});

	const publicPaths = [
		"/",
		"/manage",
		"/manage/login",
		"/manage/google-signup",
		"/manage/host",
		"/manage/host/create",
		"/manage/event-settings",
		"/manage/meshed-event",
		"/ftc",
		"/troubleshoot",
		"/troubleshoot/chat",
		"/troubleshoot/kb",
		"/references",
		"/references/statuslights",
		"/references/componentmanuals",
		"/references/wiringdiagrams",
		"/references/softwaredocs",
		"/references/fieldmanuals",
		"/dashboard",
		"/manage/kiosk",
		"/join",
	];

	const eventTokenPaths = [
		"/monitor",
		"/checklist",
		"/logs",
		"/notepad",
		"/scorekeeper",
		"/field-lineup",
		"/power",
		"/uploads",
	];

	// Roles that can see the Scorekeeper view (playoff lineups).
	let canScorekeep = $derived($user.admin || ["Scorekeeper", "FTA", "FTAA", "System"].includes($user.role));

	function redirectForAuth() {
		// The server answers /references with a redirect to /references/, because a static folder has that name.
		const currentPath = route.pathname.replace(/\/+$/, "") || "/";
		const isPublicLog = currentPath.startsWith("/logs/") && currentPath.split("/")[3]?.length == 36;
		const isPublicNoteCreate = currentPath.startsWith("/notepad/submit/");
		// A team uploading their own logs has no account and no event token, and
		// neither does whoever opens a share link.
		const isPublicUpload = currentPath === "/upload" || currentPath.startsWith("/share/upload/");
		const isJoinLink = currentPath.startsWith("/join/");
		const isTroubleshoot = currentPath.startsWith("/troubleshoot");

		// An event token is enough for these. It matters that this returns before
		// the check below: on a refresh the Firebase id token is restored
		// asynchronously, so requiring it as well bounces the page to login for
		// the moment it takes to come back.
		if (
			$user.eventToken &&
			(eventTokenPaths.includes(currentPath) ||
				currentPath.startsWith("/logs") ||
				currentPath.startsWith("/notepad") ||
				currentPath.startsWith("/uploads"))
		) {
			return;
		}

		if (!publicPaths.includes(currentPath)) {
			//user trying to acces protected page
			if (!isPublicLog && !isPublicNoteCreate && !isJoinLink && !isTroubleshoot && !isPublicUpload) {
				//page is not public log or public note creation page
				if (!$user.token || !$user.eventToken) {
					navigate("/manage/login"); //user is either not logged in or does not have event token
				}
				//user is logged in and has event token -- no redirect
			}
			//page is public log/public note creation page -- no tokens needed
		} else if (currentPath == "/") {
			//user is accessing public path that is /
			if (!$user.eventToken) {
				navigate("/manage/login"); //user is missing event token
			}
			//user has event token -- no redirect
		}
	}

	onMount(() => {
		redirectForAuth();
		startActiveHeartbeat();
		startErrorReporter();
		user.subscribe(() => {
			redirectForAuth();
		});
	});

	// Load settings

	let settings = get(settingsStore);
	settingsStore.subscribe((value) => {
		settings = value;
	});

	function applyDark(dark: boolean) {
		if (dark) {
			document.documentElement.classList.add("dark");
		} else {
			document.documentElement.classList.remove("dark");
		}
		// Keep the resolved boolean in the store so components that read darkMode
		// directly (e.g. support feed text contrast) stay correct. Guard the write
		// so this doesn't re-trigger the effect in a loop.
		if (get(settingsStore).darkMode !== dark) {
			settingsStore.update((s) => ({ ...s, darkMode: dark }));
		}
	}

	$effect(() => {
		const mode = $settingsStore.themeMode;
		if (mode === "system") {
			const mq = window.matchMedia("(prefers-color-scheme: dark)");
			applyDark(mq.matches);
			const onChange = (e: MediaQueryListEvent) => applyDark(e.matches);
			mq.addEventListener("change", onChange);
			return () => mq.removeEventListener("change", onChange);
		}
		applyDark(mode === "dark");
	});

	$effect(() => {
		const page = route.pathname;
		const eventCode = $eventStore.code || undefined;
		track("page_view", eventCode, { page });
	});

	// Settings modal

	let settingsOpen = $state(false);
	function openSettings() {
		settingsOpen = true;
	}

	// Version/changelog modal

	const version = Object.keys(VERSIONS).sort(compareVersions).pop() || "0";
	let changelogOpen = $state(false);
	let changelog = $state("");
	function openChangelog(text: string) {
		changelog = text;
		changelogOpen = true;
	}

	function openFullChangelog() {
		for (let version in VERSIONS) {
			changelog += VERSIONS[version as keyof typeof VERSIONS].changelog ?? "";
		}
		changelogOpen = true;
	}

	// Welcome modal

	let welcomeOpen = $state(false);
	function openWelcome() {
		welcomeOpen = true;
	}

	// Update checking

	// The pages a team or a guest lands on, where an FTA Buddy welcome tour and a
	// changelog are somebody else's news. Read off window.location rather than the
	// router: this runs once, at init, before the router has resolved a path, so
	// `route.pathname` was still "/" here and every one of these pages opened with
	// the welcome modal over it. A team came to /upload to hand over their logs
	// and got a carousel about live match monitoring and installing the app.
	const landingPath = window.location.pathname;
	update(
		settings.version,
		version,
		openWelcome,
		openChangelog,
		landingPath.startsWith("/logs/") ||
			landingPath.startsWith("/notepad/submit/") ||
			landingPath.startsWith("/share/") ||
			landingPath === "/upload",
	);

	// Toast manager

	let showToast = $state(false);
	let toastTitle = $state("");
	let toastText = $state("");
	let toastColor = $state("red-500");
	function toast(title: string, text: string, color = "red-500", timeout = 5000) {
		toastTitle = title;
		toastText = text;
		toastColor = color;
		showToast = true;
		if (timeout < 0) return;
		setTimeout(() => {
			showToast = false;
		}, timeout);
	}

	registerToast(toast);

	// Auto-kick from stale (past) events on the Tuesday after the event ends
	function getTuesdayAfter(dateStr: string): Date {
		const d = new Date(dateStr + "T00:00:00");
		const day = d.getDay(); // 0=Sun,1=Mon,2=Tue,...
		const daysUntilTuesday = day <= 2 ? 2 - day : 9 - day;
		d.setDate(d.getDate() + daysUntilTuesday);
		return d;
	}

	function checkAndKickFromStaleEvent() {
		const event = get(eventStore);
		if (!event.code || !event.endDate) return;
		const endKickDate = getTuesdayAfter(event.endDate);
		let kickDate = endKickDate;
		if (event.joinedAt) {
			const d = new Date(event.joinedAt + "T00:00:00");
			d.setDate(d.getDate() + 7);
			const joinedKickDate = getTuesdayAfter(d.toISOString().split("T")[0]);
			if (joinedKickDate.getTime() > endKickDate.getTime()) kickDate = joinedKickDate;
		}
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		if (today >= kickDate) {
			const code = event.code;
			eventStore.set({ code: "", pin: "", teams: [], users: [] });
			user.update((u) => ({ ...u, eventToken: "" }));
			toast(
				"Event Ended",
				`You've been signed out of ${code.toUpperCase()} because the event has ended. You can rejoin it from the event switcher.`,
				"red-500",
				8000,
			);
		}
	}

	onMount(() => {
		checkAndKickFromStaleEvent();
		const handleVisibility = () => {
			if (document.visibilityState === "visible") checkAndKickFromStaleEvent();
		};
		document.addEventListener("visibilitychange", handleVisibility);
		return () => document.removeEventListener("visibilitychange", handleVisibility);
	});

	const toastColorClasses: Record<string, string> = {
		"red-500": "bg-red-200 dark:bg-red-700 text-red-950 dark:text-red-100",
		"green-500": "bg-green-200 dark:bg-green-700 text-green-950 dark:text-green-100",
	};

	// Auto update

	let versionPollInterval: ReturnType<typeof setInterval> | undefined;

	// When the deployed server version differs from the version this bundle was
	// built as, silently pull the new build instead of prompting: clear the caches,
	// drop the service worker, and reload onto the fresh assets. No popup - the app
	// updates itself the same way it would if it had been fully closed and reopened.
	//
	// NOTE: `app.version` is package.json's version; `settings.version` tracks the
	// latest key in the VERSIONS map (updater.ts). Keep those two in sync on every
	// release or the reload below can't reach a matching state. The sessionStorage
	// guard makes that failure a single wasted reload per server version rather than
	// an infinite loop.
	async function reloadForUpdate(serverVersion: string) {
		const guardKey = "reloaded-for-version";
		if (sessionStorage.getItem(guardKey) === serverVersion) return; // already tried this version this session
		sessionStorage.setItem(guardKey, serverVersion);
		try {
			const regs = await navigator.serviceWorker.getRegistrations();
			await Promise.all(regs.map((r) => r.unregister()));
			const keys = await caches.keys();
			await Promise.all(keys.map((k) => caches.delete(k)));
		} catch {
			// non-fatal - still reload even if SW/cache cleanup fails
		}
		window.location.reload();
	}

	async function checkVersion() {
		const data = await trpc.app.version.query();
		if (data !== settings.version) {
			reloadForUpdate(data);
		}
	}
	onMount(() => {
		checkVersion();
		versionPollInterval = setInterval(checkVersion, 60_000);
		setupSwMessageHandler();
		// Subscription is now driven by the $effect below - no need to start it here.
	});
	onDestroy(() => {
		clearInterval(versionPollInterval);
	});

	// Reactively start/stop the notification SSE subscription when the auth token changes
	// or when the notifications setting is toggled from anywhere (modal, settings screen, etc.).
	// IMPORTANT: must read $settingsStore (reactive store ref) NOT the plain `settings` variable -
	// plain variable reassignment is invisible to $effect's dependency tracker.
	$effect(() => {
		const token = $user.token;
		const wantsNotifications = $settingsStore.notifications;

		if (token && wantsNotifications) {
			startNotificationSubscription();
		} else {
			stopNotificationSubscription();
		}
	});

	// Subscribe to server-side event settings changes (playoffMode, notepadOnly,
	// powerMonitoring, extensionsEnabled) so all
	// connected clients update immediately when an FTA or admin toggles them.
	$effect(() => {
		const eventToken = $user.eventToken;
		if (!eventToken) return;
		const sub = trpc.event.settings.subscribe(undefined, {
			onData: (data) => {
				eventStore.update((e) => ({
					...e,
					playoffMode: data.playoffMode,
					notepadOnly: data.notepadOnly,
					powerMonitoring: data.powerMonitoring,
					extensionsEnabled: data.extensionsEnabled !== false,
				}));
			},
		});
		return () => sub.unsubscribe();
	});

	// App install prompt

	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		installPrompt.set(event as any);
	});

	window.addEventListener("appinstalled", () => {
		installPrompt.set(null);
	});

	let event = $state(get(eventStore));
	eventStore.subscribe((value) => {
		event = value;
	});

	let drawerOpen = $state(false);
	function openMenu() {
		drawerOpen = true;
	}

	let multiEventSelection = $state($user.meshedEventToken === $user.eventToken ? "combined" : $eventStore.code);
	let eventSwitcherOpen = $state(false);

	$effect(() => {
		multiEventSelection = $user.meshedEventToken === $user.eventToken ? "combined" : $eventStore.code;
	});

	function selectMeshedEvent(value: string) {
		multiEventSelection = value;
		eventSwitcherOpen = false;
		if (value === "combined") {
			user.set({
				...$user,
				eventToken: $user.meshedEventToken ?? "",
			});
			eventStore.set({
				...event,
				teams: event.subEvents?.flatMap((se) => se.teams) ?? event.teams,
				code: event.meshedEventCode ?? "",
				pin: event.meshedEventPin ?? event.pin,
				label: event.playoffMode ? getPlayoffViewLabel(event.meshedEventCode ?? event.code) : "Combined",
			});
			if (event.meshedEventCode)
				trpc.event.setActiveEvent.mutate({ eventCode: event.meshedEventCode }).catch(() => {});
			if (route.pathname.startsWith("/monitor") && !event.playoffMode) {
				navigate("/dashboard");
			}
		} else {
			user.set({
				...$user,
				eventToken: event.subEvents?.find((e) => e.code === value)?.token ?? "",
			});
			eventStore.set({ ...event, ...event.subEvents?.find((e) => e.code === value) });
			trpc.event.setActiveEvent.mutate({ eventCode: value }).catch(() => {});
			if (route.pathname.startsWith("/dashboard")) {
				navigate("/monitor");
			} else if (route.pathname.startsWith("/monitor") || route.pathname.startsWith("/notepad")) {
				window.location.reload();
			}
		}
	}

	onMount(() => {
		if ($user.token && route.pathname === "/") {
			if ($user.role === "FTA" || $user.role === "FTAA") {
				if (
					$user.meshedEventToken &&
					event &&
					event.subEvents &&
					$user.eventToken === $user.meshedEventToken &&
					!event.playoffMode
				) {
					navigate("/dashboard");
				} else {
					navigate("/monitor");
				}
			} else if ($user.role === "CSA" || $user.role === "RI") {
				navigate("/notepad");
			} else if ($user.role === "Scorekeeper") {
				navigate("/scorekeeper");
			}
		}
	});

	// True when on the combined meshed-event view (not yet in inter-divisional playoffs mode).
	// In this state the field monitor has no meaningful single field to show.
	let isCombinedView = $derived(
		!!$user.meshedEventToken &&
			$user.meshedEventToken === $user.eventToken &&
			!!$eventStore.subEvents?.length &&
			!$eventStore.playoffMode,
	);

	// Redirect away from /monitor (and / for FTA/FTAA) if we're in combined view (no single field to show)
	$effect(() => {
		const isFtaRole = $user.role === "FTA" || $user.role === "FTAA";
		if (isCombinedView && route.pathname.startsWith("/monitor")) {
			navigate("/dashboard");
		} else if (isCombinedView && route.pathname === "/" && isFtaRole) {
			navigate("/dashboard");
		}
	});

	let statusPollInterval: ReturnType<typeof setInterval> | undefined;
	let knownIssue = false;
	async function checkStatus() {
		const data = await trpc.app.status.query();
		if (
			data?.current &&
			(!event.code || data.effectedEvents.includes(event.code) || data.effectedEvents.length < 1)
		) {
			if (!knownIssue) {
				toast("Issue", data.message + " Started " + formatTime(data.startTime || new Date()), "red-500", -1);
			}
			knownIssue = true;
		} else {
			if (knownIssue) {
				toast("Resolved", "The issue has been resolved", "green-500");
			}
			knownIssue = false;
		}
	}

	onMount(() => {
		checkStatus();
		statusPollInterval = setInterval(checkStatus, 60_000);
	});
	onDestroy(() => {
		clearInterval(statusPollInterval);
	});

	let keyboardOpen = $state(false);
	let initialWindowHeight = 0;

	function updateAppHeight() {
		const vv = window.visualViewport;
		if (!vv) {
			document.documentElement.style.setProperty("--app-height", `${window.innerHeight}px`);
			return;
		}

		keyboardOpen = vv.height < initialWindowHeight * 0.85;

		document.documentElement.style.setProperty("--app-height", `${vv.height}px`);
		document.documentElement.style.setProperty("--vv-offset-top", `${vv.offsetTop}px`);
	}

	let isMobile = $state(false);

	onMount(() => {
		isMobile = window.matchMedia("(pointer: coarse)").matches;
		updateAppHeight();
		window.addEventListener("resize", updateAppHeight);
		window.visualViewport?.addEventListener("resize", updateAppHeight);
		window.visualViewport?.addEventListener("scroll", updateAppHeight);
	});

	onDestroy(() => {
		window.removeEventListener("resize", updateAppHeight);
		window.visualViewport?.removeEventListener("resize", updateAppHeight);
		window.visualViewport?.removeEventListener("scroll", updateAppHeight);
	});
</script>

{#if showToast}
	<div class="fixed bottom-0 left-0 p-4 z-100 max-w-[calc(100vw-2rem)]">
		<Toast
			class={`w-full max-w-lg p-4 shadow-sm gap-3 ${toastColorClasses[toastColor] ?? "bg-white dark:bg-gray-800 text-black dark:text-gray-400"}`}
		>
			<h3 class="text-lg font-bold text-left">{toastTitle}</h3>
			<p class="text-left">{toastText}</p>
		</Toast>
	</div>
{/if}

<WelcomeModal
	bind:welcomeOpen
	openChangelog={() => {
		welcomeOpen = false;
		openFullChangelog();
	}}
	closeModal={() => {
		welcomeOpen = false;
	}}
/>

<Modal bind:open={changelogOpen} dismissable autoclose outsideclose>
	{#snippet header()}
		<h1 class="text-2xl font-bold">Changelog</h1>
	{/snippet}
	<div class="text-left text-black dark:text-white">{@html changelog}</div>
	{#snippet footer()}
		<Button color="primary">Close</Button>
	{/snippet}
</Modal>

<SettingsModal bind:settingsOpen />

<Drawer bind:open={drawerOpen} id="sidebar" class="bg-neutral-200 p-0" dismissable={false}>
	<div class="flex items-center justify-between px-4 pt-3 pb-1">
		<h5 id="drawer-navigation-label-3" class="text-base font-semibold text-black uppercase dark:text-gray-400">
			Menu
		</h5>
		<CloseButton onclick={() => (drawerOpen = false)} class="text-black dark:text-white" />
	</div>
	{#if $user.meshedEventToken && event.subEvents}
		<div class="text-left px-4 pb-2">
			<span class="block mb-1 text-sm font-medium text-gray-900 dark:text-gray-300">Event Selection</span>
			<div class="relative">
				<button
					type="button"
					class="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm bg-primary-600 text-white"
					onclick={() => (eventSwitcherOpen = !eventSwitcherOpen)}
				>
					<span>
						{#if multiEventSelection === "combined"}
							{event.playoffMode ? getPlayoffViewLabel(event.meshedEventCode ?? event.code) : "Combined"}
						{:else}
							{event.subEvents.find((e) => e.code === multiEventSelection)?.label ?? multiEventSelection}
						{/if}
					</span>
					<svg
						class="w-3 h-3 ml-2 transition-transform {eventSwitcherOpen ? 'rotate-180' : ''}"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M19 9l-7 7-7-7" />
					</svg>
				</button>
				{#if eventSwitcherOpen}
					<div class="flex flex-col gap-1 mt-1">
						<button
							type="button"
							class="w-full text-left px-3 py-1.5 rounded-lg text-sm {multiEventSelection === 'combined'
								? 'bg-primary-700 text-white'
								: 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white'}"
							onclick={() => selectMeshedEvent("combined")}
						>
							{event.playoffMode ? getPlayoffViewLabel(event.meshedEventCode ?? event.code) : "Combined"}
						</button>
						{#each event.subEvents as subEvent (subEvent.code)}
							<button
								type="button"
								class="w-full text-left px-3 py-1.5 rounded-lg text-sm {multiEventSelection ===
								subEvent.code
									? 'bg-primary-700 text-white'
									: 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white'}"
								onclick={() => selectMeshedEvent(subEvent.code)}
							>
								{subEvent.label}
							</button>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
	<Sidebar alwaysOpen={true} position="static" class="w-full" classes={{ div: "overflow-y-auto" }}>
		<SidebarWrapper class="rounded-sm py-4 dark:bg-gray-800">
			{#if $user.token && $user.eventToken}
				<SidebarGroup class="space-y-1">
					<SidebarItem
						label="Monitor"
						onclick={() => {
							drawerOpen = false;
							navigate(isCombinedView ? "/dashboard" : "/");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:television" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Notepad"
						onclick={() => {
							drawerOpen = false;
							navigate("/notepad");
						}}
					>
						{#snippet icon()}
							<Icon icon="fluent:notepad-16-regular" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Match Logs"
						onclick={() => {
							drawerOpen = false;
							navigate("/logs");
						}}
					>
						{#snippet icon()}
							<Icon icon="uil:file-graph" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Flashcards"
						onclick={() => {
							drawerOpen = false;
							navigate("/flashcards");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:message-alert" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Checklist"
						onclick={() => {
							drawerOpen = false;
							navigate("/checklist");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:clipboard-outline" class="size-8" />
						{/snippet}
					</SidebarItem>
					{#if canScorekeep}
						<SidebarItem
							label="Scorekeeper"
							onclick={() => {
								drawerOpen = false;
								navigate("/scorekeeper");
							}}
						>
							{#snippet icon()}
								<Icon icon="mdi:clipboard-list-outline" class="size-8" />
							{/snippet}
						</SidebarItem>
						<SidebarItem
							label="Lineup Entry"
							onclick={() => {
								drawerOpen = false;
								navigate("/field-lineup");
							}}
						>
							{#snippet icon()}
								<Icon icon="mdi:clipboard-edit-outline" class="size-8" />
							{/snippet}
						</SidebarItem>
					{/if}
					<SidebarItem
						label="Event Reports"
						onclick={() => {
							drawerOpen = false;
							navigate("/event-reports");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:database-export-outline" class="size-8" />
						{/snippet}
					</SidebarItem>
					{#if POWER_MONITOR_UI && $eventStore.powerMonitoring}
						<SidebarItem
							label="Power"
							onclick={() => {
								drawerOpen = false;
								navigate("/power");
							}}
						>
							{#snippet icon()}
								<Icon icon="mdi:lightning-bolt" class="size-8" />
							{/snippet}
						</SidebarItem>
					{/if}
					<SidebarItem
						label="My Notifications"
						onclick={() => {
							drawerOpen = false;
							navigate("/notifications");
						}}
					>
						{#snippet icon()}
							<Icon icon="fluent:alert-on-16-filled" class="size-8" />
						{/snippet}
						{#if $notificationsStore.length > 0}
							<Indicator color="red" border size="xl" placement="top-left">
								<span
									class="text-white
								text-xs">{$notificationsStore.length}</span
								>
							</Indicator>
						{/if}
					</SidebarItem>
					<SidebarItem
						label="Event Settings"
						onclick={() => {
							drawerOpen = false;
							navigate("/manage/event-settings");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:cog-outline" class="size-8" />
						{/snippet}
					</SidebarItem>
				</SidebarGroup>
			{:else if $user.eventToken}
				<SidebarGroup class="space-y-1">
					<SidebarItem
						label="Monitor"
						onclick={() => {
							drawerOpen = false;
							navigate(isCombinedView ? "/dashboard" : "/");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:television" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Notepad"
						onclick={() => {
							drawerOpen = false;
							navigate("/notepad");
						}}
					>
						{#snippet icon()}
							<Icon icon="fluent:notepad-16-regular" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Match Logs"
						onclick={() => {
							drawerOpen = false;
							navigate("/logs");
						}}
					>
						{#snippet icon()}
							<Icon icon="uil:file-graph" class="size-8" />
						{/snippet}
					</SidebarItem>
					<SidebarItem
						label="Checklist"
						onclick={() => {
							drawerOpen = false;
							navigate("/checklist");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:clipboard-outline" class="size-8" />
						{/snippet}
					</SidebarItem>
				</SidebarGroup>
			{/if}
			<SidebarGroup class="border-t-2 mt-2 pt-2 border-neutral-400">
				<SidebarItem
					label="Change Event/Account"
					class="text-sm"
					onclick={() => {
						drawerOpen = false;
						navigate("/manage/login");
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:account-switch" class="size-8" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="References"
					onclick={() => {
						drawerOpen = false;
						navigate("/references");
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:file-document" class="size-8" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Troubleshooting"
					onclick={() => {
						drawerOpen = false;
						navigate("/troubleshoot");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="mdi:stethoscope" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Status Lights"
					onclick={() => {
						drawerOpen = false;
						navigate("/references/statuslights");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="heroicons:sun-16-solid" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Part Manuals"
					onclick={() => {
						drawerOpen = false;
						navigate("/references/componentmanuals");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="streamline:manual-book-solid" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Wiring Diagrams"
					onclick={() => {
						drawerOpen = false;
						navigate("/references/wiringdiagrams");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="fa6-solid:chart-diagram" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Software Docs"
					onclick={() => {
						drawerOpen = false;
						navigate("/references/softwaredocs");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="ion:library" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Field Manuals"
					onclick={() => {
						drawerOpen = false;
						navigate("/references/fieldmanuals");
					}}
					class="text-xs ml-8 pt-1 pb-1"
				>
					{#snippet icon()}
						<Icon icon="mdi:package" class="size-6" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Event Dashboard"
					class="text-sm"
					onclick={() => {
						drawerOpen = false;
						navigate("/dashboard");
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:television-guide" class="size-8" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="FTC Event Dashboard"
					class="text-sm"
					onclick={() => {
						drawerOpen = false;
						navigate("/ftc");
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:television-guide" class="size-8" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Settings"
					class="text-sm"
					onclick={(evt) => {
						evt.preventDefault();
						drawerOpen = false;
						openSettings();
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:cog" class="size-8" />
					{/snippet}
				</SidebarItem>
				<SidebarItem
					label="Help"
					class="text-sm"
					onclick={(evt) => {
						evt.preventDefault();
						drawerOpen = false;
						openWelcome();
					}}
				>
					{#snippet icon()}
						<Icon icon="mdi:information" class="size-8" />
					{/snippet}
				</SidebarItem>
				{#if $user.admin}
					<SidebarItem
						label="App Management"
						class="text-sm"
						onclick={() => {
							drawerOpen = false;
							navigate("/manage");
						}}
					>
						{#snippet icon()}
							<Icon icon="mdi:shield-crown-outline" class="size-8" />
						{/snippet}
					</SidebarItem>
				{/if}
			</SidebarGroup>
		</SidebarWrapper>
	</Sidebar>
</Drawer>

<!-- App.svelte -->
<main
	class="bg-gray-50 dark:bg-neutral-800 flex flex-col"
	style="height: 100dvh; max-height: 100dvh; overflow: hidden;"
>
	{#if !$fullscreen}
		<div
			class="shrink-0 bg-primary-700 dark:bg-primary-500 flex w-full justify-between px-2"
			style="padding-top: env(safe-area-inset-top, 0px)"
		>
			<button class="py-0 px-0 text-white" onclick={openMenu}>
				<Icon icon="mdi:menu" class="w-8 h-10" />
			</button>
			<div class="grow mr-12">
				{#if $user.eventToken}
					<h1 class="text-white text-lg place-content-center pt-1 font-bold">{event.label ?? event.code}</h1>
				{/if}
			</div>
		</div>
	{/if}

	<div class="flex-1 min-h-0 overflow-auto pb-safe">
		<SvRouter />
	</div>

	{#if (!keyboardOpen || !isMobile) && !$fullscreen}
		<div
			class="shrink-0 flex justify-around pt-2 bg-white dark:bg-neutral-900 text-gray-600 dark:text-white border-t border-gray-300 dark:border-neutral-700"
			style="padding-bottom: max(0.5rem, env(safe-area-inset-bottom));"
		>
			{#if $user.token && $user.eventToken}
				{#if $user?.role === "FTA" || $user?.role === "FTAA"}
					<button class="p-2" onclick={() => navigate(isCombinedView ? "/dashboard" : "/monitor")}>
						<Icon icon="mdi:television" class="size-8" />
					</button>
					<button class="p-2" onclick={() => navigate("/flashcards")}>
						<Icon icon="mdi:message-alert" class="size-8" />
					</button>
					<button class="p-2" onclick={() => navigate("/references/statuslights")}>
						<Icon icon="heroicons:sun-16-solid" class="size-8" />
					</button>
					<button class="p-2 relative" onclick={() => navigate("/notepad")}>
						<Icon icon="fluent:notepad-16-regular" class="size-8" />
					</button>
					<!-- Gonna trial having the notepad button here instead of notifications -->
					<!-- <button class="p-2 relative" onclick={() => navigate("/notifications")}>
                        <Icon icon="fluent:alert-on-16-filled" class="size-8" />
                        {#if $notificationsStore.length > 0}
                            <Indicator color="red" border size="xl" placement="top-left">
                                <span class="text-white text-xs">{$notificationsStore.length}</span>
                            </Indicator>
                        {/if}
                    </button> -->
				{:else if $user?.role === "CSA" || $user?.role === "RI"}
					<button class="p-2" onclick={() => navigate("/notepad")}>
						<Icon icon="fluent:notepad-16-regular" class="size-8" />
					</button>
					<button class="p-2" onclick={() => navigate("/references/statuslights")}>
						<Icon icon="heroicons:sun-16-solid" class="size-8" />
					</button>
					<button class="p-2" onclick={() => navigate("/references/softwaredocs")}>
						<Icon icon="ion:library" class="size-8" />
					</button>
					<button class="p-2 relative" onclick={() => navigate("/notifications")}>
						<Icon icon="fluent:alert-on-16-filled" class="size-8" />
						{#if $notificationsStore.length > 0}
							<Indicator color="red" border size="xl" placement="top-left">
								<span class="text-white text-xs">{$notificationsStore.length}</span>
							</Indicator>
						{/if}
					</button>
				{/if}
			{/if}
		</div>
	{/if}
</main>

<style>
	:global(html, body) {
		overflow: hidden;
		overscroll-behavior: none;
		height: 100%;
		margin: 0;
		padding: 0;
	}

	:global(#app) {
		height: 100%;
		height: 100dvh;
		display: flex;
		flex-direction: column;
	}

	:global(:root) {
		--sab: env(safe-area-inset-bottom);
	}

	:global([data-sv-router]),
	:global(sv-router > div) {
		height: 100%;
	}

	@supports (-webkit-touch-callout: none) {
		:global(input, textarea, select) {
			font-size: max(16px, 1em) !important;
		}
	}
</style>
