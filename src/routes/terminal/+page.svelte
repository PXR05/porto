<script lang="ts">
	import { cmdHistory, duration, skip } from './stores';
	import * as HoverCard from '#lib/components/ui/hover-card/index.js';
	import { highlight } from '#lib/highlight.ts';
	import 'highlight.js/styles/atom-one-dark.min.css';
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import Header from './Header.svelte';
	import { contacts, flatSkills, projects as pr, profile } from '#lib/data.ts';
	import { beforeNavigate } from '$app/navigation';

	type LinkItem = {
		link: string;
		content: string;
		hover?: string;
		external: boolean;
	};

	type Section =
		| { cmd: string; type: 'text'; content: string }
		| { cmd: string; type: 'links'; content: LinkItem[] }
		| { cmd: string; type: 'list'; content: string[] };

	const allProjects = Object.entries(pr).map(([key, value]) => ({
		key,
		archived: Boolean(value.archived),
		link: key === 'others' ? value.link : `/terminal/projects/${key}`,
		content: value.title,
		hover:
			"<div class='flex flex-col gap-4'>" +
			"<a class='w-full flex items-center gap-4' href='/terminal/projects/" +
			key +
			"'>" +
			"<img src='/assets/" +
			key +
			"_logo.webp' alt='banner' class='border-2 border-primary object-cover w-10 h-10' />" +
			"<h3 class='text-xl font-medium font-term_mono text-primary'>" +
			value.title +
			'</h3>' +
			'</a>' +
			'<p>' +
			value.content +
			'</p>' +
			'</div>'
	}));

	const archivedCount = allProjects.filter((p) => p.archived).length;
	const projects = [
		...allProjects.filter((p) => !p.archived),
		...(archivedCount > 0
			? [
					{
						key: 'archived',
						archived: false,
						link: '/terminal/projects?archived=true',
						content: `archived/ (${archivedCount})`,
						hover:
							"<div class='flex flex-col gap-2'><p>View archived projects.</p></div>"
					}
				]
			: [])
	];

	let sections = $state<Section[]>([
		{ cmd: 'cat name.txt', type: 'text', content: profile.name },
		{
			cmd: 'cat location.txt',
			type: 'text',
			content: profile.location
		},
		{ cmd: 'cat intro.txt', type: 'text', content: profile.intro },
		{
			cmd: "grep -E 'email|x|linkedin' socials.txt",
			type: 'links',
			content: Object.values(contacts).map((contact) => ({
				link: contact.type === 'email' ? `mailto:${contact.value}` : contact.value,
				content: contact.label,
				external: contact.type === 'url'
			}))
		},
		{
			cmd: 'sort -k 2 skillset.txt',
			type: 'list',
			content: flatSkills
		},
		{
			cmd: 'ls <a>projects</a>',
			type: 'links',
			content: projects.map((p) => ({
				...p,
				external: false
			}))
		}
	]);

	let show = $state(false);
	let done = $state(false);
	let container = $state<HTMLDivElement>();

	function scrollBottom(instant = false) {
		if (container) {
			container.scrollTo({
				top: container.scrollHeight,
				behavior: instant ? 'instant' : 'smooth'
			});
		}
	}

	function handleSkip() {
		show = true;
		done = true;
		if (container) {
			container.style.pointerEvents = 'auto';
			container.scrollTo({
				top: container.scrollHeight
			});
		}
	}

	function handleAnimationStart() {
		if ($skip) return;
		scrollBottom(true);
	}

	function handleAnimationEnd(i: number) {
		if (i === sections.length - 1 && !$skip && !done) {
			done = true;
			skip.set(true);
			if (container) {
				container.style.pointerEvents = 'auto';
			}
		}
	}

	$effect(() => {
		if ($skip) {
			handleSkip();
		}
	});

	onMount(() => {
		setTimeout(() => {
			show = true;
		}, $duration * 1.5);

		const history: Section[] = $cmdHistory.map((h): Section => ({
			cmd: 'view ' + h,
			type: 'text',
			// @ts-ignore
			content: allProjects.some((c) => c.content.toLowerCase() === h.toLowerCase())
				? `Opening project ${h}...`
				: `view: ${h}: No such project found.`
		}));
		if (history.length > 0) {
			skip.set(true);
			done = true;
			sections = sections.concat(history);
			setTimeout(() => {
				scrollBottom(true);
			}, 0);
		}
	});

	let hoverEnabled = $state(true);

	beforeNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		hoverEnabled = false;
		if (!$skip && !done) {
			skip.set(true);
			done = true;
			if (container) {
				container.style.pointerEvents = 'auto';
			}
		}
	});
</script>

<svelte:head>
	<title>PXR</title>
</svelte:head>

<Header>PXR</Header>
<div
	bind:this={container}
	style="pointer-events: none;"
	class="custom-scroll flex h-full flex-col gap-8 overflow-scroll p-4"
>
	{#if show}
		{#each sections as section, i}
			<h2
				class="flex flex-wrap items-center justify-between text-lg font-medium text-white"
				style={$skip
					? ''
					: `height: 0; opacity: 0; animation: snap-in ${$duration / 2}ms ${i * $duration * 2.5}ms forwards;`}
			>
				<span class="cmd flex flex-wrap items-center"
					>> {@html highlight(section.cmd).join('')}</span
				>
			</h2>

			<div
				onanimationstart={handleAnimationStart}
				onanimationend={() => handleAnimationEnd(i)}
				class="mx-5 {i === sections.length - 1 && 'mb-8'}"
				style={$skip
					? ''
					: `height: 0; opacity: 0; animation: snap-in ${$duration / 2}ms ${
							i * $duration * 2.5 + $duration / 2
						}ms forwards;`}
			>
				{#if section.type === 'text'}
					<p class="text-muted-foreground text-lg">
						"<span class="text-foreground">{@html section.content}</span>"
					</p>
				{/if}
				{#if section.type === 'links'}
					<div class="text-muted-foreground flex flex-wrap items-center">
						[
						{#each section.content as link, i}
							{@const l = link as {
								link: string;
								content: string;
								hover?: string;
								external: boolean;
							}}
							<HoverCard.Root openDelay={150} closeDelay={50}>
								<p>
									"

									<a href={l.link} class="text-lg" target={l.external ? '_blank' : undefined}
										><HoverCard.Trigger class="">{l.content}</HoverCard.Trigger></a
									>

									"{#if i !== section.content.length - 1}
										,
									{/if}
								</p>
								{#if l.hover && hoverEnabled}
									<HoverCard.Content
										class="border-primary bg-background font-term_sans mt-0 rounded-none border-2 p-4"
									>
										{@html l.hover}
									</HoverCard.Content>
								{/if}
							</HoverCard.Root>
						{/each}
						]
					</div>
				{/if}
				{#if section.type === 'list'}
					<div class="text-muted-foreground flex flex-wrap items-center">
						[
						{#each section.content as item, i}
							<p class="text-lg">
								"
								<span class="text-foreground">{item}</span>
								"{i !== section.content.length - 1 ? ',' : ''}
							</p>
						{/each}
						]
					</div>
				{/if}
			</div>
		{/each}
	{/if}
</div>
{#if !$skip && !done}
	<button
		out:slide={{
			axis: 'y',
			duration: $duration / 4
		}}
		class="bg-primary text-primary-foreground absolute bottom-0 grid w-full place-items-center p-2 text-xl font-medium transition-all hover:opacity-75"
		onclick={() => skip.set(true)}
	>
		<span class="scale-x-150"> ▼ </span>
	</button>
{/if}
