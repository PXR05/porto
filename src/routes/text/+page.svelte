<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		contacts,
		cvTracks,
		education,
		profile,
		professionalExperiences,
		projects,
		whatsappContact,
		type CvProjectItem,
		type CvTrackId
	} from '#lib/data.ts';
	import { Briefcase, Download, Folder, SlidersHorizontal } from '@lucide/svelte';
	import { fade } from 'svelte/transition';

	const initialTrackParam = page.url.searchParams.get('track');
	let track = $state<CvTrackId>(initialTrackParam === 'ai-ml' ? 'ai-ml' : 'fullstack');

	const defaultDetailed = page.url.searchParams.get('detailed') !== 'false';
	let showExperienceDetails = $state(
		page.url.searchParams.has('exp')
			? page.url.searchParams.get('exp') !== 'false'
			: defaultDetailed
	);
	let showProjectDetails = $state(page.url.searchParams.get('projects') === 'true');

	const hiddenCvProjects = new Set(['yorishiro']);

	const highlightedProjects: CvProjectItem[] = Object.entries(projects)
		.filter(([id, project]) => !hiddenCvProjects.has(id) && project.highlight && !project.archived)
		.map(([, project]) => project);

	const detailedProjects: CvProjectItem[] = Object.entries(projects)
		.filter(
			([id, project]) =>
				!hiddenCvProjects.has(id) && (project.highlight || project.substantial) && !project.archived
		)
		.map(([, project]) => project);

	let activeTrack = $derived(cvTracks[track]);

	let orderedExperiences = $derived(
		professionalExperiences.map((exp) => {
			if (!activeTrack.prioritizeAiExperience || !exp.details || exp.company !== 'Siteseeker.id') {
				return exp;
			}
			if (exp.title !== 'Software Developer') {
				return exp;
			}
			// Prioritize FastAPI microservice & LLM pipeline bullets on AI/ML track
			const aiFirst = [...exp.details.slice(2), ...exp.details.slice(0, 2)];
			return { ...exp, details: aiFirst };
		})
	);

	let visibleProjects = $derived.by(() => {
		const base = showProjectDetails ? detailedProjects : highlightedProjects;
		const extras = activeTrack.extraProjects ?? [];
		if (!extras.length) return base;
		// Keep 4 compact entries in default (non-expanded) view so the 1-page budget stays intact
		const combined = [...extras, ...base];
		return showProjectDetails ? combined : combined.slice(0, 4);
	});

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
	class="bg-background text-foreground mx-auto max-w-3xl space-y-2.5 font-sans text-[13px] leading-snug font-normal select-text not-print:px-6 not-print:py-5 print:max-w-none print:space-y-1.5 print:text-[8.75pt] print:leading-[1.22]"
