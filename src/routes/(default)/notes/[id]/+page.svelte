<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { noteEntries } from '#lib/notes/index.ts';
	import PageTitle from '../../PageTitle.svelte';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();
	const meta = $derived(data.meta);
	const Content = $derived(data.Content);
	const otherPosts = $derived(noteEntries.filter((entry) => entry.id !== meta.id));

	type SectionLink = { id: string; text: string };

	let articleEl = $state<HTMLElement | null>(null);
	let progressBarEl = $state<HTMLDivElement | null>(null);
	let mobileTocEl = $state<HTMLDetailsElement | null>(null);
	let sections = $state<SectionLink[]>([]);
	let activeSectionId = $state('');
	let headingEls: HTMLElement[] = [];
	let scrollSpyLockedUntil = 0;

	function slugify(text: string): string {
		return text
			.toLowerCase()
			.replace(/[^a-z0-9\s-]/g, '')
			.trim()
			.replace(/\s+/g, '-');
	}

	function syncHash(id: string) {
		if (!id || window.location.hash === `#${id}`) return;
		try {
			replaceState(`#${id}`, page.state);
		} catch {
			// Navigation may not be initialized yet during initial mount
		}
	}

	function updateActiveFromScroll(shouldSyncHash = true) {
		if (!headingEls.length || Date.now() < scrollSpyLockedUntil) return;

		let nextId = headingEls[0].id;
		const atBottom =
			window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

		if (atBottom) {
			nextId = headingEls[headingEls.length - 1].id;
		} else {
			for (const h2 of headingEls) {
				if (h2.getBoundingClientRect().top <= 120) {
					nextId = h2.id;
				} else {
					break;
				}
			}
		}

		if (nextId && nextId !== activeSectionId) {
			activeSectionId = nextId;
			if (shouldSyncHash) syncHash(nextId);
		}
	}

	function handleTocClick(id: string, closeMobile = false) {
		activeSectionId = id;
		scrollSpyLockedUntil = Date.now() + 450;
		if (closeMobile && mobileTocEl) mobileTocEl.open = false;
	}

	function enhanceArticle() {
		if (!articleEl) return;

		const headings = Array.from(articleEl.querySelectorAll('h2'));
		const nextSections: SectionLink[] = [];
		const usedIds = new Set<string>();
		for (const h2 of headings) {
			const rawText = (h2.textContent ?? '').replace(/#\s*$/, '').trim();
			if (!rawText) continue;
			let id = h2.id || slugify(rawText);
			while (usedIds.has(id)) id = `${id}-2`;
			usedIds.add(id);
			h2.id = id;
			nextSections.push({ id, text: rawText });

			if (!h2.querySelector('a.heading-anchor')) {
				const anchor = document.createElement('a');
				anchor.href = `#${id}`;
				anchor.className = 'heading-anchor';
				anchor.setAttribute('aria-label', `Link to section: ${rawText}`);
				anchor.textContent = '#';
				h2.appendChild(anchor);
			}
		}

		headingEls = headings;
		sections = nextSections;

		const hashId = window.location.hash.slice(1);
		if (hashId && nextSections.some((s) => s.id === hashId)) {
			activeSectionId = hashId;
		} else {
			activeSectionId = nextSections[0]?.id ?? '';
			updateActiveFromScroll(false);
		}

		const tables = Array.from(articleEl.querySelectorAll('table'));
		for (const table of tables) {
			if (table.parentElement?.classList.contains('table-wrap')) continue;
			const wrap = document.createElement('div');
			wrap.className = 'table-wrap w-full max-w-full overflow-x-auto';
			table.parentNode?.insertBefore(wrap, table);
			wrap.appendChild(table);
		}
	}

	$effect(() => {
		const _id = meta.id;
		queueMicrotask(() => enhanceArticle());
	});

	onMount(() => {
		let rafId = 0;
		const useJsProgress =
			Boolean(progressBarEl) &&
			!CSS.supports('animation-timeline', 'scroll()') &&
			!matchMedia('(prefers-reduced-motion: reduce)').matches;

		const onScroll = () => {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				updateActiveFromScroll(true);
				if (useJsProgress && progressBarEl) {
					const scrollable = document.documentElement.scrollHeight - window.innerHeight;
					const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
					progressBarEl.style.transform = `scaleX(${ratio})`;
				}
			});
		};

		const onHashChange = () => {
			const hashId = window.location.hash.slice(1);
			if (hashId && sections.some((s) => s.id === hashId)) {
				activeSectionId = hashId;
				scrollSpyLockedUntil = Date.now() + 450;
			}
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('hashchange', onHashChange);
		if (useJsProgress) onScroll();

		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('hashchange', onHashChange);
			if (rafId) cancelAnimationFrame(rafId);
		};
	});
