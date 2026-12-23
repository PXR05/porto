<script lang="ts">
	import { onMount } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	const MIN_GROSS = 12_100_000;
	const MAX_GROSS = 12_900_000;
	const CLIFF = 12_500_000;
	const BREAK_EVEN = 12_631_579;

	let gross = $state(CLIFF + 1);
	let autoPlay = $state(false);
	let dragging = $state(false);
	let svgEl = $state<SVGSVGElement | null>(null);

	onMount(() => {
		let raf = 0;
		let t = 0;
		let last = performance.now();
		function tick(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			if (autoPlay && !dragging) {
				t += dt * 0.72;
				const wave = (Math.sin(t) + 1) / 2;
				gross = Math.round((12_200_000 + wave * 600_000) / 1000) * 1000;
			}
			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const rate = $derived(gross <= CLIFF ? 0.04 : 0.05);
	const tax = $derived(Math.round(gross * rate));
	const takeHome = $derived(gross - tax);

	const baselineTakeHome = Math.round(CLIFF * 0.96);
	const deltaFromCliff = $derived(takeHome - baselineTakeHome);

	const W = 560;
	const H = 224;
	const PAD_L = 52;
	const PAD_R = 20;
	const PAD_T = 26;
	const PAD_B = 34;

	function xFor(g: number) {
		return PAD_L + ((g - MIN_GROSS) / (MAX_GROSS - MIN_GROSS)) * (W - PAD_L - PAD_R);
	}

	const MIN_TH = 11_550_000;
	const MAX_TH = 12_350_000;
	function yFor(th: number) {
		return PAD_T + (1 - (th - MIN_TH) / (MAX_TH - MIN_TH)) * (H - PAD_T - PAD_B);
	}

	const leftLine = `${xFor(MIN_GROSS)},${yFor(MIN_GROSS * 0.96)} ${xFor(CLIFF)},${yFor(CLIFF * 0.96)}`;
	const rightLine = `${xFor(CLIFF)},${yFor(CLIFF * 0.95)} ${xFor(MAX_GROSS)},${yFor(MAX_GROSS * 0.95)}`;

	const cx = $derived(xFor(gross));
	const cy = $derived(yFor(takeHome));
	const inDipZone = $derived(gross > CLIFF && takeHome < baselineTakeHome);

	function scrubFromPointer(clientX: number) {
		if (!svgEl) return;
		const rect = svgEl.getBoundingClientRect();
		const svgX = ((clientX - rect.left) / rect.width) * W;
		const ratio = Math.max(0, Math.min(1, (svgX - PAD_L) / (W - PAD_L - PAD_R)));
		const raw = MIN_GROSS + ratio * (MAX_GROSS - MIN_GROSS);
		gross = Math.round(raw / 5000) * 5000;
	}

	function fmt(n: number) {
		const sign = n < 0 ? '-' : '';
		return `${sign}Rp ${Math.abs(n).toLocaleString('id-ID')}`;
	}
</script>

<WidgetFrame
	caption="Drag across the chart or jump between 12.5M, +Rp 1, and break-even. Take-home stays below Rp 12.000.000 until gross hits Rp 12.631.579."
>
	<div class="border-border/55 grid grid-cols-3 gap-2 border-b pb-3 text-xs">
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">Gross</div>
			<div class="font-term_mono text-foreground text-sm font-semibold tabular-nums sm:text-base">
				{fmt(gross)}
			</div>
		</div>
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">TER ({(rate * 100).toFixed(0)}%)</div>
			<div class="font-term_mono text-sm font-semibold tabular-nums sm:text-base {gross > CLIFF ? 'text-rust' : 'text-teal'}">
				{fmt(tax)}
			</div>
		</div>
		<div>
			<div class="text-muted-foreground text-[11px] font-medium">After PPh 21</div>
			<div class="font-term_mono text-sm font-semibold tabular-nums sm:text-base {inDipZone ? 'text-rust' : 'text-foreground'}">
				{fmt(takeHome)}
			</div>
		</div>
	</div>

	<svg
		bind:this={svgEl}
		viewBox="0 0 {W} {H}"
		class="border-border/60 bg-background w-full cursor-ew-resize touch-none border select-none"
		role="slider"
		tabindex="0"
		aria-label="Monthly gross salary across the 12.5M TER cliff"
		aria-valuemin={MIN_GROSS}
		aria-valuemax={MAX_GROSS}
		aria-valuenow={gross}
		onpointerdown={(e) => {
			dragging = true;
			autoPlay = false;
			(e.currentTarget as Element).setPointerCapture(e.pointerId);
			scrubFromPointer(e.clientX);
		}}
		onpointermove={(e) => {
			if (dragging) scrubFromPointer(e.clientX);
		}}
		onpointerup={() => (dragging = false)}
		onpointercancel={() => (dragging = false)}
		onkeydown={(e) => {
			if (e.key === 'ArrowRight') {
				autoPlay = false;
				gross = Math.min(MAX_GROSS, gross + 10_000);
			} else if (e.key === 'ArrowLeft') {
				autoPlay = false;
				gross = Math.max(MIN_GROSS, gross - 10_000);
			}
		}}
	>
		<line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />
		<line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />

		{#each [11_600_000, 11_800_000, 12_000_000, 12_200_000] as tick}
			<line x1={PAD_L - 4} y1={yFor(tick)} x2={W - PAD_R} y2={yFor(tick)} stroke="var(--border)" stroke-opacity="0.28" stroke-dasharray="2 3" />
			<text x={PAD_L - 8} y={yFor(tick) + 4} text-anchor="end" fill="var(--muted-foreground)" font-size="11">
				{(tick / 1_000_000).toFixed(1)}M
			</text>
		{/each}

		<rect x={xFor(CLIFF)} y={PAD_T} width={xFor(BREAK_EVEN) - xFor(CLIFF)} height={H - PAD_T - PAD_B} fill="var(--rust)" fill-opacity="0.14" />
		<line x1={xFor(CLIFF)} y1={yFor(baselineTakeHome)} x2={xFor(BREAK_EVEN)} y2={yFor(baselineTakeHome)} stroke="var(--mustard)" stroke-width="1.6" stroke-dasharray="3 2" />
		<circle cx={xFor(BREAK_EVEN)} cy={yFor(baselineTakeHome)} r="3.5" fill="var(--mustard)" />
		<text x={xFor(CLIFF) + 5} y={PAD_T + 14} fill="var(--rust)" font-size="10.5">
			dead zone (+131.5k)
		</text>

		<line x1={xFor(CLIFF)} y1={yFor(CLIFF * 0.96)} x2={xFor(CLIFF)} y2={yFor(CLIFF * 0.95)} stroke="var(--rust)" stroke-width="1.6" stroke-dasharray="3 2" />

		<polyline fill="none" stroke="var(--teal)" stroke-width="2.5" points={leftLine} />
		<polyline fill="none" stroke="var(--rust)" stroke-width="2.5" points={rightLine} />

		<circle cx={xFor(CLIFF)} cy={yFor(CLIFF * 0.96)} r="3.8" fill="var(--teal)" />
		<circle cx={xFor(CLIFF)} cy={yFor(CLIFF * 0.95)} r="3.8" fill="var(--background)" stroke="var(--rust)" stroke-width="2" />

		<line x1={cx} y1={cy} x2={cx} y2={H - PAD_B} stroke="var(--foreground)" stroke-opacity="0.4" stroke-width="1.2" stroke-dasharray="2 2" />
		<circle {cx} {cy} r="5.5" fill={inDipZone ? 'var(--rust)' : 'var(--teal)'} stroke="var(--background)" stroke-width="2" />

		{#if inDipZone}
			<line x1={cx + 6} y1={cy + 4} x2={cx + 22} y2={cy + 16} stroke="var(--rust)" stroke-width="1.5" />
			<text x={cx + 26} y={cy + 20} fill="var(--rust)" font-size="11.5">
				{fmt(deltaFromCliff)}
			</text>
		{/if}

		<text x={PAD_L} y={H - 12} fill="var(--muted-foreground)" font-size="11">12.1M</text>
		<text x={xFor(CLIFF)} y={H - 12} text-anchor="middle" fill="var(--rust)" font-size="11">12.5M</text>
		<text x={W - PAD_R} y={H - 12} text-anchor="end" fill="var(--muted-foreground)" font-size="11">12.9M</text>
	</svg>

	<div class="space-y-2.5">
		<input type="range" min={MIN_GROSS} max={MAX_GROSS} step={10000} bind:value={gross} oninput={() => (autoPlay = false)} class="w-full" />
		<div class="flex flex-wrap items-center justify-between gap-2 text-xs">
			<div class="flex flex-wrap gap-1.5">
				<button type="button" onclick={() => (autoPlay = !autoPlay)} class="border px-2.5 py-1 {autoPlay ? 'border-foreground bg-foreground text-background' : 'border-border/70 bg-background text-foreground'}">
					{autoPlay ? 'Pause' : 'Sweep'}
				</button>
				<button type="button" onclick={() => { autoPlay = false; gross = CLIFF; }} class="border px-2.5 py-1 {gross === CLIFF ? 'border-teal bg-teal text-primary-foreground' : 'border-border/70 bg-background text-foreground'}">
					12.5M
				</button>
				<button type="button" onclick={() => { autoPlay = false; gross = CLIFF + 1; }} class="border px-2.5 py-1 {gross === CLIFF + 1 ? 'border-rust bg-rust text-primary-foreground' : 'border-rust/70 bg-background text-rust'}">
					+Rp 1
				</button>
				<button type="button" onclick={() => { autoPlay = false; gross = BREAK_EVEN; }} class="border px-2.5 py-1 {gross === BREAK_EVEN ? 'border-mustard bg-mustard text-foreground' : 'border-border/70 bg-background text-foreground'}">
					Break-even
				</button>
			</div>
			<span class="font-term_mono text-xs font-semibold {inDipZone ? 'text-rust' : 'text-muted-foreground'}">
				{#if inDipZone}
					{fmt(deltaFromCliff)} VS 12.5M
				{:else if gross === BREAK_EVEN}
					BACK TO 12.0M
				{:else if gross > CLIFF}
					PAST DEAD ZONE
				{:else}
					4% BRACKET
				{/if}
			</span>
		</div>
	</div>
</WidgetFrame>
