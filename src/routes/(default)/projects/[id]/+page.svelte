<script lang="ts">
	import Carousel from '#lib/components/Carousel.svelte';
	import { noteByProjectId } from '#lib/notes/index.ts';
	import PageTitle from '../../PageTitle.svelte';
	import type { PageProps } from './$types';

	const { data, params }: PageProps = $props();

	const project = $derived(data.project);
	const notePost = $derived(noteByProjectId.get(params.id) ?? null);
</script>

<svelte:head>
	<title>{project.title} | PXR</title>
	<meta name="description" content={project.content} />
</svelte:head>
<a href="/projects" class="text-rust w-fit underline underline-offset-4">← Projects</a>
<div>
	<PageTitle text={project.title} />
	<p class="text-teal mt-2 text-sm">{project.tags.join(' · ')}</p>
</div>
<p
	class="font-prop_mono text-[1.02rem] leading-relaxed font-normal tracking-[-0.01em] [word-spacing:normal]"
>
	{project.content}
</p>
{#key params.id}
	<Carousel
		proj={params.id}
		count={project.carouselLength}
		index={0}
		animate={false}
		preview
		fitImage
	/>
{/key}
{#if project.details?.length}
	<div class="flex flex-col gap-2">
		<h2
			class="text-rust font-prop_mono text-xl leading-relaxed font-medium tracking-[-0.01em] [word-spacing:normal]"
		>
			What I built
		</h2>
		<ul
			class="marker:text-mustard font-prop_mono list-disc space-y-3 pl-5 text-[1.02rem] leading-relaxed font-normal tracking-[-0.01em] [word-spacing:normal]"
		>
			{#each project.details as detail}
				<li>{detail}</li>
			{/each}
		</ul>
	</div>
{/if}
<div class="flex flex-wrap items-center gap-6">
	{#if notePost}
		<a
			class="text-teal group inline-flex w-fit items-center gap-2 font-medium"
			href="/notes/{notePost.id}"
		>
			<span class="underline underline-offset-4">Read technical breakdown</span>
			<span aria-hidden="true" class="group-hover:translate-x-1 motion-safe:transition-transform"
				>→</span
			>
		</a>
	{/if}
	{#if !project.link.startsWith('https://pxr0.pages.dev/?project=')}
		<a
			class="text-rust w-fit underline underline-offset-4"
			href={project.link}
			target="_blank"
			rel="noopener noreferrer"
		>
			{project.link.startsWith('https://github.com/') ? 'View on GitHub' : 'Visit project'} ↗
		</a>
	{/if}
</div>
