<script lang="ts">
	import WidgetFrame from './WidgetFrame.svelte';

	interface OrgNode {
		id: string;
		label: string;
		role: string;
		allDivisions: boolean;
		managerId: string | null;
		x: number;
		y: number;
	}

	const NODES: OrgNode[] = [
		{ id: 'director', label: 'Director', role: 'Admin', allDivisions: true, managerId: null, x: 280, y: 38 },
		{ id: 'hr', label: 'HR Lead', role: 'HR', allDivisions: true, managerId: 'director', x: 100, y: 112 },
		{ id: 'eng', label: 'Eng Lead', role: 'Manager', allDivisions: false, managerId: 'director', x: 280, y: 112 },
		{ id: 'fin', label: 'Finance', role: 'Finance', allDivisions: false, managerId: 'director', x: 460, y: 112 },
		{ id: 'dev1', label: 'Dev 1', role: 'Employee', allDivisions: false, managerId: 'eng', x: 196, y: 186 },
		{ id: 'dev2', label: 'Dev 2', role: 'Employee', allDivisions: false, managerId: 'eng', x: 364, y: 186 },
		{ id: 'analyst', label: 'Analyst', role: 'Employee', allDivisions: false, managerId: 'fin', x: 460, y: 186 }
	];

	const byId = new Map(NODES.map((n) => [n.id, n]));

	let actorId = $state('eng');
	let allDivisionsOverride = $state<boolean | null>(null);
	let showCycle = $state(false);

	const actor = $derived(byId.get(actorId) ?? NODES[2]);
	const allDivisions = $derived(
		allDivisionsOverride !== null ? allDivisionsOverride : actor.allDivisions
	);

	function getSubtree(rootId: string): Set<string> {
		const out = new Set<string>();
		const queue = [rootId];
		while (queue.length > 0) {
			const cur = queue.shift()!;
			for (const n of NODES) {
				if (n.managerId === cur && !out.has(n.id)) {
					out.add(n.id);
					queue.push(n.id);
				}
			}
		}
		return out;
	}

	const subtree = $derived(getSubtree(actorId));

	const visibleIds = $derived.by(() => {
		if (allDivisions) return new Set(NODES.map((n) => n.id));
		return new Set([actorId, ...subtree]);
	});

	const edges = $derived(
		NODES.flatMap((n) => {
			if (!n.managerId) return [];
			const parent = byId.get(n.managerId);
			if (!parent) return [];
			const isCycleEdge = showCycle && parent.id === 'eng' && n.id === 'dev1';
			const isActive =
				!showCycle &&
				(allDivisions || ((parent.id === actorId || subtree.has(parent.id)) && subtree.has(n.id)));
			return [{ key: `${parent.id}-${n.id}`, parent, child: n, isActive, isCycleEdge }];
		})
	);

	const renderedNodes = $derived(
		NODES.map((n) => {
			const isSelf = !showCycle && n.id === actorId;
			const isVisible = !showCycle && visibleIds.has(n.id);
			const isCycleNode = showCycle && (n.id === 'eng' || n.id === 'dev1');
			return { node: n, isSelf, isVisible, isCycleNode };
		})
	);

	function selectPerson(id: string) {
		showCycle = false;
		actorId = id;
		allDivisionsOverride = null;
	}
</script>

<WidgetFrame
	caption="Click any person in the org chart to see which records they can access. Toggle allDivisions to compare company-wide access against reporting-tree scoping."
