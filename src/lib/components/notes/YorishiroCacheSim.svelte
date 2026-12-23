<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	type Chapter = { num: number; title: string; mb: number };
	type LogEntry = {
		id: number;
		method: 'GET' | 'POST';
		path: string;
		source: 'SW cache' | 'Supabase' | 'IDB queue' | 'offline';
		status: number;
		ms: number;
		size: string;
	};

	const BASE_CHAPTERS: Chapter[] = [
		{ num: 12, title: 'Ch. 12', mb: 4.2 },
		{ num: 13, title: 'Ch. 13', mb: 4.6 },
		{ num: 14, title: 'Ch. 14', mb: 3.8 },
		{ num: 15, title: 'Ch. 15', mb: 4.9 }
	];

	let chapters = $state<Chapter[]>([...BASE_CHAPTERS]);
	let cached = $state<Set<number>>(new Set([12]));
	let offline = $state(false);
	let queuedPosts = $state(0);
	let naiveMb = $state(8.4);
	let actualMb = $state(4.2);
	let nextLogId = 3;

	let logs = $state<LogEntry[]>([
		{ id: 1, method: 'GET', path: '/api/image/ch-12', source: 'Supabase', status: 200, ms: 410, size: '4.2 MB' },
		{ id: 2, method: 'GET', path: '/api/image/ch-12', source: 'SW cache', status: 200, ms: 4, size: '0 B' }
	]);

	function pushLog(entry: Omit<LogEntry, 'id'>) {
		logs = [{ id: nextLogId++, ...entry }, ...logs].slice(0, 6);
	}

	function openChapter(chNum: number) {
		const ch = chapters.find((c) => c.num === chNum) ?? chapters[0];
		naiveMb = +(naiveMb + ch.mb).toFixed(1);

		if (cached.has(ch.num)) {
			pushLog({ method: 'GET', path: `/api/image/ch-${ch.num}`, source: 'SW cache', status: 200, ms: 4, size: '0 B' });
		} else if (offline) {
			pushLog({ method: 'GET', path: `/api/image/ch-${ch.num}`, source: 'offline', status: 404, ms: 2, size: '0 B' });
		} else {
			actualMb = +(actualMb + ch.mb).toFixed(1);
			cached = new Set([...cached, ch.num]);
			pushLog({ method: 'GET', path: `/api/image/ch-${ch.num}`, source: 'Supabase', status: 200, ms: 410, size: `${ch.mb} MB` });
		}
	}

	function checkUpdates() {
		if (offline) {
			pushLog({ method: 'GET', path: '/api/manga?latest=...', source: 'offline', status: 503, ms: 2, size: '0 B' });
			return;
		}
		const nextNum = chapters[chapters.length - 1].num + 1;
		if (nextNum <= 18) {
			chapters = [...chapters, { num: nextNum, title: `Ch. ${nextNum}`, mb: 4.4 }];
		}
		naiveMb = +(naiveMb + 4.4).toFixed(1);
		actualMb = +(actualMb + 0.001).toFixed(3);
		pushLog({ method: 'GET', path: '/api/manga?latest=...', source: 'Supabase', status: 200, ms: 38, size: '0.4 KB' });
	}

	function saveProgress() {
		if (offline) {
			queuedPosts += 1;
			pushLog({ method: 'POST', path: '/api/progress', source: 'IDB queue', status: 202, ms: 3, size: 'queued' });
		} else {
			pushLog({ method: 'POST', path: '/api/progress', source: 'Supabase', status: 200, ms: 42, size: '0.2 KB' });
		}
	}

	function toggleOffline() {
		offline = !offline;
		if (!offline && queuedPosts > 0) {
			const count = queuedPosts;
			queuedPosts = 0;
			pushLog({ method: 'POST', path: `/api/progress (×${count})`, source: 'Supabase', status: 200, ms: 65, size: 'replayed' });
		}
	}

	function clearAll() {
		chapters = [...BASE_CHAPTERS];
		cached = new Set();
		offline = false;
		queuedPosts = 0;
		naiveMb = 0;
		actualMb = 0;
		logs = [];
	}

	const savedPct = $derived(naiveMb <= 0 ? 0 : Math.max(0, Math.round(((naiveMb - actualMb) / naiveMb) * 100)));
</script>

