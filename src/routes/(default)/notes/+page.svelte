<script lang="ts">
	import { noteEntries } from '#lib/notes/index.ts';
	import PageTitle from '../PageTitle.svelte';
</script>

<svelte:head>
	<title>Notes | PXR</title>
	<meta
		name="description"
		content="Technical notes unpacking focused engineering problems from pxr0.dev projects."
	/>
</svelte:head>

<div class="flex flex-wrap items-center justify-between gap-3">
	<PageTitle text="Notes" />
	<a href="/" class="text-rust font-medium underline underline-offset-4">← Home</a>
</div>

<ul class="divide-border divide-y">
	{#each noteEntries as post (post.id)}
		<li>
			<a href="/notes/{post.id}" class="group flex items-center justify-between gap-4 py-5">
				<span class="space-y-1.5 tracking-[-0.015em] [word-spacing:normal]">
					<span
						class="group-hover:text-rust block text-xl font-medium group-hover:tracking-tighter!"
						>{post.title}</span
					>
					<span
						class="font-prop_mono text-muted-foreground block text-sm leading-relaxed font-normal"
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
