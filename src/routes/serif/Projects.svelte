<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { projects } from '#lib/data.ts';
	import ProjectView from './ProjectView.svelte';
	import { blur, fly } from 'svelte/transition';
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	let {
		inview
	}: {
		inview: boolean;
	} = $props();

	let selectedProject = $state<(typeof projects)[string]>();
	let open = $state(false);
	let showArchived = $state(false);

	const visibleProjectEntries = Object.entries(projects).filter(([, project]) => !project.archived);
	const archivedProjectEntries = Object.entries(projects).filter(([, project]) =>
		Boolean(project.archived)
	);
	const displayedEntries = $derived(showArchived ? archivedProjectEntries : visibleProjectEntries);

	$effect(() => {
		if (browser) {
			const projectKey = page.url.searchParams.get('project');
			if (projectKey && projects[projectKey]) {
				selectedProject = projects[projectKey];
				open = true;
			} else {
				open = false;
				selectedProject = undefined;
			}
		}
	});

	$effect(() => {
		if (browser && !open && page.url.searchParams.has('project')) {
			const url = new URL(page.url.href);
			url.searchParams.delete('project');
			goto(url, { reset: false });
		}
	});

	function openProject(key: string) {
		if (browser) {
			const url = new URL(page.url.href);
			url.searchParams.set('project', key);
			goto(url, { reset: false });
		}
	}
</script>

<div class="col-[1/1] row-[1/1] flex w-full max-w-screen-xl flex-col gap-8 md:gap-16">
	{#if inview}
		<h1
			in:fly={{ delay: 250, duration: 300, y: 50 }}
			class="font-serif text-4xl break-words sm:text-5xl md:text-6xl"
		>
			here are some of my <span class="text-primary"> projects </span>
		</h1>
	{/if}
	<div class="bg-foreground grid grid-cols-2 gap-px rounded-lg p-px">
		{#each displayedEntries as [key, project], i (key)}
			<button
				class="group bg-background flex h-24 items-center rounded-[calc(var(--radius)-1px)] px-6 transition-all max-sm:flex-col-reverse sm:justify-between sm:gap-4 md:h-28 md:px-10"
				onclick={() => {
					if (key === 'others') {
						window.open(project.link, '_blank');
						return;
					}
					openProject(key);
				}}
			>
				{#if inview}
					<h2
						in:blur={{
							delay: 500 + 100 * i,
							duration: 300
						}}
						class="md:group-hover:border-primary grid gap-1 border-transparent text-left font-serif text-2xl transition-all max-sm:py-1 sm:border-b-4 md:text-4xl md:group-hover:pb-1"
					>
						{project.title}
						<p
							class="line-clamp-2 max-h-0 text-xs transition-all max-sm:hidden md:text-sm md:group-hover:max-h-10"
						>
							{project.content}
						</p>
					</h2>
					<img
						in:blur={{
							delay: 750 + 100 * i,
							duration: 300
						}}
						class="aspect-square size-10 rounded md:size-12"
						src="/assets/{key}_logo.webp"
						alt={project.title}
					/>
				{/if}
			</button>
		{/each}
	</div>
	{#if archivedProjectEntries.length > 0}
		<div class="mt-2 flex justify-end">
			<button
				type="button"
				onclick={() => (showArchived = !showArchived)}
				class="text-muted-foreground/70 hover:text-primary cursor-pointer text-xs underline underline-offset-4 transition-colors"
			>
				{showArchived ? '← back to projects' : `archived (${archivedProjectEntries.length})`}
			</button>
		</div>
	{/if}
</div>

<Dialog.Root bind:open>
	<Dialog.Content class="h-[100dvh] w-screen max-w-full items-end rounded-none p-0">
		{#if selectedProject}
			<ProjectView {selectedProject} />
		{/if}
	</Dialog.Content>
</Dialog.Root>
