<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		contacts,
		education,
		profile,
		professionalExperiences,
		projects,
		skills,
		whatsappContact
	} from '#lib/data.ts';
	import { Briefcase, Download, Folder } from '@lucide/svelte';
	import { fade } from 'svelte/transition';

	const defaultDetailed = page.url.searchParams.get('detailed') !== 'false';
	let showExperienceDetails = $state(
		page.url.searchParams.has('exp')
			? page.url.searchParams.get('exp') !== 'false'
			: defaultDetailed
	);
	let showProjectDetails = $state(page.url.searchParams.get('projects') === 'true');

	const highlightedProjects = Object.values(projects).filter(
		(project) => project.highlight && !project.archived
	);
	const detailedProjects = Object.values(projects).filter(
		(project) => (project.highlight || project.substantial) && !project.archived
	);
	let visibleProjects = $derived(showProjectDetails ? detailedProjects : highlightedProjects);

	const githubProfile = 'https://github.com/PXR05';
	const stripUrlPrefix = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

	const contactItems = [
		{
			text: profile.location,
			href: undefined,
			external: false
		},
		{
			text: whatsappContact.username ?? whatsappContact.value,
			href: whatsappContact.value,
			external: true
		},
		{
			text: contacts.Email.value,
			href: `mailto:${contacts.Email.value}`,
			external: false
		},
		{
			text: stripUrlPrefix(contacts.LinkedIn.value),
			href: contacts.LinkedIn.value,
			external: true
		},
		{
			text: stripUrlPrefix(githubProfile),
			href: githubProfile,
			external: true
		}
	];
</script>

<svelte:head>
	<title>{profile.name} {profile.surname} - Resume</title>
</svelte:head>

<main
	in:fade={{
		delay: 150,
		duration: 200
	}}
	class="bg-background text-foreground mx-auto max-w-3xl space-y-3 font-sans text-[13px] leading-snug font-normal select-text not-print:px-6 not-print:py-5 print:max-w-none print:space-y-2 print:text-[9.5pt] print:leading-[1.25]"
