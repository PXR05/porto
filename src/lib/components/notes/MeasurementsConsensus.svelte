<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	const GRID_SIZE = 120;
	const F_MIN = 20;
	const F_MAX = 20000;
	const LOG_RATIO = F_MAX / F_MIN;

	const FREQS = Array.from({ length: GRID_SIZE }, (_, i) =>
		Math.round(F_MIN * Math.pow(LOG_RATIO, i / (GRID_SIZE - 1)) * 100) / 100
	);

	const NORM_INDICES = FREQS.flatMap((f, i) => (f >= 500 && f <= 1000 ? [i] : []));
	const SPREAD_INDICES = FREQS.flatMap((f, i) => (f <= 8000 ? [i] : []));

	function baseCurve(f: number): number {
		const sub = 6.2 / (1 + Math.pow(f / 105, 1.8));
		const mud = -1.1 * Math.exp(-Math.pow(Math.log2(f / 290) / 0.55, 2));
		const pinna = 7.4 * Math.exp(-Math.pow(Math.log2(f / 2900) / 0.78, 2));
		const presence = -2.0 * Math.exp(-Math.pow(Math.log2(f / 6000) / 0.38, 2));
		const air = 3.1 * Math.exp(-Math.pow(Math.log2(f / 11500) / 0.42, 2));
		const rolloff = f > 12500 ? -14 * Math.pow(Math.log2(f / 12500), 1.45) : 0;
		return sub + mud + pinna + presence + air + rolloff;
	}

	const SOURCES = [
		{ id: 'crinacle', offset: 84.0, color: 'var(--teal)', bassTilt: 0.4, couplerFreq: 8050, couplerDb: 3.4, trebShift: -0.6 },
		{ id: 'audioamigo', offset: 79.0, color: 'var(--mustard)', bassTilt: -0.5, couplerFreq: 7600, couplerDb: 2.8, trebShift: 0.9 },
		{ id: 'superreview', offset: 89.0, color: '#7c8aa6', bassTilt: 0.9, couplerFreq: 8450, couplerDb: 4.1, trebShift: -0.2 },
		{ id: 'atechreviews', offset: 75.0, color: '#9b7b9e', bassTilt: -1.1, couplerFreq: 7200, couplerDb: 4.8, trebShift: 1.5 }
	];

	let normalized = $state(false);
	let variance = $state(1.0);

	const W = 580;
	const H = 220;
	const PAD_L = 44;
	const PAD_R = 14;
	const PAD_T = 16;
	const PAD_B = 30;
	const PLOT_W = W - PAD_L - PAD_R;
	const PLOT_H = H - PAD_T - PAD_B;

	function xOf(f: number): number {
		return PAD_L + (Math.log10(f / F_MIN) / Math.log10(F_MAX / F_MIN)) * PLOT_W;
	}

	const yMin = $derived(normalized ? -16 : 64);
	const yMax = $derived(normalized ? 16 : 104);
	const yTicks = $derived(normalized ? [-12, -6, 0, 6, 12] : [70, 80, 90, 100]);
	const fTicks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

	function yOf(db: number): number {
		const clamped = Math.max(yMin, Math.min(yMax, db));
		return PAD_T + ((yMax - clamped) / (yMax - yMin)) * PLOT_H;
	}

	function pathOf(vals: number[]): string {
		return vals
			.map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(FREQS[i]).toFixed(1)},${yOf(v).toFixed(1)}`)
			.join(' ');
	}

	const computed = $derived.by(() => {
		const curves = SOURCES.map((s) => {
			const raw = FREQS.map((f) => {
				const base = baseCurve(f);
				const tilt = s.bassTilt * variance * (1 / (1 + Math.pow(f / 220, 1.6)));
				const coupler = s.couplerDb * variance * Math.exp(-Math.pow(Math.log2(f / s.couplerFreq) / 0.14, 2));
				const treb = s.trebShift * variance * (1 / (1 + Math.pow(4000 / f, 2.2)));
				return s.offset + base + tilt + coupler + treb;
			});
			let sum = 0;
			for (const ni of NORM_INDICES) sum += raw[ni];
			const offset = sum / NORM_INDICES.length;
			const norm = raw.map((v) => v - offset);
			return { ...s, norm, display: normalized ? norm : raw };
		});

		const consensus: number[] = [];
		const minCurve: number[] = [];
		const maxCurve: number[] = [];
		for (let i = 0; i < GRID_SIZE; i++) {
			let sum = 0;
			let mn = Infinity;
			let mx = -Infinity;
			for (const c of curves) {
				const v = c.display[i];
				sum += v;
				if (v < mn) mn = v;
				if (v > mx) mx = v;
			}
			consensus.push(sum / curves.length);
			minCurve.push(mn);
			maxCurve.push(mx);
		}

		let spreadSum = 0;
		for (const si of SPREAD_INDICES) {
			let mn = Infinity;
			let mx = -Infinity;
			for (const c of curves) {
				const v = c.norm[si];
				if (v < mn) mn = v;
				if (v > mx) mx = v;
			}
			spreadSum += mx - mn;
		}
		const spreadDb = spreadSum / SPREAD_INDICES.length;

		const top = maxCurve.map((v, i) => `${xOf(FREQS[i]).toFixed(1)},${yOf(v).toFixed(1)}`);
		const bot = [...minCurve]
			.reverse()
			.map((v, i) => `${xOf(FREQS[GRID_SIZE - 1 - i]).toFixed(1)},${yOf(v).toFixed(1)}`);
		const envelopePath = `M${top.join(' L')} L${bot.join(' L')} Z`;

		return { curves, consensus, spreadDb, envelopePath };
	});
</script>

<WidgetFrame
	caption="Four recordings of the same IEM start at arbitrary SPL levels (+75 to +89 dB). Subtracting each curve's 500 to 1000 Hz mean aligns them onto the 120-point log grid so consensus averaging and spread calculations stay comparable."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={() => (normalized = false)}
				class="border px-2.5 py-1 {!normalized
					? 'border-rust bg-rust text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				Raw SPL
			</button>
			<button
				type="button"
				onclick={() => (normalized = true)}
				class="border px-2.5 py-1 {normalized
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				Normalized (500–1000 Hz)
			</button>
		</div>

		<span class="font-term_mono text-xs sm:text-sm {normalized ? 'text-teal' : 'text-rust'}">
			Spread (≤8 kHz): {computed.spreadDb.toFixed(2)} dB
		</span>
	</div>

	<svg
		viewBox="0 0 {W} {H}"
		class="border-border/60 bg-background w-full border"
		role="img"
		aria-label="Frequency response chart comparing raw SPL and 500 to 1000 Hz normalized curves across four sources"
	>
		<rect
			x={xOf(500)}
			y={PAD_T}
			width={xOf(1000) - xOf(500)}
			height={PLOT_H}
			fill="var(--teal)"
			fill-opacity={normalized ? 0.14 : 0.06}
		/>
		<text x={(xOf(500) + xOf(1000)) / 2} y={PAD_T + 12} text-anchor="middle" font-size="9.5" fill="var(--teal)">
			norm band
		</text>

		<line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />
		<line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />

		{#each yTicks as t}
			<line
				x1={PAD_L - 4}
				y1={yOf(t)}
				x2={W - PAD_R}
				y2={yOf(t)}
				stroke="var(--border)"
				stroke-width="1"
				stroke-opacity={t === 0 ? 0.5 : 0.22}
				stroke-dasharray={t === 0 ? undefined : '2 3'}
			/>
			<text x={PAD_L - 7} y={yOf(t) + 3.5} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
				{t > 0 && normalized ? `+${t}` : t}
			</text>
		{/each}

		{#each fTicks as f}
			<line x1={xOf(f)} y1={H - PAD_B} x2={xOf(f)} y2={H - PAD_B + 4} stroke="var(--border)" stroke-width="1.1" />
			<text x={xOf(f)} y={H - 10} text-anchor="middle" font-size="10" fill="var(--muted-foreground)">
				{f >= 1000 ? `${f / 1000}k` : f}
			</text>
		{/each}

		{#if normalized}
			<path d={computed.envelopePath} fill="var(--teal)" fill-opacity="0.14" stroke="none" />
		{/if}

		{#each computed.curves as src (src.id)}
			<path
				d={pathOf(src.display)}
				fill="none"
				stroke={src.color}
				stroke-width="1.4"
				stroke-opacity={normalized ? 0.6 : 0.9}
			/>
		{/each}

		{#if normalized}
			<path d={pathOf(computed.consensus)} fill="none" stroke="var(--rust)" stroke-width="2.3" />
		{/if}
	</svg>

	<label class="flex items-center justify-between gap-3 text-xs text-muted-foreground">
		<span>Rig and insertion variance</span>
		<span class="flex items-center gap-2">
			<input type="range" min="0" max="2" step="0.1" bind:value={variance} class="w-36" aria-label="Rig and insertion variance" />
			<span class="font-term_mono w-9 text-right text-foreground">{variance.toFixed(1)}×</span>
		</span>
	</label>
</WidgetFrame>
