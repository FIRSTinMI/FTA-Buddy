<script lang="ts">
	import { Accordion, AccordionItem } from "flowbite-svelte";
	import QrCode from "svelte-qrcode";

	let openState = $state({
		radio: false,
		systemcore: false,
		roborio: false,
		sparkmax: false,
		sparkflex: false,
		talonfx: false,
		talonsrx: false,
		victorspx: false,
		canivore: false,
		pigeon: false,
		pdh: false,
		cancoder: false,
		om5p: false,
	});

	let loadedState = $state({
		...openState,
	});

	$effect(() => {
		if (openState.radio) loadedState.radio = true;
		if (openState.systemcore) loadedState.systemcore = true;
		if (openState.roborio) loadedState.roborio = true;
		if (openState.sparkmax) loadedState.sparkmax = true;
		if (openState.sparkflex) loadedState.sparkflex = true;
		if (openState.talonfx) loadedState.talonfx = true;
		if (openState.talonsrx) loadedState.talonsrx = true;
		if (openState.victorspx) loadedState.victorspx = true;
		if (openState.canivore) loadedState.canivore = true;
		if (openState.pigeon) loadedState.pigeon = true;
		if (openState.pdh) loadedState.pdh = true;
		if (openState.cancoder) loadedState.cancoder = true;
		if (openState.om5p) loadedState.om5p = true;
	});

	addEventListener("load", async () => {
		// Once the page is loaded, wait 100ms, then generate the QR codes
		await new Promise((r) => setTimeout(r, 100));
		loadedState.radio = true;
		loadedState.systemcore = true;
		loadedState.roborio = true;
		loadedState.sparkmax = true;
		loadedState.sparkflex = true;
		loadedState.talonfx = true;
		loadedState.talonsrx = true;
		loadedState.victorspx = true;
		loadedState.canivore = true;
		loadedState.pigeon = true;
		loadedState.pdh = true;
		loadedState.cancoder = true;
		loadedState.om5p = true;
	});
</script>

