<script lang="ts">
	import Carousel from '#lib/components/Carousel.svelte';
	import PageTitle from '../../PageTitle.svelte';
	import type { PageProps } from './$types';

	const { data, params }: PageProps = $props();

	const project = $derived(data.project);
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
<p class="leading-relaxed">{project.content}</p>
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
	<h2 class="text-rust text-lg font-medium">What I built</h2>
	<ul class="marker:text-mustard list-disc space-y-3 pl-5 leading-relaxed">
		{#each project.details as detail}
			<li>{detail}</li>
		{/each}
	</ul>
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
