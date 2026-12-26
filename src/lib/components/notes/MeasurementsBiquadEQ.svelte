<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	type FilterType = 'PK' | 'LSC' | 'HSC';
	type EQFilter = { type: FilterType; freq: number; gain: number; q: number };

	const SAMPLE_RATE = 48000;
	const MAX_FILTERS = 5;
	const FREQS = Array.from({ length: 120 }, (_, i) =>
		Math.round(20 * Math.pow(1000, i / 119) * 100) / 100
	);
	const CANDIDATE_FREQS = [
		25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800,
		1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 7500, 9000
	];
	const Q_CANDIDATES = [0.7, 1.0, 1.4, 2.0, 2.8, 4.0];

	function biquadMagnitudeDB(f: number, filter: EQFilter): number {
		const nyquist = SAMPLE_RATE / 2;
		const fc = Math.min(Math.max(10, filter.freq), nyquist * 0.99);
		const q = Math.min(Math.max(0.1, filter.q), 20);
		if (Math.abs(filter.gain) < 1e-9) return 0;

		const w = (2 * Math.PI * Math.min(f, nyquist * 0.999)) / SAMPLE_RATE;
		const w0 = (2 * Math.PI * fc) / SAMPLE_RATE;
		const cosw0 = Math.cos(w0), sinw0 = Math.sin(w0);
		const A = Math.pow(10, filter.gain / 40);
		const alpha = sinw0 / (2 * q);

		let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
		if (filter.type === 'PK') {
			b0 = 1 + alpha * A; b1 = -2 * cosw0; b2 = 1 - alpha * A;
			a0 = 1 + alpha / A; a1 = -2 * cosw0; a2 = 1 - alpha / A;
		} else if (filter.type === 'LSC') {
			const s = 2 * Math.sqrt(A) * alpha;
			b0 = A * (A + 1 - (A - 1) * cosw0 + s);
			b1 = 2 * A * (A - 1 - (A + 1) * cosw0);
			b2 = A * (A + 1 - (A - 1) * cosw0 - s);
			a0 = A + 1 + (A - 1) * cosw0 + s;
			a1 = -2 * (A - 1 + (A + 1) * cosw0);
			a2 = A + 1 + (A - 1) * cosw0 - s;
		} else {
			const s = 2 * Math.sqrt(A) * alpha;
			b0 = A * (A + 1 + (A - 1) * cosw0 + s);
			b1 = -2 * A * (A - 1 + (A + 1) * cosw0);
			b2 = A * (A + 1 + (A - 1) * cosw0 - s);
			a0 = A + 1 - (A - 1) * cosw0 + s;
			a1 = 2 * (A - 1 - (A + 1) * cosw0);
			a2 = A + 1 - (A - 1) * cosw0 - s;
		}

		const cosw = Math.cos(w), sinw = Math.sin(w);
		const cos2w = Math.cos(2 * w), sin2w = Math.sin(2 * w);
		const numRe = b0 + b1 * cosw + b2 * cos2w;
		const numIm = -b1 * sinw - b2 * sin2w;
		const denRe = a0 + a1 * cosw + a2 * cos2w;
		const denIm = -a1 * sinw - a2 * sin2w;
		const num = numRe * numRe + numIm * numIm;
		const den = denRe * denRe + denIm * denIm;
		return den <= 1e-24 || num <= 0 ? 0 : 10 * Math.log10(num / den);
	}

	function rmsError(values: number[], target: number[]): number {
		let wSum = 0, sq = 0;
		for (let i = 0; i < FREQS.length; i++) {
			const f = FREQS[i];
			if (f < 20 || f > 12000) continue;
			const w = f <= 8000 ? 1 : 0.25;
			const d = values[i] - target[i];
			wSum += w;
			sq += w * d * d;
		}
		return wSum > 0 ? Math.sqrt(sq / wSum) : 0;
	}

	function makeIEMCurve(name: string): number[] {
		return FREQS.map((f) => {
			if (name === 'Dark & Warm') {
				return (
					5.5 / (1 + Math.pow(f / 140, 1.4)) +
					2.0 * Math.exp(-Math.pow(Math.log2(f / 260) / 0.8, 2)) -
					4.2 * Math.exp(-Math.pow(Math.log2(f / 3200) / 0.9, 2)) -
					3.0 / (1 + Math.pow(5000 / f, 1.8))
				);
			}
			if (name === 'Treble-Peaky Planar') {
				return (
					1.2 / (1 + Math.pow(f / 80, 1.6)) -
					2.4 * Math.exp(-Math.pow(Math.log2(f / 180) / 0.7, 2)) +
					3.8 * Math.exp(-Math.pow(Math.log2(f / 4600) / 0.45, 2)) +
					4.2 * Math.exp(-Math.pow(Math.log2(f / 7800) / 0.35, 2))
				);
			}
			return (
				5.2 / (1 + Math.pow(f / 110, 1.7)) -
				2.8 * Math.exp(-Math.pow(Math.log2(f / 750) / 0.85, 2)) +
				4.8 * Math.exp(-Math.pow(Math.log2(f / 3100) / 0.5, 2)) +
				2.2 * Math.exp(-Math.pow(Math.log2(f / 6500) / 0.4, 2))
			);
		});
	}

	const TARGET = FREQS.map(
		(f) => 1.2 / (1 + Math.pow(f / 85, 1.8)) - 0.8 * Math.exp(-Math.pow(Math.log2(f / 5500) / 0.6, 2))
	);

	let iemName = $state('V-Shaped Budget');
	let filters = $state<EQFilter[]>([]);

	const iemCurve = $derived(makeIEMCurve(iemName));
	const combinedEQ = $derived(
		FREQS.map((f) => filters.reduce((sum, flt) => sum + biquadMagnitudeDB(f, flt), 0))
	);
	const afterCurve = $derived(iemCurve.map((v, i) => v + combinedEQ[i]));
	const rmsBefore = $derived(rmsError(iemCurve, TARGET));
	const rmsAfter = $derived(rmsError(afterCurve, TARGET));
	const improvementPct = $derived(rmsBefore > 1e-6 ? Math.max(0, ((rmsBefore - rmsAfter) / rmsBefore) * 100) : 0);

	const preamp = $derived.by(() => {
		if (!filters.length) return 0;
		let peak = 0;
		for (const f of FREQS) {
			const v = filters.reduce((sum, flt) => sum + biquadMagnitudeDB(f, flt), 0);
			if (v > peak) peak = v;
		}
		return peak <= 0.01 ? 0 : -Math.ceil(peak * 10) / 10;
	});

	function stepOneFilter() {
		if (filters.length >= MAX_FILTERS) return;
		const current = iemCurve.map((v, i) => v + filters.reduce((s, flt) => s + biquadMagnitudeDB(FREQS[i], flt), 0));
		let bestErr = rmsError(current, TARGET);
		let choice: EQFilter | undefined;

		const tryCandidate = (type: FilterType, freq: number, q: number) => {
			let dot = 0, norm = 0;
			for (let i = 0; i < FREQS.length; i++) {
				const f = FREQS[i];
				if (f < 20 || f > 12000) continue;
				const w = f <= 8000 ? 1 : 0.25;
				const unit = biquadMagnitudeDB(f, { type, freq, q, gain: 1 });
				dot += w * unit * (TARGET[i] - current[i]);
				norm += w * unit * unit;
			}
			if (norm <= 1e-6) return;
			const gain = Math.round(Math.min(6, Math.max(-9, dot / norm)) * 10) / 10;
			if (Math.abs(gain) < 0.3) return;
			const cand: EQFilter = { type, freq, q, gain };
			const trial = current.map((v, i) => v + biquadMagnitudeDB(FREQS[i], cand));
			const err = rmsError(trial, TARGET);
			if (err < bestErr - 0.005) {
				bestErr = err;
				choice = cand;
			}
		};

		if (filters.length < 2) {
			for (const f of [80, 105, 140]) tryCandidate('LSC', f, 0.7);
			for (const f of [4000, 6000, 8000]) tryCandidate('HSC', f, 0.7);
		}
		for (const freq of CANDIDATE_FREQS) {
			if (filters.some((x) => x.type === 'PK' && Math.abs(Math.log2(x.freq / freq)) < 0.15)) continue;
			for (const q of Q_CANDIDATES) tryCandidate('PK', freq, q);
		}
		if (choice) filters = [...filters, choice];
	}

	const W = 580;
	const H = 210;
	const PAD_L = 40;
	const PAD_R = 14;
	const PAD_T = 16;
	const PAD_B = 28;
	const PLOT_W = W - PAD_L - PAD_R;
	const PLOT_H = H - PAD_T - PAD_B;

	function xOf(f: number): number {
		return PAD_L + (Math.log10(f / 20) / 3) * PLOT_W;
	}
	function yOf(db: number): number {
		return PAD_T + ((10 - Math.max(-10, Math.min(10, db))) / 20) * PLOT_H;
	}
	function pathOf(vals: number[]): string {
		return vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${xOf(FREQS[i]).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
	}
</script>

<WidgetFrame
	caption="Click Step +1 filter to run one iteration of the 48 kHz greedy biquad solver against a neutral target. Each step adds the filter that reduces weighted RMS error the most and recalculates the negative preamp."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap gap-1.5">
			{#each ['V-Shaped Budget', 'Dark & Warm', 'Treble-Peaky Planar'] as p}
				<button
					type="button"
					onclick={() => { iemName = p; filters = []; }}
					class="border px-2.5 py-1 {iemName === p
						? 'border-foreground bg-foreground text-background'
						: 'border-border/70 bg-background text-foreground'}"
				>
					{p}
				</button>
			{/each}
		</div>

		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={stepOneFilter}
				disabled={filters.length >= MAX_FILTERS}
				class="border-rust bg-rust text-primary-foreground border px-2.5 py-1 disabled:opacity-40"
			>
				Step +1 filter ({filters.length}/{MAX_FILTERS})
			</button>
			<button
				type="button"
				onclick={() => (filters = [])}
				class="border-border/70 bg-background text-foreground border px-2.5 py-1"
			>
				Reset
			</button>
		</div>
	</div>

	<svg
		viewBox="0 0 {W} {H}"
		class="border-border/60 bg-background w-full border"
		role="img"
		aria-label="Parametric EQ chart showing original IEM curve, neutral target, combined EQ curve, and equalized response"
	>
		<line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />
		<line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="var(--border)" stroke-width="1.2" />

		{#each [-8, -4, 0, 4, 8] as t}
			<line
				x1={PAD_L - 4}
				y1={yOf(t)}
				x2={W - PAD_R}
				y2={yOf(t)}
				stroke="var(--border)"
				stroke-width={t === 0 ? 1.1 : 0.8}
				stroke-opacity={t === 0 ? 0.5 : 0.22}
				stroke-dasharray={t === 0 ? undefined : '2 3'}
			/>
			<text x={PAD_L - 7} y={yOf(t) + 3.5} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
				{t > 0 ? `+${t}` : t}
			</text>
		{/each}

		{#each [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000] as f}
			<text x={xOf(f)} y={H - 9} text-anchor="middle" font-size="10" fill="var(--muted-foreground)">
				{f >= 1000 ? `${f / 1000}k` : f}
			</text>
		{/each}

		<path d={pathOf(iemCurve)} fill="none" stroke="var(--muted-foreground)" stroke-width="1.5" stroke-dasharray="4 3" />
		<path d={pathOf(TARGET)} fill="none" stroke="var(--teal)" stroke-width="1.7" stroke-dasharray="5 3" />
		{#if filters.length}
			<path d={pathOf(combinedEQ)} fill="none" stroke="var(--mustard)" stroke-width="1.6" />
		{/if}
		<path d={pathOf(afterCurve)} fill="none" stroke="var(--rust)" stroke-width="2.2" />

		{#each filters as flt, i}
			<circle cx={xOf(flt.freq)} cy={yOf(flt.gain)} r="4.5" fill="var(--mustard)" stroke="var(--background)" stroke-width="1.5" />
			<text x={xOf(flt.freq)} y={yOf(flt.gain) - 8} text-anchor="middle" font-size="9" fill="var(--foreground)">
				{i + 1}
			</text>
		{/each}
	</svg>

	<div class="border-border/55 grid grid-cols-3 gap-2 border-t pt-3 text-xs">
		<div class="border-border/60 bg-background/60 border px-2.5 py-1.5">
			<div class="text-muted-foreground">RMS error</div>
			<div class="font-term_mono font-semibold text-foreground">
				{rmsBefore.toFixed(2)} → <span class="text-rust">{rmsAfter.toFixed(2)} dB</span>
			</div>
		</div>
		<div class="border-border/60 bg-background/60 border px-2.5 py-1.5">
			<div class="text-muted-foreground">Improvement</div>
			<div class="font-term_mono font-semibold text-teal">{improvementPct.toFixed(1)}%</div>
		</div>
		<div class="border-border/60 bg-background/60 border px-2.5 py-1.5">
			<div class="text-muted-foreground">Preamp</div>
			<div class="font-term_mono font-semibold text-foreground">{preamp.toFixed(1)} dB</div>
		</div>
	</div>

	{#if filters.length}
		<pre class="border-border/60 bg-background overflow-x-auto border p-2.5 text-[0.72rem] leading-relaxed font-term_mono">Preamp: {preamp.toFixed(1)} dB
{#each filters as f, i}Filter {i + 1}: ON {f.type} Fc {f.freq} Hz Gain {f.gain.toFixed(1)} dB Q {f.q.toFixed(2)}
{/each}</pre>
	{/if}
</WidgetFrame>
