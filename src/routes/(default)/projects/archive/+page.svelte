<script lang="ts">
	import { archivedProjects } from '#lib/data.ts';
	import PageTitle from '../../PageTitle.svelte';
</script>

<svelte:head><title>Archived Projects | PXR</title></svelte:head>
<div class="flex flex-col gap-2">
	<a href="/projects" class="text-rust w-fit underline underline-offset-4">← Projects</a>
	<PageTitle text="Archived" />
</div>
<ul class="divide-border divide-y">
	{#each archivedProjects as [key, project] (key)}
		<li>
			<a href="/projects/{key}" class="group flex items-center justify-between gap-4 py-3">
				<span>
					<span class="group-hover:text-rust text-xl font-medium">{project.title}</span>
					<span class="text-muted-foreground font-term_sans block text-sm tracking-tighter"
						>{project.tags.slice(1).join(' · ')}</span
					>
				</span>
				<span
					aria-hidden="true"
					class="text-teal text-xl group-hover:translate-x-1 motion-safe:transition-transform"
					>→</span
				>
			</a>
		</li>
	{/each}
</ul>