>
	<!-- Screen-only controls -->
	<nav
		aria-label="Resume controls"
		class="flex flex-wrap items-center justify-end gap-2 print:hidden"
	>
		<Button
			onclick={() => (track = track === 'fullstack' ? 'ai-ml' : 'fullstack')}
			variant={track === 'ai-ml' ? 'default' : 'outline'}
			size="sm"
			class="h-8 px-2.5 text-xs"
			aria-pressed={track === 'ai-ml'}
			aria-label="Switch CV track between Full-Stack and AI/ML"
			title="Switch CV track"
		>
			<SlidersHorizontal class="size-3.5" aria-hidden="true" />
			Track: {activeTrack.label}
		</Button>
		<Button
			onclick={() => (showExperienceDetails = !showExperienceDetails)}
			variant={showExperienceDetails ? 'default' : 'outline'}
			size="sm"
			class="h-8 px-2.5 text-xs"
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
			class="h-8 px-2.5 text-xs"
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
			class="size-8"
			aria-label="Print or download CV"
			title="Print or download CV"
		>
			<Download class="size-3.5" aria-hidden="true" />
		</Button>
	</nav>

	<!-- Header -->
	<header class="space-y-0.5">
		<h1 class="text-xl font-bold tracking-tight print:text-[14pt]">
			{profile.name}
			{profile.surname}
			<span
				class="text-muted-foreground print:text-foreground text-xs font-medium print:text-[9.5pt]"
			>
				| {profile.title}
			</span>
		</h1>
		<p class="text-xs leading-snug print:text-[8.5pt]">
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
				{#if i !== contactItems.length - 1}{' | '}{/if}
			{/each}
		</p>
	</header>

	<!-- Summary -->
	<section aria-labelledby="summary-heading">
		<h2
			id="summary-heading"
			class="border-foreground/80 mb-1 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-0.5 print:break-after-avoid print:text-[9pt]"
		>
			Summary
		</h2>
		<p>{activeTrack.summary}</p>
	</section>

	<!-- Experience -->
	<section aria-labelledby="experience-heading">
		<h2
			id="experience-heading"
			class="border-foreground/80 mb-1 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-0.5 print:break-after-avoid print:text-[9pt]"
		>
			Experience
		</h2>
		<div class="space-y-2 print:space-y-1.5">
			{#each orderedExperiences as experience}
				<article class="print:break-inside-avoid">
					<h3 class="font-bold">
						{experience.title} |
						<a
							href={experience.link}
							target="_blank"
							rel="noopener noreferrer"
							class="font-medium underline-offset-2 hover:underline"
						>
							{experience.company}
						</a>
					</h3>
					<p
						class="text-muted-foreground print:text-foreground text-xs font-medium print:text-[8.25pt]"
					>
						{experience.period}
					</p>
					{#if showExperienceDetails && experience.details?.length}
						<ul class="mt-0.5 list-none space-y-0.5 pl-0">
							{#each experience.details as detail}
								<li class="pl-3 -indent-3">• {detail}</li>
							{/each}
						</ul>
					{:else}
						<p class="mt-0.5">{experience.content}</p>
					{/if}
					{#if experience.relatedProject}
						<p class="mt-0.5 text-xs print:text-[8.25pt]">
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
			class="border-foreground/80 mb-1 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-0.5 print:break-after-avoid print:text-[9pt]"
		>
			Education
		</h2>
		<div class="space-y-1.5 print:space-y-1">
			{#each education as item}
				<article class="print:break-inside-avoid">
					<h3 class="font-bold">
						{item.degree} in {item.major} |
						<span class="font-normal">{item.institution}</span>
					</h3>
					<p
						class="text-muted-foreground print:text-foreground text-xs font-medium print:text-[8.25pt]"
					>
						{item.period}
					</p>
					<p class="text-xs print:text-[8.25pt]">GPA: {item.grade} | Focus: {item.focus}</p>
				</article>
			{/each}
		</div>
	</section>

	<!-- Projects -->
	<section aria-labelledby="projects-heading">
		<h2
			id="projects-heading"
			class="border-foreground/80 mb-1 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-0.5 print:break-after-avoid print:text-[9pt]"
		>
			Projects
		</h2>
		<div class="space-y-1.5 print:space-y-1">
			{#each visibleProjects as project}
				<article class="print:break-inside-avoid">
					<h3 class="font-bold">
						{#if project.link}
							<a
								href={project.link}
								target="_blank"
								rel="noopener noreferrer"
								class="underline-offset-2 hover:underline"
							>
								{project.title}
							</a>
						{:else}
							<span>{project.title}</span>
						{/if}
						{#if project.tags.length}
							<span
								class="text-muted-foreground print:text-foreground text-xs font-normal print:text-[8.25pt]"
							>
								{' | '}{project.tags.join(', ')}
							</span>
						{/if}
					</h3>
					{#if showProjectDetails && project.details?.length}
						<ul class="mt-0.5 list-none space-y-0.5 pl-0">
							{#each project.details as detail}
								<li class="pl-3 -indent-3">• {detail}</li>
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
			class="border-foreground/80 mb-1 border-b pb-0.5 text-xs font-bold tracking-wider uppercase print:mb-0.5 print:break-after-avoid print:text-[9pt]"
		>
			Technical Skills
		</h2>
		<div class="space-y-0.5">
			{#each Object.entries(activeTrack.skills) as [category, categorySkills]}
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
