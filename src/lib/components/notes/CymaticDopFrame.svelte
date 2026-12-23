<script lang="ts">
	import { onDestroy } from 'svelte';
	import WidgetFrame from './WidgetFrame.svelte';

	let volume = $state(99);
	let altFrame = $state(true);
	let audioOn = $state(false);

	let ctx: AudioContext | null = null;
	let toneGain: GainNode | null = null;
	let noiseGain: GainNode | null = null;

	function applyAudioGain(vol: number, enabled: boolean) {
		if (!ctx || !toneGain || !noiseGain) return;
		const now = ctx.currentTime;
		if (!enabled) {
			toneGain.gain.setTargetAtTime(0, now, 0.02);
			noiseGain.gain.setTargetAtTime(0, now, 0.02);
		} else if (vol === 100) {
			toneGain.gain.setTargetAtTime(0.14, now, 0.03);
			noiseGain.gain.setTargetAtTime(0, now, 0.02);
		} else {
			toneGain.gain.setTargetAtTime(0, now, 0.015);
			noiseGain.gain.setTargetAtTime(0.11, now, 0.015);
		}
	}

	async function startAudio() {
		if (!ctx) {
			const AudioCtx =
				window.AudioContext ||
				(window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
			ctx = new AudioCtx();

			const freqs = [261.63, 329.63, 392.0, 493.88];
			toneGain = ctx.createGain();
			toneGain.gain.value = 0;

			const toneFilter = ctx.createBiquadFilter();
			toneFilter.type = 'lowpass';
			toneFilter.frequency.value = 1400;
			toneGain.connect(toneFilter);
			toneFilter.connect(ctx.destination);

			for (const f of freqs) {
				const osc = ctx.createOscillator();
				osc.type = 'triangle';
				osc.frequency.value = f;
				const voiceGain = ctx.createGain();
				voiceGain.gain.value = 0.25;
				osc.connect(voiceGain);
				voiceGain.connect(toneGain);
				osc.start();
			}

			const bufSize = ctx.sampleRate * 2;
			const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
			const data = buf.getChannelData(0);
			for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

			const noise = ctx.createBufferSource();
			noise.buffer = buf;
			noise.loop = true;

			const noiseFilter = ctx.createBiquadFilter();
			noiseFilter.type = 'bandpass';
			noiseFilter.frequency.value = 2200;
			noiseFilter.Q.value = 0.6;

			noiseGain = ctx.createGain();
			noiseGain.gain.value = 0;

			noise.connect(noiseFilter);
			noiseFilter.connect(noiseGain);
			noiseGain.connect(ctx.destination);
			noise.start();
		}

		if (ctx.state === 'suspended') await ctx.resume();
		applyAudioGain(volume, true);
	}

	function stopAudio() {
		if (ctx) {
			void ctx.close();
			ctx = null;
			toneGain = null;
			noiseGain = null;
		}
	}

	async function toggleAudio() {
		if (audioOn) {
			audioOn = false;
			stopAudio();
		} else {
			audioOn = true;
			await startAudio();
		}
	}

	$effect(() => {
		applyAudioGain(volume, audioOn);
	});

	onDestroy(() => stopAudio());

	function toSigned24(word: number) {
		const w = word & 0xffffff;
		return w >= 0x800000 ? w - 0x1000000 : w;
	}

	function scaleSigned24(word: number, pct: number) {
		const signed = toSigned24(word);
		const scaled = Math.trunc((signed * pct) / 100);
		return scaled < 0 ? (scaled + 0x1000000) & 0xffffff : scaled & 0xffffff;
	}

	const origMarker = $derived(altFrame ? 0xfa : 0x05);
	const origWord = $derived((origMarker << 16) | 0xffff);
	const scaledWord = $derived(scaleSigned24(origWord, volume));
	const currentMarker = $derived((scaledWord >> 16) & 0xff);
	const isBitPerfect = $derived(volume === 100);
	const dbAtten = $derived(volume === 100 ? '0.00 dB' : `${(20 * Math.log10(volume / 100)).toFixed(2)} dB`);

	const bitGroups = $derived.by(() => {
		const bits = scaledWord.toString(2).padStart(24, '0').split('');
		const origBits = origWord.toString(2).padStart(24, '0').split('');
		return [0, 8, 16].map((offset, groupIdx) => ({
			isMarker: groupIdx === 0,
			cells: bits.slice(offset, offset + 8).map((bit, i) => ({
				bit,
				changed: bit !== origBits[offset + i]
			}))
		}));
	});

	const wavePoints = $derived.by(() => {
		const pts: string[] = [];
		for (let x = 0; x <= 520; x += 5) {
			const t = (x / 520) * Math.PI * 6;
			let y = 28;
			if (isBitPerfect) {
				y = 28 - Math.sin(t) * 18;
			} else {
				const n = Math.sin(x * 12.9898 + volume * 78.233 + (altFrame ? 11.3 : 2.1)) * 43758.5453;
				const frac = n - Math.floor(n);
				y = 28 + (frac - 0.5) * 44;
			}
			pts.push(`${x},${y.toFixed(1)}`);
		}
		return pts.join(' ');
	});
</script>

<WidgetFrame
	caption="Signed 24-bit scaling with payload 0xFFFF. At 99%, odd frame 0xFAFFFF (−327,681) truncates to 0xFB0CCC (−324,404), breaking the 0x05/0xFA lock."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap items-center gap-2">
			<span class="font-term_mono text-sm font-semibold sm:text-base {isBitPerfect ? 'text-teal' : 'text-rust'}">
				VOL {volume}%
			</span>
			<span class="text-muted-foreground text-[11px]">({dbAtten})</span>
			<button
				type="button"
				onclick={() => (volume = volume === 100 ? 99 : 100)}
				class="border px-2.5 py-1 {volume === 100
					? 'border-border/70 bg-background text-foreground'
					: 'border-rust bg-rust text-primary-foreground'}"
			>
				{volume === 100 ? 'Try 99%' : 'Restore 100%'}
			</button>
			<button
				type="button"
				onclick={() => (altFrame = !altFrame)}
				class="border-border/70 bg-background text-foreground border px-2.5 py-1"
			>
				{altFrame ? 'Odd 0xFA' : 'Even 0x05'}
			</button>
		</div>

		<div class="flex items-center gap-2.5">
			<button
				type="button"
				onclick={toggleAudio}
				class="border px-2.5 py-1 {audioOn
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				{audioOn ? 'Sound ON' : 'Listen'}
			</button>
			<span class="font-term_mono px-2 py-0.5 text-xs font-semibold {isBitPerfect ? 'bg-teal text-primary-foreground' : 'bg-rust text-primary-foreground'}">
				{isBitPerfect ? 'LOCKED' : 'LOCK LOST'}
			</span>
		</div>
	</div>

	<input type="range" min="90" max="100" step="1" bind:value={volume} class="w-full" />

	<div class="space-y-2">
		<div class="grid grid-cols-3 gap-2 text-xs font-semibold">
			<div class={isBitPerfect ? 'text-teal' : 'text-rust'}>
				Marker 0x{currentMarker.toString(16).toUpperCase().padStart(2, '0')}
				{#if !isBitPerfect}
					(≠ 0x{origMarker.toString(16).toUpperCase().padStart(2, '0')})
				{/if}
			</div>
			<div class="text-muted-foreground text-center">DSD payload [15..0]</div>
			<div class="font-term_mono text-foreground text-right">
				0x{scaledWord.toString(16).toUpperCase().padStart(6, '0')}
			</div>
		</div>

		<div class="grid grid-cols-3 gap-2">
			{#each bitGroups as group}
				<div class="grid grid-cols-8 gap-0.5">
					{#each group.cells as cell}
						<div
							class="border py-1.5 text-center text-xs font-semibold transition-colors {cell.changed && group.isMarker
								? 'border-rust bg-rust text-primary-foreground'
								: group.isMarker
									? 'border-teal/65 bg-teal/15 text-teal'
									: cell.changed
										? 'border-mustard bg-mustard/30 text-foreground'
										: 'border-border/50 bg-background text-muted-foreground'}"
						>
							{cell.bit}
						</div>
					{/each}
				</div>
			{/each}
		</div>
	</div>

	<svg viewBox="0 0 520 56" class="border-border/60 bg-background h-14 w-full border" aria-hidden="true">
		<line x1="0" y1="28" x2="520" y2="28" stroke="var(--border)" stroke-opacity="0.45" stroke-width="1" />
		<polyline fill="none" stroke={isBitPerfect ? 'var(--teal)' : 'var(--rust)'} stroke-width="2" points={wavePoints} />
	</svg>
</WidgetFrame>
