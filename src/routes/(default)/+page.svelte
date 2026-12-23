<script lang="ts">
	import { profile } from '#lib/data.ts';
	import PageTitle from './PageTitle.svelte';
</script>

<PageTitle text={profile.name + ' ' + profile.surname} />
<p class="text-rust hover:font-term_mono w-fit text-lg font-medium hover:tracking-[-0.0865em]">
	{profile.title}
</p>
<p class="max-w-prose leading-relaxed">
	I'm a full-stack software engineer building web applications, backend services, and mobile
	products, from
	<span class="text-mustard hover:font-term_mono font-medium hover:tracking-[-0.0865em]"
		>interface</span
	>
	to
	<span class="text-teal hover:font-term_mono font-medium hover:tracking-[-0.0865em]"
		>infrastructure</span
	>.
</p>
<p class="max-w-prose leading-relaxed">
	I work with a range of technologies, including SvelteKit, TypeScript, Python, and Laravel.
	I also deploy and run production workloads using Docker and Linux.
</p>
<div class="flex flex-wrap items-center gap-6">
	<a href="/projects" class="text-rust group inline-flex w-fit items-center gap-2 font-medium">
		<span class="underline underline-offset-4">View projects</span>
		<span aria-hidden="true" class="group-hover:translate-x-1 motion-safe:transition-transform"
			>→</span
		>
	</a>
	<a href="/notes" class="text-teal group inline-flex w-fit items-center gap-2 font-medium">
		<span class="underline underline-offset-4">Read notes</span>
		<span aria-hidden="true" class="group-hover:translate-x-1 motion-safe:transition-transform"
			>→</span
		>
	</a>
</div>
