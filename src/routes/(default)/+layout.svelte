<script lang="ts">
	import { contacts } from '#lib/data.ts';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	let { children } = $props();

	const isSubpage = $derived(
		page.url.pathname.startsWith('/notes') || page.url.pathname.startsWith('/projects')
	);

	let mainEl = $state<HTMLElement | null>(null);
	let homeContentRem = $state<number | null>(null);
	let measuredCompact = $state<boolean | null>(null);
	let isCompact = $state(false);

	function updateCompact() {
		isCompact = window.innerWidth <= 768;
	}

	function measureHome() {
		if (isSubpage || !mainEl) return;
		const first = mainEl.querySelector('h1');
		const last = mainEl.querySelector('footer');
		if (first && last) {
			const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
			homeContentRem =
				Math.round(((last.getBoundingClientRect().bottom - first.getBoundingClientRect().top) / rootFontSize) * 100) /
				100;
			measuredCompact = isCompact;
		}
	}

	$effect(() => {
		updateCompact();
		const onResize = () => {
			updateCompact();
			measureHome();
		};
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	});

	$effect(() => {
		if (isSubpage || !mainEl) return;
		measureHome();
	});

	const homeContentH = $derived(
		homeContentRem !== null && measuredCompact === isCompact ? `${homeContentRem}rem` : undefined
	);

	onNavigate(({ from, to, complete }) => {
		if (
			!document.startViewTransition ||
			prefersReducedMotion.current ||
			!from ||
			!to?.route.id?.match(/^\/\(default\)(?:\/|$)/) ||
			from.url.pathname === to.url.pathname
		)
			return;
		return new Promise<void>((resolve) => {
			const root = document.documentElement;
			root.style.setProperty(
				'--page-shift',
				from.url.pathname.startsWith(to.url.pathname) ? '-18px' : '18px'
			);
			const transition = document.startViewTransition(async () => {
				resolve();
				await complete;
			});
			transition.finished.finally(() => root.style.removeProperty('--page-shift'));
		});
	});
</script>

<div class="@container w-full">
	<main
		bind:this={mainEl}
		style:--home-content-h={homeContentH}
		in:fade={{ duration: prefersReducedMotion.current ? 0 : 200 }}
		class="font-term_sans mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 tracking-tighter select-text [word-spacing:-0.2em] {isSubpage
			? 'justify-start pt-[max(2rem,calc((100dvh-var(--home-content-h,28rem)-4rem)/2-2rem))] pb-12 md:pt-[max(2rem,calc((100dvh-var(--home-content-h,26rem))/2-2rem))]'
			: 'justify-center py-4 max-md:pb-20'}"
	>
		{@render children()}
		<div aria-hidden="true" class="{isSubpage ? 'mt-6' : 'mt-2'} flex h-1.5 w-full">
			<div class="bg-rust flex-1"></div>
			<div class="bg-mustard flex-1"></div>
			<div class="bg-teal flex-1"></div>
		</div>

		<footer class="border-border mt-2 flex flex-wrap gap-x-6 gap-y-1">
			{#each [{ label: 'GitHub', value: 'https://github.com/PXR05', type: 'url' }, ...Object.values(contacts)] as contact}
				<a
					href={contact.type === 'email' ? `mailto:${contact.value}` : contact.value}
					target={contact.type === 'url' ? '_blank' : undefined}
					rel={contact.type === 'url' ? 'noopener noreferrer' : undefined}
					class="hover:text-primary underline-offset-4 transition-colors hover:underline"
				>
					{contact.label}
				</a>
			{/each}
		</footer>
	</main>
</div>

<style>
	main {
		view-transition-name: portfolio;
	}
	@media (hover: hover) {
		main :global(:is(a, button):hover) {
			font-family: var(--term_mono);
			letter-spacing: -0.0865em;
		}
	}
	:global(::view-transition-old(portfolio)) {
		animation: 100ms ease-in both portfolio-out;
	}
	:global(::view-transition-new(portfolio)) {
		animation: 170ms ease-out 60ms both portfolio-in;
	}
	@keyframes -global-portfolio-out {
		to {
			opacity: 0;
			transform: translateX(calc(-1 * var(--page-shift)));
		}
	}
	@keyframes -global-portfolio-in {
		from {
			opacity: 0;
			transform: translateX(var(--page-shift));
		}
	}
</style>
