<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	type TerRow = readonly [maxGross: number, rate: number];

	const TER_A: TerRow[] = [
		[5_400_000, 0], [5_650_000, 0.0025], [5_950_000, 0.005], [6_300_000, 0.0075],
		[6_750_000, 0.01], [7_500_000, 0.0125], [8_550_000, 0.015], [9_650_000, 0.0175],
		[10_050_000, 0.02], [10_350_000, 0.0225], [10_700_000, 0.025], [11_050_000, 0.03],
		[11_600_000, 0.035], [12_500_000, 0.04], [13_750_000, 0.05], [15_100_000, 0.06],
		[16_950_000, 0.07], [19_750_000, 0.08], [24_150_000, 0.09], [26_450_000, 0.1],
		[28_000_000, 0.11], [30_050_000, 0.12], [32_400_000, 0.13], [35_400_000, 0.14],
		[39_100_000, 0.15], [43_850_000, 0.16], [47_800_000, 0.17], [51_400_000, 0.18],
		[56_300_000, 0.19], [62_200_000, 0.2], [68_600_000, 0.21], [77_500_000, 0.22],
		[89_000_000, 0.23], [103_000_000, 0.24], [125_000_000, 0.25], [157_000_000, 0.26],
		[206_000_000, 0.27], [337_000_000, 0.28], [454_000_000, 0.29], [550_000_000, 0.3],
		[695_000_000, 0.31], [910_000_000, 0.32], [1_400_000_000, 0.33], [Infinity, 0.34]
	];

	const TER_B: TerRow[] = [
		[6_200_000, 0], [6_500_000, 0.0025], [6_850_000, 0.005], [7_300_000, 0.0075],
		[9_200_000, 0.01], [10_750_000, 0.015], [11_250_000, 0.02], [11_600_000, 0.025],
		[12_600_000, 0.03], [13_600_000, 0.04], [14_950_000, 0.05], [16_400_000, 0.06],
		[18_450_000, 0.07], [21_850_000, 0.08], [26_000_000, 0.09], [27_700_000, 0.1],
		[29_350_000, 0.11], [31_450_000, 0.12], [33_950_000, 0.13], [37_100_000, 0.14],
		[41_100_000, 0.15], [45_800_000, 0.16], [49_500_000, 0.17], [53_800_000, 0.18],
		[58_500_000, 0.19], [64_000_000, 0.2], [71_000_000, 0.21], [80_000_000, 0.22],
		[93_000_000, 0.23], [109_000_000, 0.24], [129_000_000, 0.25], [163_000_000, 0.26],
		[211_000_000, 0.27], [374_000_000, 0.28], [459_000_000, 0.29], [555_000_000, 0.3],
		[704_000_000, 0.31], [957_000_000, 0.32], [1_405_000_000, 0.33], [Infinity, 0.34]
	];

	const TER_C: TerRow[] = [
		[6_600_000, 0], [6_950_000, 0.0025], [7_350_000, 0.005], [7_800_000, 0.0075],
		[8_850_000, 0.01], [9_800_000, 0.0125], [10_950_000, 0.015], [11_200_000, 0.0175],
		[12_050_000, 0.02], [12_950_000, 0.03], [14_150_000, 0.04], [15_550_000, 0.05],
		[17_050_000, 0.06], [19_500_000, 0.07], [22_700_000, 0.08], [26_600_000, 0.09],
		[28_100_000, 0.1], [30_100_000, 0.11], [32_600_000, 0.12], [35_400_000, 0.13],
		[38_900_000, 0.14], [43_000_000, 0.15], [47_400_000, 0.16], [51_200_000, 0.17],
		[55_800_000, 0.18], [60_400_000, 0.19], [66_700_000, 0.2], [74_500_000, 0.21],
		[83_200_000, 0.22], [95_600_000, 0.23], [110_000_000, 0.24], [134_000_000, 0.25],
		[169_000_000, 0.26], [221_000_000, 0.27], [390_000_000, 0.28], [463_000_000, 0.29],
		[561_000_000, 0.3], [709_000_000, 0.31], [965_000_000, 0.32], [1_419_000_000, 0.33],
		[Infinity, 0.34]
	];

	const PROFILES = {
		'TK/0': { cat: 'A', ptkp: 54_000_000, table: TER_A },
		'K/1': { cat: 'B', ptkp: 63_000_000, table: TER_B },
		'K/3': { cat: 'C', ptkp: 72_000_000, table: TER_C }
	} as const;

	type ProfileKey = keyof typeof PROFILES;

	function lookupTer(gross: number, table: TerRow[]) {
		const rounded = Math.max(0, Math.round(gross));
		for (const [cap, r] of table) if (rounded <= cap) return r;
		return 0.34;
	}

	function pasal17(pkp: number) {
		if (pkp <= 0) return 0;
		let rem = Math.floor(pkp / 1000) * 1000;
		let tax = 0;
		for (const [w, r] of [
			[60_000_000, 0.05], [190_000_000, 0.15], [250_000_000, 0.25],
			[4_500_000_000, 0.3], [Infinity, 0.35]
		] as const) {
			if (rem <= 0) break;
			const s = Math.min(rem, w);
			tax += s * r;
			rem -= s;
		}
		return Math.round(tax);
	}

	let salary = $state(16_000_000);
	let ptkpKey = $state<ProfileKey>('TK/0');
	let includeThr = $state(true);
	let thrMonth = $state(6);
	let hoveredIdx = $state(11);

	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const W = 560;
	const H = 208;
	const PAD_L = 44;
	const TOP_PAD = 24;
	const BOT_PAD = 28;

	const data = $derived.by(() => {
		const profile = PROFILES[ptkpKey];
		const raw = MONTHS.map((label, i) => {
			const isThr = includeThr && i === thrMonth;
			const gross = isThr ? salary * 2 : salary;
			const rate = lookupTer(gross, profile.table);
			const tax = i < 11 ? Math.round(gross * rate) : 0;
			return { label, gross, rate, tax, isThr };
		});
		const annualGross = raw.reduce((a, r) => a + r.gross, 0);
		const biayaJabatan = Math.min(annualGross * 0.05, 6_000_000);
		const bpjsEmployee = Math.round(annualGross * 0.03);
		const pkp = Math.max(0, annualGross - biayaJabatan - bpjsEmployee - profile.ptkp);
		const annualTax = pasal17(pkp);
		const janNov = raw.slice(0, 11).reduce((a, r) => a + r.tax, 0);
		raw[11].tax = annualTax - janNov;

		const maxPos = Math.max(1, ...raw.map((r) => Math.max(0, r.tax)));
		const maxNeg = Math.max(0, ...raw.map((r) => Math.max(0, -r.tax)));
		const baseY = maxNeg > 0 ? 138 : 172;
		const slotW = (W - PAD_L - 12) / 12;

		const bars = raw.map((m, i) => {
			const bx = PAD_L + 4 + i * slotW;
			const bw = slotW - 9;
			let y = baseY;
			let h = 3;
			if (m.tax >= 0) {
				h = Math.max(3, (m.tax / maxPos) * (baseY - TOP_PAD));
				y = baseY - h;
			} else {
				const maxDown = H - BOT_PAD - baseY;
				h = Math.min(maxDown, Math.max(11, (Math.abs(m.tax) / Math.max(maxNeg, maxPos * 0.3)) * maxDown));
				y = baseY;
			}
			const isDec = i === 11;
			const fill = isDec ? (m.tax < 0 ? 'var(--teal)' : 'var(--rust)') : m.isThr ? 'var(--mustard)' : 'var(--foreground)';
			return { ...m, i, bx, bw, y, h, isDec, fill };
		});

		return { bars, annualTax, janNov, decTax: raw[11].tax, maxPos, baseY, profile };
	});

	const activeMonth = $derived(data.bars[hoveredIdx]);

	function fmt(n: number) {
		const sign = n < 0 ? '-' : '';
		return `${sign}Rp ${Math.abs(n).toLocaleString('id-ID')}`;
	}