<div class="h-full overflow-y-auto">
	<div class="container mx-auto p-2 pr-3 w-full">
		<h1 class="text-3xl" style="font-weight: bold">Component Manuals</h1>
		<p>To visit the links, please click or scan the QR Codes</p>

		<Accordion flush class="text-left">
			<AccordionItem class="text-black dark:text-white" bind:open={openState.radio}>
				{#snippet header()}
					<span class="font-bold">FRC Robot Radio</span>
				{/snippet}
				{#if openState.radio === true || loadedState.radio === true}
					<a href="https://frc-radio.vivid-hosting.net/" target="_blank"
						><QrCode value="https://frc-radio.vivid-hosting.net/" padding={12} /></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.systemcore}>
				{#snippet header()}
					<span class="font-bold">SystemCore</span>
				{/snippet}
				{#if openState.systemcore === true || loadedState.systemcore === true}
					<a
						href="https://docs.wpilib.org/en/latest/docs/software/systemcore-info/systemcore-introduction.html"
						target="_blank"
						><QrCode
							value="https://docs.wpilib.org/en/latest/docs/software/systemcore-info/systemcore-introduction.html"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.roborio}>
				{#snippet header()}
					<span class="font-bold">roboRIO 2</span>
				{/snippet}
				{#if openState.roborio === true || loadedState.roborio === true}
					<a
						href="https://www.ni.com/docs/en-US/bundle/roborio-20-umanual/page/user-manual-welcome.html"
						target="_blank"
						><QrCode
							value="https://www.ni.com/docs/en-US/bundle/roborio-20-umanual/page/user-manual-welcome.html"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.sparkmax}>
				{#snippet header()}
					<span class="font-bold">REV Spark Max</span>
				{/snippet}
				{#if openState.sparkmax === true || loadedState.sparkmax === true}
					<a href="https://docs.revrobotics.com/brushless/spark-max/overview/" target="_blank"
						><QrCode value="https://docs.revrobotics.com/brushless/spark-max/overview" padding={12} /></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.sparkflex}>
				{#snippet header()}
					<span class="font-bold">REV Spark Flex</span>
				{/snippet}
				{#if openState.sparkflex === true || loadedState.sparkflex === true}
					<a href="https://docs.revrobotics.com/brushless/spark-flex/overview" target="_blank"
						><QrCode value="https://docs.revrobotics.com/brushless/spark-flex/overview" padding={12} /></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.talonfx}>
				{#snippet header()}
					<span class="font-bold">CTRE Talon FX</span>
				{/snippet}
				{#if openState.talonfx === true || loadedState.talonfx === true}
					<a
						href="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/talonfx/"
						target="_blank"
						><QrCode
							value="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/talonfx/"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.talonsrx}>
				{#snippet header()}
					<span class="font-bold">CTRE Talon SRX</span>
				{/snippet}
				{#if openState.talonsrx === true || loadedState.talonsrx === true}
					<a href="https://ctre.download/files/user-manual/Talon%20SRX%20User's%20Guide.pdf" target="_blank"
						><QrCode
							value="https://ctre.download/files/user-manual/Talon%20SRX%20User's%20Guide.pdf"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.victorspx}>
				{#snippet header()}
					<span class="font-bold">CTRE Victor SPX</span>
				{/snippet}
				{#if openState.victorspx === true || loadedState.victorspx === true}
					<a href="https://ctre.download/files/user-manual/Victor%20SPX%20User's%20Guide.pdf" target="_blank"
						><QrCode
							value="https://ctre.download/files/user-manual/Victor%20SPX%20User's%20Guide.pdf"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.canivore}>
				{#snippet header()}
					<span class="font-bold">CTRE CANivore</span>
				{/snippet}
				{#if openState.canivore === true || loadedState.canivore === true}
					<a href="https://ctre.download/files/user-manual/CANivore%20User's%20Guide.pdf" target="_blank"
						><QrCode
							value="https://ctre.download/files/user-manual/CANivore%20User's%20Guide.pdf"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.pigeon}>
				{#snippet header()}
					<span class="font-bold">CTRE Pigeon 2.0</span>
				{/snippet}
				{#if openState.pigeon === true || loadedState.pigeon === true}
					<a
						href="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/pigeon2/"
						target="_blank"
						><QrCode
							value="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/pigeon2/"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.pdh}>
				{#snippet header()}
					<span class="font-bold">REV Power Distribution Hub</span>
				{/snippet}
				{#if openState.pdh === true || loadedState.pdh === true}
					<a href="https://docs.revrobotics.com/ion-control-system/pdh/overview" target="_blank"
						><QrCode value="https://docs.revrobotics.com/ion-control-system/pdh/overview" padding={12} /></a
					>
				{/if}
			</AccordionItem>

			<AccordionItem class="text-black dark:text-white" bind:open={openState.cancoder}>
				{#snippet header()}
					<span class="font-bold">CTRE CANcoder</span>
				{/snippet}
				{#if openState.cancoder === true || loadedState.cancoder === true}
					<a
						href="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/cancoder/index.html"
						target="_blank"
						><QrCode
							value="https://v6.docs.ctr-electronics.com/en/stable/docs/hardware-reference/cancoder/index.html"
							padding={5}
						/></a
					>
				{/if}
			</AccordionItem>
			<!-- Archive -->
			<h2 class="mt-4 text-xl font-bold">Archive</h2>
			<p class="text-sm text-gray-500 dark:text-gray-400">
				Hardware and tools that are no longer current. Kept because you still meet them on older robots and at
				offseason events.
			</p>
			<AccordionItem class="text-black dark:text-white" bind:open={openState.om5p}>
				{#snippet header()}
					<span class="font-bold">OpenMesh OM5P (pre-2025 radio)</span>
				{/snippet}
				{#if openState.om5p === true || loadedState.om5p === true}
					<a href="https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-3/openmesh.html" target="_blank"
						><QrCode
							value="https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-3/openmesh.html"
							padding={12}
						/></a
					>
				{/if}
			</AccordionItem>
		</Accordion>
	</div>
</div>