>
	<!-- Header -->
	<header>
		<div class="flex items-start justify-between gap-4">
			<div class="flex-1">
				<div class="flex flex-wrap items-baseline gap-x-2">
					<h1 class="text-xl font-bold tracking-tight print:text-[15pt]">
						{profile.name}
						{profile.surname}
					</h1>
					<p class="text-muted-foreground print:text-foreground text-xs font-medium">
						{profile.title}
					</p>
				</div>
				<p class="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
					{#each contactItems as item, i}
						{#if item.href}
							<a
								href={item.href}
								target={item.external ? '_blank' : undefined}
								rel={item.external ? 'noopener noreferrer' : undefined}
								class="underline-offset-2 hover:underline"
							>
								{item.text}
							</a>
						{:else}
							<span>{item.text}</span>
						{/if}
						{#if i !== contactItems.length - 1}
							<span aria-hidden="true">|</span>
						{/if}
					{/each}
				</p>
			</div>
			<div class="flex shrink-0 items-center gap-2 print:hidden">
				<Button
					onclick={() => (showExperienceDetails = !showExperienceDetails)}
					variant={showExperienceDetails ? 'default' : 'outline'}
					size="sm"
					class="h-9 px-2.5 text-xs"
					aria-pressed={showExperienceDetails}
					aria-label="Toggle experience details"
					title="Toggle experience details"
				>
					<Briefcase class="size-3.5" aria-hidden="true" />
					Exp
				</Button>
				<Button
					onclick={() => (showProjectDetails = !showProjectDetails)}
					variant={showProjectDetails ? 'default' : 'outline'}
					size="sm"
					class="h-9 px-2.5 text-xs"
					aria-pressed={showProjectDetails}
					aria-label="Toggle project details"
					title="Toggle project details"
				>
					<Folder class="size-3.5" aria-hidden="true" />
					Projects
				</Button>
				<Button
					onclick={() => window.print()}
					variant="outline"
					size="icon"
					aria-label="Print or download CV"
					title="Print or download CV"
				>
					<Download aria-hidden="true" />
				</Button>
			</div>
		</div>
	</header>

	<!-- Summary -->
	<section aria-labelledby="summary-heading">
		<h2
			id="summary-heading"
			class="border-foreground/80 mb-1.5 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-1 print:break-after-avoid print:text-[9.5pt]"
		>
			Summary
		</h2>
		<p>{profile.intro}</p>
	</section>

	<!-- Experience -->
	<section aria-labelledby="experience-heading">
		<h2
			id="experience-heading"
			class="border-foreground/80 mb-1.5 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-1 print:break-after-avoid print:text-[9.5pt]"
		>
			Experience
		</h2>
		<div class="space-y-2.5 print:space-y-1.5">
			{#each professionalExperiences as experience}
				<article class="print:break-inside-avoid">
					<div class="flex items-baseline justify-between gap-3">
						<div class="flex flex-wrap items-baseline gap-x-1.5">
							<h3 class="font-bold">{experience.title}</h3>
							<span aria-hidden="true">|</span>
							<a
								href={experience.link}
								target="_blank"
								rel="noopener noreferrer"
								class="font-medium underline-offset-2 hover:underline"
							>
								{experience.company}
							</a>
						</div>
						<span class="shrink-0 text-xs font-medium whitespace-nowrap">
							{experience.period}
						</span>
					</div>
					{#if showExperienceDetails && experience.details?.length}
						<ul class="mt-0.5 list-disc space-y-0.5 pl-4">
							{#each experience.details as detail}
								<li>{detail}</li>
							{/each}
						</ul>
					{:else}
						<p class="mt-0.5">{@html experience.content}</p>
					{/if}
					{#if experience.relatedProject}
						<p class="mt-0.5 text-xs">
							<span class="font-semibold">Related Project:</span>
							{experience.relatedProject}
						</p>
					{/if}
				</article>
			{/each}
		</div>
	</section>

	<!-- Education -->
	<section aria-labelledby="education-heading">
		<h2
			id="education-heading"
			class="border-foreground/80 mb-1.5 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-1 print:break-after-avoid print:text-[9.5pt]"
		>
			Education
		</h2>
		<div class="space-y-1.5">
			{#each education as item}
				<article class="print:break-inside-avoid">
					<div class="flex items-baseline justify-between gap-3">
						<div class="flex flex-wrap items-baseline gap-x-1.5">
							<h3 class="font-bold">{item.degree} in {item.major}</h3>
							<span aria-hidden="true">|</span>
							<span>{item.institution}</span>
						</div>
						<span class="shrink-0 text-xs font-medium whitespace-nowrap">{item.period}</span>
					</div>
					<p class="text-xs">GPA: {item.grade} | Focus: {item.focus}</p>
				</article>
			{/each}
		</div>
	</section>

	<!-- Projects -->
	<section aria-labelledby="projects-heading">
		<h2
			id="projects-heading"
			class="border-foreground/80 mb-1.5 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-1 print:break-after-avoid print:text-[9.5pt]"
		>
			Projects
		</h2>
		<div class="space-y-2 print:space-y-1.5">
			{#each visibleProjects as project}
				<article class="print:break-inside-avoid">
					<div class="flex flex-wrap items-baseline justify-between gap-x-2">
						<h3 class="font-bold">
							<a
								href={project.link}
								target="_blank"
								rel="noopener noreferrer"
								class="underline-offset-2 hover:underline"
							>
								{project.title}
							</a>
						</h3>
						{#if project.tags.length}
							<span class="text-muted-foreground print:text-foreground text-xs">
								{project.tags.join(', ')}
							</span>
						{/if}
					</div>
					{#if showProjectDetails && project.details?.length}
						<ul class="mt-0.5 list-disc space-y-0.5 pl-4">
							{#each project.details as detail}
								<li>{detail}</li>
							{/each}
						</ul>
					{:else}
						<p class="mt-0.5">{project.content}</p>
					{/if}
				</article>
			{/each}
		</div>
	</section>

	<!-- Technical Skills -->
	<section aria-labelledby="skills-heading" class="print:break-inside-avoid">
		<h2
			id="skills-heading"
			class="border-foreground/80 mb-1.5 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-1 print:break-after-avoid print:text-[9.5pt]"
		>
			Technical Skills
		</h2>
		<div class="space-y-0.5">
			{#each Object.entries(skills) as [category, categorySkills]}
				<p>
					<span class="font-semibold">{category}:</span>
					{categorySkills.join(', ')}
				</p>
			{/each}
		</div>
	</section>
</main>

<style>
	@page {
		margin: 0.35in 0.45in;
		size: auto;
	}

	@media print {
		:global(:root) {
			font-size: 100% !important;
		}
	}
</style>