</script>

<WidgetFrame
	caption="Simplified with 3% employee JHT+JP. Click any Jan–Nov bar to move THR to that month, or toggle THR off to watch December flip."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div>
			<span class="text-muted-foreground mr-2 text-[11px] font-medium">Salary</span>
			<span class="font-term_mono text-foreground text-sm font-semibold tabular-nums sm:text-base">{fmt(salary)}</span>
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			{#each ['TK/0', 'K/1', 'K/3'] as const as key}
				<button
					type="button"
					onclick={() => (ptkpKey = key)}
					class="border px-2.5 py-1 text-xs {ptkpKey === key
						? 'border-foreground bg-foreground text-background'
						: 'border-border/70 bg-background text-foreground'}"
				>
					{key}
				</button>
			{/each}
			<button
				type="button"
				onclick={() => (includeThr = !includeThr)}
				class="border px-2.5 py-1 text-xs {includeThr
					? 'border-mustard bg-mustard text-foreground'
					: 'border-border/70 bg-background text-muted-foreground'}"
			>
				{includeThr ? `THR ${MONTHS[thrMonth]}` : '+ THR'}
			</button>
		</div>
	</div>

	<input type="range" min="7000000" max="45000000" step="500000" bind:value={salary} class="w-full" />

	<svg viewBox="0 0 {W} {H}" class="border-border/60 bg-background w-full border" role="img" aria-label="Monthly PPh 21 tax withholding with December reconciliation">
		<line x1={PAD_L} y1={TOP_PAD} x2={W - 8} y2={TOP_PAD} stroke="var(--border)" stroke-opacity="0.28" stroke-dasharray="2 3" />
		<text x={PAD_L - 7} y={TOP_PAD + 4} text-anchor="end" font-size="10.5" fill="var(--muted-foreground)">
			{(data.maxPos / 1_000_000).toFixed(1)}M
		</text>
		<line x1={PAD_L} y1={data.baseY} x2={W - 8} y2={data.baseY} stroke="var(--border)" stroke-width="1.4" />
		<text x={PAD_L - 7} y={data.baseY + 4} text-anchor="end" font-size="10.5" fill="var(--muted-foreground)">0</text>

		{#each data.bars as bar}
			<g
				role="button"
				tabindex="0"
				aria-label="{bar.label}: {fmt(bar.tax)}{bar.i < 11 ? '. Click to place THR here.' : ''}"
				onmouseenter={() => (hoveredIdx = bar.i)}
				onclick={() => {
					hoveredIdx = bar.i;
					if (bar.i < 11) {
						thrMonth = bar.i;
						includeThr = true;
					}
				}}
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						hoveredIdx = bar.i;
						if (bar.i < 11) {
							thrMonth = bar.i;
							includeThr = true;
						}
					}
				}}
				class="cursor-pointer outline-none"
			>
				<rect x={bar.bx - 3} y="8" width={bar.bw + 6} height={H - 16} fill="transparent" />
				<rect x={bar.bx} y={bar.y} width={bar.bw} height={bar.h} fill={bar.fill} fill-opacity={hoveredIdx === bar.i ? 1 : 0.78} />
				{#if hoveredIdx === bar.i}
					<text
						x={bar.bx + bar.bw / 2}
						y={bar.tax >= 0 ? Math.max(14, bar.y - 6) : Math.min(H - 22, bar.y + bar.h + 13)}
						text-anchor="middle"
						font-size="10.5"
						fill={bar.fill}
					>
						{(bar.tax / 1_000_000).toFixed(2)}M
					</text>
				{/if}
				<text
					x={bar.bx + bar.bw / 2}
					y={H - 8}
					text-anchor="middle"
					fill={hoveredIdx === bar.i ? 'var(--foreground)' : 'var(--muted-foreground)'}
					font-size="10.5"
				>
					{bar.label}
				</text>
			</g>
		{/each}
	</svg>

	<div class="border-border/50 flex flex-wrap items-baseline justify-between gap-2 border-t pt-3 text-xs">
		<span class="text-muted-foreground">
			<strong class="text-foreground font-semibold">{activeMonth.label}</strong>
			{#if activeMonth.isDec}
				· P17 {fmt(data.annualTax)} − Jan–Nov {fmt(data.janNov)}
			{:else}
				· {fmt(activeMonth.gross)} × {(activeMonth.rate * 100).toFixed(2)}% ({data.profile.cat})
			{/if}
		</span>
		<span class="font-term_mono text-sm font-semibold tabular-nums {activeMonth.tax < 0 ? 'text-teal' : activeMonth.isDec ? 'text-rust' : 'text-foreground'}">
			{fmt(activeMonth.tax)}{activeMonth.tax < 0 ? ' REFUND' : ''}
		</span>
	</div>
</WidgetFrame>
