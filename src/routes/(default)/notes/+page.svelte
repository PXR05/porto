<script lang="ts">
	import { noteEntries, type NoteMeta } from '#lib/notes/index.ts';
	import PageTitle from '../PageTitle.svelte';

	let query = $state('');
	let inputEl = $state<HTMLInputElement | null>(null);

	function isBoundary(ch: string | undefined): boolean {
		return !ch || /[^a-z0-9]/.test(ch);
	}

	function withinOneEdit(a: string, b: string): boolean {
		if (Math.abs(a.length - b.length) > 1) return false;
		if (a === b) return true;
		let i = 0;
		let j = 0;
		let edits = 0;
		while (i < a.length && j < b.length) {
			if (a[i] === b[j]) {
				i++;
				j++;
				continue;
			}
			if (++edits > 1) return false;
			if (a.length > b.length) i++;
			else if (b.length > a.length) j++;
			else {
				i++;
				j++;
			}
		}
		return edits + (a.length - i) + (b.length - j) <= 1;
	}

	function scoreField(term: string, text: string, weight: number): number {
		if (!text) return 0;
		let best = 0;
		let from = 0;
		while (from <= text.length - term.length) {
			const idx = text.indexOf(term, from);
			if (idx === -1) break;
			const startOk = isBoundary(text[idx - 1]);
			const endOk = isBoundary(text[idx + term.length]);
			const score = startOk && endOk ? weight + 5 : startOk ? weight + 2 : weight;
			if (score > best) best = score;
			from = idx + 1;
		}
		if (best > 0) return best;

		if (term.length >= 4) {
			for (const word of text.split(/[^a-z0-9]+/)) {
				if (word.length >= 3 && withinOneEdit(term, word)) return 1;
			}
		}
		return 0;
	}

	function scoreNote(post: NoteMeta, terms: string[]): number {
		const fields: Array<[string, number]> = [
			[post.title.toLowerCase(), 6],
			[post.tags.join(' ').toLowerCase(), 5],
			[(post.projectId ?? '').toLowerCase(), 5],
			[post.subtitle.toLowerCase(), 3],
			[post.summary.toLowerCase(), 2]
		];

		let total = 0;
		for (const term of terms) {
			let best = 0;
			let sum = 0;
			for (const [text, weight] of fields) {
				const s = scoreField(term, text, weight);
				if (s > 0) {
					if (s > best) best = s;
					sum += s;
				}
			}
			if (best === 0) return 0;
			total += best + (sum - best) * 0.5;
		}
		return total;
	}

	const hasQuery = $derived(query.trim().length > 0);

	const filteredNotes = $derived.by(() => {
		const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
		if (terms.length === 0) return noteEntries;

		return noteEntries
			.map((post) => ({ post, score: scoreNote(post, terms) }))
			.filter((item) => item.score > 0)
			.sort((a, b) => b.score - a.score || a.post.order - b.post.order || a.post.id.localeCompare(b.post.id))
			.map((item) => item.post);
	});

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		const tag = target?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
		event.preventDefault();
		inputEl?.focus();
	}

	function handleInputKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		if (query.length > 0) {
			event.preventDefault();
			query = '';
		} else {
			inputEl?.blur();
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<svelte:head>
	<title>Notes | PXR</title>
	<meta
		name="description"
		content="Technical notes unpacking focused engineering problems from pxr0.dev projects."
	/>
</svelte:head>

<div class="flex flex-col gap-2">
	<a href="/" class="text-rust w-fit underline underline-offset-4">← Home</a>
	<PageTitle text="Notes" />
</div>

<div class="font-term_sans relative tracking-[-0.01em] [word-spacing:normal]">
	<input
		bind:this={inputEl}
		type="text"
		bind:value={query}
		onkeydown={handleInputKeydown}
		placeholder="Search notes..."
		aria-label="Search notes"
		autocomplete="off"
		spellcheck="false"
		class="border-border focus:border-rust text-foreground placeholder:text-muted-foreground w-full border-b bg-transparent py-1.5 pr-7 text-sm outline-none transition-colors"
	/>
	{#if hasQuery}
		<button
			type="button"
			onclick={() => {
				query = '';
				inputEl?.focus();
			}}
			aria-label="Clear search"
			class="text-muted-foreground hover:text-rust absolute top-1/2 right-0 -translate-y-1/2 px-1 text-base leading-none transition-colors"
		>
			×
		</button>
	{:else}
		<span
			aria-hidden="true"
			class="text-muted-foreground/70 pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-xs"
		>
			/
		</span>
	{/if}
</div>

{#if filteredNotes.length === 0}
	<p
		class="font-prop_mono text-muted-foreground py-6 text-sm tracking-[-0.01em] [word-spacing:normal]"
	>
		No notes match "{query.trim()}".
	</p>
{:else}
	<ul class="divide-border divide-y">
		{#each filteredNotes as post (post.id)}
			<li>
				<a href="/notes/{post.id}" class="group flex items-center justify-between gap-4 py-4">
					<span class="tracking-[-0.015em] [word-spacing:normal]">
						<span
							class="group-hover:text-rust block text-xl font-medium group-hover:tracking-tighter!"
							>{post.title}</span
						>
						<span
							class="font-prop_mono text-muted-foreground mb-1 block text-sm leading-relaxed font-normal"
						>
							{post.subtitle}
						</span>
						<span class="font-term_sans text-teal block text-xs font-medium">
							{post.tags.join(' · ')}
						</span>
					</span>
					<span
						aria-hidden="true"
						class="text-teal shrink-0 text-xl font-medium group-hover:translate-x-1 motion-safe:transition-transform"
						>→</span
					>
				</a>
			</li>
		{/each}
	</ul>
{/if}
