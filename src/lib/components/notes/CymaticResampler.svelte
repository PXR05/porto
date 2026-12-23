<script lang="ts">
	import { onMount } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	let mode = $state<'android' | 'cymatic'>('android');
	let playing = $state(false);
	let freq = $state(2.2);
	let phase = $state(0.35);

	onMount(() => {
		let raf = 0;
		let last = performance.now();
		function tick(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			if (playing) phase += dt * 1.3;
			raf = requestAnimationFrame(tick);
		}
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const W = 560;
	const H = 190;
	const PAD_L = 36;
	const PAD_R = 14;
	const PAD_T = 16;
	const PAD_B = 30;
	const PLOT_W = W - PAD_L - PAD_R;
	const MID = PAD_T + (H - PAD_T - PAD_B) / 2;

	function signal(u: number, p: number) {
		const t = u * Math.PI * 2 * freq + p;
		return MID - (Math.sin(t) * 42 + Math.sin(t * 2.3) * 15);
	}

	const analogCurve = $derived.by(() => {
		const pts: string[] = [];
		for (let i = 0; i <= 140; i++) {
			const u = i / 140;
			pts.push(`${(PAD_L + u * PLOT_W).toFixed(1)},${signal(u, phase).toFixed(1)}`);
		}
		return pts.join(' ');
	});

	const samples44 = $derived.by(() =>
		Array.from({ length: 15 }, (_, i) => {
			const u = i / 14;
			return { i, x: PAD_L + u * PLOT_W, y: signal(u, phase) };
		})
	);

	const samples48 = $derived.by(() => {
		const step48 = 1 / (14 * (48 / 44.1));
		const count = Math.floor(1 / step48) + 1;
		return Array.from({ length: count }, (_, i) => {
			const u = i * step48;
			const idx = u * 14;
			const lo = Math.min(14, Math.floor(idx));
			const hi = Math.min(14, Math.ceil(idx));
			const frac = idx - lo;
			const yTrue = signal(u, phase);
			const yInterp = samples44[lo].y * (1 - frac) + samples44[hi].y * frac;
			return { x: PAD_L + u * PLOT_W, y: yInterp, yTrue, drift: Math.abs(yInterp - yTrue) };
		});
	});

	const maxDrift = $derived(mode === 'cymatic' ? 0 : Math.max(0, ...samples48.map((s) => s.drift)));
</script>

<WidgetFrame
	caption="44.1 kHz and 48 kHz only align once every 160 output ticks (~3.33 ms). Raise the frequency to widen the linear interpolation error between original samples."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={() => (mode = 'android')}
				class="border px-2.5 py-1 {mode === 'android'
					? 'border-rust bg-rust text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				AudioFlinger 48 kHz
			</button>
			<button
				type="button"
				onclick={() => (mode = 'cymatic')}
				class="border px-2.5 py-1 {mode === 'cymatic'
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				USB Direct 44.1 kHz
			</button>
		</div>

		<span class="font-term_mono text-sm font-semibold sm:text-base {mode === 'android' ? 'text-rust' : 'text-teal'}">
			DAC: {mode === 'android' ? '48.0 kHz' : '44.1 kHz'}
		</span>
	</div>

	<svg
		viewBox="0 0 {W} {H}"
		class="border-border/60 bg-background w-full border"
		role="img"
		aria-label="Oscilloscope comparing original 44.1 kHz samples with resampled 48 kHz points"
	>
		<line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />
		<line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />
		{#each [-1, 0, 1] as amp}
			{@const y = MID - amp * 50}
			<line x1={PAD_L - 4} y1={y} x2={W - PAD_R} y2={y} stroke="var(--border)" stroke-width="1" stroke-opacity={amp === 0 ? 0.45 : 0.25} stroke-dasharray={amp === 0 ? undefined : '2 3'} />
			<text x={PAD_L - 8} y={y + 4} text-anchor="end" font-size="11" fill="var(--muted-foreground)">
				{amp === 0 ? '0' : amp > 0 ? '+1' : '-1'}
			</text>
		{/each}

		{#each samples44 as s}
			{#if s.i % 2 === 0}
				<line x1={s.x} y1={H - PAD_B} x2={s.x} y2={H - PAD_B + 5} stroke="var(--border)" stroke-width="1.2" />
				<text x={s.x} y={H - 10} text-anchor="middle" font-size="11" fill="var(--muted-foreground)">
					{s.i}
				</text>
			{/if}
		{/each}

		<polyline fill="none" stroke="var(--foreground)" stroke-opacity="0.28" stroke-width="1.8" points={analogCurve} />

		{#each samples44 as s}
			<line x1={s.x} y1={MID} x2={s.x} y2={s.y} stroke="var(--teal)" stroke-width={mode === 'cymatic' ? 2 : 1.2} stroke-opacity={mode === 'cymatic' ? 0.9 : 0.3} />
			<circle cx={s.x} cy={s.y} r={mode === 'cymatic' ? 4 : 2.8} fill="var(--teal)" fill-opacity={mode === 'cymatic' ? 1 : 0.4} />
		{/each}

		{#if mode === 'android'}
			{#each samples48 as s}
				{#if s.drift > 0.8}
					<line x1={s.x} y1={s.y} x2={s.x} y2={s.yTrue} stroke="var(--mustard)" stroke-width="2.8" />
				{/if}
				<line x1={s.x} y1={MID} x2={s.x} y2={s.y} stroke="var(--rust)" stroke-width="1.4" stroke-dasharray="3 2" stroke-opacity="0.8" />
				<circle cx={s.x} cy={s.y} r="3.6" fill="var(--background)" stroke="var(--rust)" stroke-width="2" />
			{/each}
		{/if}
	</svg>

	<div class="border-border/50 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs">
		<div class="flex items-center gap-2.5">
			<button
				type="button"
				onclick={() => (playing = !playing)}
				class="border px-2.5 py-1 {playing ? 'border-foreground bg-foreground text-background' : 'border-border/70 bg-background text-foreground'}"
			>
				{playing ? 'Pause' : 'Play'}
			</button>
			<label class="flex items-center gap-2">
				<span class="text-muted-foreground font-semibold">Freq</span>
				<input type="range" min="1" max="4.5" step="0.1" bind:value={freq} class="w-28 sm:w-36" />
			</label>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<span class="text-muted-foreground font-medium">147:160</span>
			<span class="font-term_mono text-sm font-semibold tabular-nums {maxDrift > 0 ? 'text-rust' : 'text-teal'}">
				{mode === 'cymatic' ? 'DRIFT 0.0 PX' : `DRIFT ${maxDrift.toFixed(1)} PX`}
			</span>
		</div>
	</div>
</WidgetFrame>
