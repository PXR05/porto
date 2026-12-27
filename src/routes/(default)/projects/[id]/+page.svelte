<script lang="ts">
	import Carousel from '#lib/components/Carousel.svelte';
	import { projects } from '#lib/data.ts';
	import { noteByProjectId } from '#lib/notes/index.ts';
	import PageTitle from '../../PageTitle.svelte';
	import type { PageProps } from './$types';

	const { data, params }: PageProps = $props();

	const project = $derived(data.project);
	const notePost = $derived(noteByProjectId.get(params.id) ?? null);
	const supersedesProject = $derived(
		project.supersedes ? projects[project.supersedes] ?? null : null
	);
	const supersededByProject = $derived(
		project.supersededBy ? projects[project.supersededBy] ?? null : null
	);
</script>

<svelte:head>
	<title>{project.title} | PXR</title>
	<meta name="description" content={project.content} />
</svelte:head>
<div class="flex flex-col gap-2">
	<a
		href={project.archived ? '/projects/archive' : '/projects'}
		class="text-rust w-fit underline underline-offset-4"
	>
		{project.archived ? '← Archived projects' : '← Projects'}
	</a>
	<div>
		<PageTitle text={project.title} />
		<p class="text-teal mt-2 text-sm">
			{project.tags.join(' · ')}{#if project.archived} · Archived{/if}
		</p>
		{#if supersedesProject && project.supersedes}
			<p class="font-term_sans text-muted-foreground mt-2 text-xs tracking-normal [word-spacing:normal]">
				Built as the generalized successor to
				<a
					href="/projects/{project.supersedes}"
					class="text-rust underline underline-offset-4"
				>
					{supersedesProject.title}
				</a>.
			</p>
		{:else if supersededByProject && project.supersededBy}
			<p class="font-term_sans text-muted-foreground mt-2 text-xs tracking-normal [word-spacing:normal]">
				Succeeded by
				<a
					href="/projects/{project.supersededBy}"
					class="text-teal underline underline-offset-4"
				>
					{supersededByProject.title}
				</a>, a more general and customizable version.
			</p>
		{/if}
	</div>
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
	{#if !project.link.startsWith('https://pxr0.pages.dev/?project=') || !project.link.startsWith('https://pxr0.dev/?project=')}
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