<WidgetFrame
	caption="Click chapters to populate the request log. Cached entries (teal) serve from SW cache offline; offline POSTs queue in IndexedDB with HTTP 202 and replay on reconnect."
>
	<div class="border-border/55 flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs">
		<div class="flex flex-wrap items-center gap-1.5">
			{#each chapters as ch}
				<button
					type="button"
					onclick={() => openChapter(ch.num)}
					class="border px-2.5 py-1 {cached.has(ch.num)
						? 'border-teal bg-teal text-primary-foreground'
						: 'border-border/70 bg-background text-foreground'}"
				>
					{ch.title}
				</button>
			{/each}
			<button
				type="button"
				onclick={checkUpdates}
				class="border-mustard bg-mustard/20 text-foreground border px-2.5 py-1"
			>
				Delta sync
			</button>
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			<button type="button" onclick={saveProgress} class="border-border/70 bg-background text-foreground border px-2.5 py-1">
				Save progress
			</button>
			<button
				type="button"
				onclick={toggleOffline}
				class="border px-2.5 py-1 {offline
					? 'border-rust bg-rust text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				{offline ? 'Offline ON' : 'Go offline'}
			</button>
			<button type="button" onclick={clearAll} class="text-muted-foreground hover:text-foreground px-1.5 py-1">
				Clear
			</button>
		</div>
	</div>

	<div class="border-border/60 bg-background divide-border/40 divide-y border text-xs">
		<div class="bg-card/60 text-muted-foreground grid grid-cols-12 gap-2 px-3 py-1.5 text-[11px] font-semibold">
			<span class="col-span-5">Request</span>
			<span class="col-span-3">Source</span>
			<span class="col-span-1 text-right">Code</span>
			<span class="col-span-1 text-right">ms</span>
			<span class="col-span-2 text-right">Egress</span>
		</div>

		{#if logs.length === 0}
			<div class="text-muted-foreground px-3 py-5 text-center text-xs">No requests yet. Click a chapter above.</div>
		{:else}
			{#each logs as row (row.id)}
				<div class="grid grid-cols-12 gap-2 px-3 py-2 tabular-nums">
					<span class="col-span-5 truncate font-semibold text-foreground">
						<span class="text-muted-foreground mr-1.5 font-medium">{row.method}</span>{row.path}
					</span>
					<span class="col-span-3 truncate font-semibold {row.source === 'SW cache' ? 'text-teal' : row.source === 'offline' ? 'text-rust' : row.source === 'IDB queue' ? 'text-mustard' : 'text-muted-foreground'}">
						{row.source}
					</span>
					<span class="col-span-1 text-right font-semibold {row.status >= 400 ? 'text-rust' : row.status === 202 ? 'text-mustard' : 'text-foreground'}">
						{row.status}
					</span>
					<span class="text-muted-foreground col-span-1 text-right">{row.ms}</span>
					<span class="font-term_mono col-span-2 text-right text-[11.5px] font-semibold {row.size === '0 B' ? 'text-teal' : 'text-foreground'}">{row.size}</span>
				</div>
			{/each}
		{/if}
	</div>

	<div class="border-border/50 space-y-2 border-t pt-3 text-xs">
		<div class="flex items-baseline justify-between">
			<span class="text-muted-foreground font-medium">Uncached baseline</span>
			<span class="font-term_mono text-foreground text-sm font-semibold tabular-nums">{naiveMb.toFixed(1)} MB</span>
		</div>
		<div class="bg-muted h-2 w-full overflow-hidden">
			<div class="bg-rust/85 h-full transition-all duration-300" style:width="{naiveMb > 0 ? Math.min(100, (naiveMb / Math.max(25, naiveMb)) * 100) : 0}%"></div>
		</div>
		<div class="flex items-baseline justify-between">
			<span class="text-muted-foreground font-medium">Actual egress</span>
			<span class="font-term_mono text-teal text-sm font-semibold tabular-nums">{actualMb.toFixed(1)} MB ({savedPct}% SAVED)</span>
		</div>
		<div class="bg-muted h-2 w-full overflow-hidden">
			<div class="bg-teal h-full transition-all duration-300" style:width="{naiveMb > 0 ? Math.min(100, (actualMb / Math.max(25, naiveMb)) * 100) : 0}%"></div>
		</div>
	</div>
</WidgetFrame>
