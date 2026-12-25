<script lang="ts">
	import { page } from '$app/state';
	import Header from '../Header.svelte';
	import { projects } from '#lib/data.ts';

	const visibleEntries = Object.entries(projects).filter(([, value]) => !value.archived);
	const archivedEntries = Object.entries(projects).filter(([, value]) => Boolean(value.archived));

	let showArchived = $state(page.url.searchParams.get('archived') === 'true');
</script>

<svelte:head>
	<title>PXR/Projects</title>
</svelte:head>

<Header>
	<span> PXR/ </span>
	<span class="font-semibold underline"> Projects </span>
</Header>
<div class="m-auto flex h-fit w-fit max-w-full flex-col justify-center gap-4 px-5 pt-6 pb-14 sm:px-8">
	<h2 class="text-xl">
		You're not supposed to be here. <br /> You're probably looking for one of these:
	</h2>
	<div class="grid gap-2">
		{#each visibleEntries as [key, value] (key)}
			<div>
				+
				<a
					href={key === 'others' ? value.link : `/terminal/projects/${key}`}
					class="text-primary text-lg font-semibold"
				>
					{value.title}
				</a>
			</div>
		{/each}
	</div>
	{#if archivedEntries.length > 0}
		<div class="grid gap-2 pt-1">
			<button
				type="button"
				onclick={() => (showArchived = !showArchived)}
				class="text-muted-foreground hover:text-primary w-fit cursor-pointer text-left text-base underline underline-offset-4"
			>
				{showArchived
					? `- Hide archived (${archivedEntries.length})`
					: `+ Show archived (${archivedEntries.length})`}
			</button>
			{#if showArchived}
				<div class="grid gap-2 pl-4">
					{#each archivedEntries as [key, value] (key)}
						<div>
							+
							<a
								href="/terminal/projects/{key}"
								class="text-primary text-lg font-semibold"
							>
								{value.title}
							</a>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
	<p class="text-lg">
		Or you can go back to the <a class="underline hover:no-underline" href="/terminal">home page</a
		>.
	</p>
</div>