>
	<div class="border-border/55 flex items-baseline justify-between gap-4 border-b pb-3 text-xs">
		<div>
			<span class="text-muted-foreground mr-2 text-[11px]">Viewing as</span>
			<span class="font-term_mono text-foreground text-sm font-semibold">
				{actor.label}
			</span>
			<span class="text-muted-foreground ml-1 text-[11px]">({actor.role})</span>
		</div>
		<div class="font-term_mono text-sm font-semibold tabular-nums {showCycle ? 'text-rust' : 'text-teal'}">
			{#if showCycle}
				Cycle rejected
			{:else}
				{visibleIds.size} / {NODES.length} visible
			{/if}
		</div>
	</div>

	<svg
		viewBox="0 0 560 222"
		class="border-border/60 bg-background w-full border select-none"
		role="img"
		aria-label="Org chart showing reporting-tree access scope"
	>
		{#each edges as edge (edge.key)}
			<line
				x1={edge.parent.x}
				y1={edge.parent.y + 18}
				x2={edge.child.x}
				y2={edge.child.y - 18}
				stroke={edge.isCycleEdge ? 'var(--rust)' : edge.isActive ? 'var(--teal)' : 'var(--border)'}
				stroke-width={edge.isCycleEdge || edge.isActive ? 2 : 1.2}
				stroke-opacity={edge.isCycleEdge || edge.isActive ? 1 : 0.6}
			/>
		{/each}

		{#if showCycle}
			<path
				d="M 196 168 C 152 140, 178 106, 236 108"
				fill="none"
				stroke="var(--rust)"
				stroke-width="2"
				stroke-dasharray="4 3"
			/>
			<polygon points="236,108 228,104 229,113" fill="var(--rust)" />
			<text x="148" y="142" text-anchor="middle" fill="var(--rust)" font-size="10.5">
				cycle blocked
			</text>
		{/if}

		{#each renderedNodes as { node, isSelf, isVisible, isCycleNode } (node.id)}
			<g
				class="cursor-pointer"
				opacity={!showCycle && !isVisible ? 0.38 : 1}
				onclick={() => selectPerson(node.id)}
				role="button"
				tabindex="0"
				aria-label="View as {node.label}"
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						selectPerson(node.id);
					}
				}}
			>
				<rect
					x={node.x - 42}
					y={node.y - 18}
					width="84"
					height="36"
					fill={isCycleNode
						? 'color-mix(in hsl, var(--rust) 12%, var(--background))'
						: isSelf
							? 'var(--foreground)'
							: isVisible
								? 'color-mix(in hsl, var(--teal) 14%, var(--background))'
								: 'var(--background)'}
					stroke={isCycleNode
						? 'var(--rust)'
						: isSelf
							? 'var(--foreground)'
							: isVisible
								? 'var(--teal)'
								: 'var(--border)'}
					stroke-width={isSelf || isCycleNode ? 2 : 1.4}
				/>
				<text
					x={node.x}
					y={node.y - 2}
					text-anchor="middle"
					fill={isSelf ? 'var(--background)' : 'var(--foreground)'}
					font-size="11.5"
				>
					{node.label}
				</text>
				<text
					x={node.x}
					y={node.y + 12}
					text-anchor="middle"
					fill={isCycleNode
						? 'var(--rust)'
						: isSelf
							? 'color-mix(in hsl, var(--background) 80%, transparent)'
							: isVisible
								? 'var(--teal)'
								: 'var(--muted-foreground)'}
					font-size="9.5"
				>
					{node.role}
				</text>
			</g>
		{/each}
	</svg>

	<div class="flex flex-wrap items-center justify-between gap-2 text-xs">
		<div class="flex flex-wrap gap-1.5">
			<button
				type="button"
				onclick={() => {
					showCycle = false;
					allDivisionsOverride = !allDivisions;
				}}
				class="border px-2.5 py-1 {allDivisions && !showCycle
					? 'border-teal bg-teal text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				allDivisions: {allDivisions ? 'on' : 'off'}
			</button>
			<button
				type="button"
				onclick={() => (showCycle = !showCycle)}
				class="border px-2.5 py-1 {showCycle
					? 'border-rust bg-rust text-primary-foreground'
					: 'border-border/70 bg-background text-foreground'}"
			>
				{showCycle ? 'Clear loop' : 'Test invalid loop'}
			</button>
		</div>
		<span class="text-muted-foreground text-[11px]">
			{#if showCycle}
				Eng Lead cannot report to Dev 1
			{:else if allDivisions}
				Bypassing tree (company-wide)
			{:else if subtree.size > 0}
				Self + {subtree.size} in reporting chain
			{:else}
				Self only
			{/if}
		</span>
	</div>
</WidgetFrame>