</script>

<svelte:head>
	<title>{meta.title} | Notes | PXR</title>
	<meta name="description" content={meta.summary} />
</svelte:head>

<div
	bind:this={progressBarEl}
	class="reading-progress from-rust via-mustard to-teal pointer-events-none fixed top-0 left-0 z-50 h-0.5 w-full origin-left scale-x-0 bg-linear-to-r"
	aria-hidden="true"
></div>

<div class="flex flex-col gap-2">
	<a href="/notes" class="text-rust w-fit underline underline-offset-4">← Notes</a>

	<header class="space-y-2 tracking-[-0.01em] [word-spacing:normal]">
		<PageTitle text={meta.title} />
		{#if meta.tags.length}
			<p class="text-teal text-sm font-semibold tracking-tighter [word-spacing:-0.2em]">
				{meta.tags.join(' · ')}
			</p>
		{/if}
	</header>
</div>

{#if sections.length > 1}
	<details
		bind:this={mobileTocEl}
		class="group font-term_sans border-border/55 bg-card/30 border font-normal tracking-normal [word-spacing:normal] min-[72rem]:hidden"
	>
		<summary
			class="text-muted-foreground focus-visible:outline-rust flex cursor-pointer list-none items-center justify-between px-3.5 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden"
		>
			<span>Contents</span>
			<span
				class="text-[11px] transition-transform duration-150 group-open:rotate-180"
				aria-hidden="true">▾</span
			>
		</summary>
		<nav aria-label="Table of contents" class="border-border/40 border-t px-3.5 py-2">
			<ul class="space-y-1.5 text-xs">
				{#each sections as section (section.id)}
					<li>
						<a
							href="#{section.id}"
							onclick={() => handleTocClick(section.id, true)}
							class="focus-visible:outline-rust block py-0.5 leading-snug transition-colors hover:tracking-tighter! focus-visible:outline-2 focus-visible:outline-offset-2 {activeSectionId ===
							section.id
								? 'text-rust font-medium'
								: 'text-foreground/75 hover:text-rust'}"
						>
							{section.text}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</details>

	<aside
		class="font-term_sans fixed top-26 left-[calc(50%+22.5rem)] hidden max-h-[calc(100dvh-8rem)] w-[min(13rem,calc(50vw-23.5rem))] overflow-y-auto font-normal tracking-[-0.01em] [word-spacing:normal] min-[72rem]:block"
		aria-label="Table of contents"
	>
		<p class="text-muted-foreground mb-2.5 text-[11px] font-medium">Contents</p>
		<nav>
			<ul class="border-border/45 space-y-1.5 border-l text-xs">
				{#each sections as section (section.id)}
					<li>
						<a
							href="#{section.id}"
							onclick={() => handleTocClick(section.id)}
							aria-current={activeSectionId === section.id ? 'location' : undefined}
							class="focus-visible:outline-rust -ml-px block border-l py-0.5 pl-3 leading-snug transition-colors hover:tracking-tighter! focus-visible:outline-2 focus-visible:outline-offset-2
							{activeSectionId === section.id
								? 'border-rust text-rust font-medium'
								: 'text-muted-foreground hover:border-teal hover:text-teal border-transparent'}"
						>
							{section.text}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	</aside>
{/if}

<article
	bind:this={articleEl}
	class="note-prose font-prop_mono text-foreground space-y-5 text-[1.02rem] leading-relaxed font-normal tracking-[-0.01em] [word-spacing:normal]"
>
	<Content />
</article>

<footer class="border-border mt-8 space-y-6 border-t pt-6 tracking-[-0.01em] [word-spacing:normal]">
	{#if data.project && meta.projectId}
		<div class="flex flex-wrap items-center justify-between gap-2 text-sm">
			<span class="text-muted-foreground">Related project</span>
			<a
				href="/projects/{meta.projectId}"
				class="text-teal group inline-flex items-center gap-1.5 font-medium hover:tracking-tighter!"
			>
				<span class="underline underline-offset-4">{data.project.title}</span>
				<span aria-hidden="true" class="group-hover:translate-x-1 motion-safe:transition-transform"
					>→</span
				>
			</a>
		</div>
	{/if}

	{#if otherPosts.length}
		<nav aria-label="More notes" class="space-y-2">
			<h2 class="text-rust text-sm font-medium">More notes</h2>
			<ul class="divide-border/60 divide-y text-sm">
				{#each otherPosts as post (post.id)}
					<li>
						<a
							href="/notes/{post.id}"
							class="group flex items-center justify-between gap-4 py-2.5 hover:tracking-tighter!"
						>
							<span class="group-hover:text-rust font-medium">{post.title}</span>
							<span
								aria-hidden="true"
								class="text-teal shrink-0 group-hover:translate-x-1 motion-safe:transition-transform"
								>→</span
							>
						</a>
					</li>
				{/each}
			</ul>
		</nav>
	{/if}
</footer>

<style>
	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: scroll()) {
			@keyframes grow-reading-progress {
				from {
					transform: scaleX(0);
				}
				to {
					transform: scaleX(1);
				}
			}

			.reading-progress {
				animation: grow-reading-progress auto linear;
				animation-timeline: scroll(root);
			}
		}
	}

	.note-prose :global(h2) {
		font-family: var(--prop_mono);
		color: var(--rust);
		font-size: 1.32rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.3;
		margin-top: 2.5rem;
		margin-bottom: 0.55rem;
		scroll-margin-top: 1.5rem;
	}

	.note-prose :global(h2 a.heading-anchor) {
		font-family: var(--mono);
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--muted-foreground);
		opacity: 0;
		text-decoration: none;
		margin-left: 0.45rem;
		transition:
			opacity 140ms ease,
			color 140ms ease;
	}

	.note-prose :global(h2:hover a.heading-anchor),
	.note-prose :global(h2 a.heading-anchor:focus-visible) {
		opacity: 0.85;
		color: var(--rust);
	}

	.note-prose :global(h3) {
		font-family: var(--prop_mono);
		color: var(--foreground);
		font-size: 1.06rem;
		font-weight: 600;
		letter-spacing: -0.015em;
		margin-top: 1.6rem;
		margin-bottom: 0.35rem;
	}

	.note-prose :global(p) {
		line-height: 1.78;
		max-width: 68ch;
		text-wrap-style: pretty;
	}

	.note-prose :global(.table-wrap) {
		overscroll-behavior-x: contain;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: thin;
		scrollbar-color: color-mix(in hsl, var(--border) 80%, transparent) transparent;
	}

	.note-prose :global(table) {
		display: table;
		width: 100%;
		border-collapse: collapse;
		font-family: var(--term_sans);
		font-size: 0.84rem;
		font-weight: 450;
		line-height: 1.55;
		font-variant-numeric: tabular-nums;
	}

	.note-prose :global(th),
	.note-prose :global(td) {
		padding: 0.56rem 0.8rem;
		text-align: left;
		vertical-align: top;
		border-bottom: 1px solid color-mix(in hsl, var(--border) 62%, transparent);
	}

	.note-prose :global(th) {
		background: color-mix(in hsl, var(--card) 68%, var(--background));
		border-bottom: 1.5px solid color-mix(in hsl, var(--border) 85%, transparent);
		color: var(--rust);
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.01em;
		white-space: nowrap;
	}

	.note-prose :global(tbody tr:nth-child(even) td) {
		background: color-mix(in hsl, var(--card) 28%, transparent);
	}

	@media (max-width: 60rem) {
		.note-prose :global(td) {
			white-space: nowrap;
		}
	}

	.note-prose :global(strong) {
		font-weight: 650;
		color: var(--foreground);
	}

	.note-prose :global(ul),
	.note-prose :global(ol) {
		padding-left: 1.35rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		max-width: 66ch;
	}

	.note-prose :global(ul) {
		list-style-type: disc;
	}

	.note-prose :global(ol) {
		list-style-type: decimal;
	}

	.note-prose :global(ul li::marker),
	.note-prose :global(ol li::marker) {
		color: var(--rust);
		font-weight: 600;
	}

	.note-prose :global(code) {
		font-family: var(--term_sans);
		font-weight: 450;
		background: color-mix(in hsl, var(--card) 85%, var(--background));
		border: 1px solid color-mix(in hsl, var(--border) 48%, transparent);
		padding: 0.08rem 0.36rem;
		font-size: 0.85em;
	}

	.note-prose :global(.code-wrap) {
		position: relative;
		background: color-mix(in hsl, var(--card) 72%, var(--background));
		border: 1px solid color-mix(in hsl, var(--border) 72%, transparent);
	}

	.note-prose :global(.code-wrap pre.code-block) {
		margin: 0;
		font-family: var(--term_sans);
		font-weight: 450;
		background: transparent;
		border: 0;
		padding: 2.05rem 1.15rem 1.1rem;
		overflow-x: auto;
		font-size: 0.82rem;
		line-height: 1.62;
	}

	.note-prose :global(.code-wrap[data-lang]::before) {
		content: attr(data-lang);
		position: absolute;
		top: 0;
		left: 0;
		z-index: 1;
		padding: 0.14rem 0.55rem;
		font-family: var(--mono);
		font-size: 0.66rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted-foreground);
		pointer-events: none;
		border-bottom: 1px solid color-mix(in hsl, var(--border) 72%, transparent);
		border-right: 1px solid color-mix(in hsl, var(--border) 72%, transparent);
	}

	.note-prose :global(.code-wrap button.copy-code-btn) {
		position: absolute;
		top: 0;
		right: 0;
		z-index: 1;
		padding: 0.14rem 0.55rem;
		font-family: var(--mono);
		font-size: 0.66rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted-foreground);
		background: transparent;
		cursor: pointer;
		transition: color 140ms ease;
	}

	.note-prose :global(.code-wrap button.copy-code-btn:hover) {
		color: var(--foreground);
		font-family: var(--mono) !important;
		letter-spacing: 0.04em !important;
	}

	.note-prose :global(.code-wrap button.copy-code-btn[data-copied='true']) {
		color: var(--teal);
	}

	.note-prose :global(.code-wrap button.copy-code-btn:focus-visible) {
		outline: 2px solid var(--rust);
		outline-offset: -2px;
	}

	.note-prose :global(pre.code-block code) {
		background: transparent;
		border: 0;
		padding: 0;
		font-size: inherit;
		color: var(--foreground);
	}

	.note-prose :global(.hljs-comment),
	.note-prose :global(.hljs-quote) {
		color: var(--muted-foreground);
		font-style: italic;
	}

	.note-prose :global(.hljs-keyword),
	.note-prose :global(.hljs-selector-tag),
	.note-prose :global(.hljs-subst),
	.note-prose :global(.hljs-meta .hljs-keyword) {
		color: var(--rust);
		font-weight: 500;
	}

	.note-prose :global(.hljs-string),
	.note-prose :global(.hljs-doctag),
	.note-prose :global(.hljs-regexp),
	.note-prose :global(.hljs-attribute) {
		color: hsl(172 38% 34%);
	}

	.note-prose :global(.hljs-number),
	.note-prose :global(.hljs-literal),
	.note-prose :global(.hljs-variable.constant_),
	.note-prose :global(.hljs-type),
	.note-prose :global(.hljs-built_in) {
		color: hsl(28 68% 36%);
	}

	.note-prose :global(.hljs-title),
	.note-prose :global(.hljs-title.function_),
	.note-prose :global(.hljs-section) {
		color: hsl(208 42% 34%);
		font-weight: 500;
	}

	.note-prose :global(.hljs-params),
	.note-prose :global(.hljs-property),
	.note-prose :global(.hljs-attr) {
		color: var(--foreground);
	}

	.note-prose :global(.hljs-operator),
	.note-prose :global(.hljs-punctuation) {
		color: color-mix(in hsl, var(--foreground) 72%, var(--muted-foreground));
	}
</style>
