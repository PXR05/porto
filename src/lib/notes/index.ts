import type { Component } from 'svelte';

export type NoteMeta = {
	id: string;
	projectId?: string;
	title: string;
	subtitle: string;
	tags: string[];
	summary: string;
	order: number;
};

type RawFrontmatter = Partial<Omit<NoteMeta, 'id'>> & {
	draft?: boolean;
};

const metadataModules = import.meta.glob<RawFrontmatter | undefined>('./*.svx', {
	eager: true,
	import: 'metadata'
});

const svxModules = import.meta.glob<{ default: Component }>('./*.svx');

function idFromPath(path: string) {
	return path.replace(/^\.\//, '').replace(/\.svx$/, '');
}

export const noteEntries: NoteMeta[] = Object.entries(metadataModules)
	.flatMap(([path, fm]): NoteMeta[] => {
		const id = idFromPath(path);
		if (fm?.draft) return [];
		const entry: NoteMeta = {
			id,
			title: typeof fm?.title === 'string' ? fm.title : id,
			subtitle: typeof fm?.subtitle === 'string' ? fm.subtitle : '',
			tags: Array.isArray(fm?.tags) ? fm.tags.map(String) : [],
			summary: typeof fm?.summary === 'string' ? fm.summary : (fm?.subtitle ?? ''),
			order: typeof fm?.order === 'number' ? fm.order : 999
		};
		if (typeof fm?.projectId === 'string') {
			entry.projectId = fm.projectId;
		}
		return [entry];
	})
	.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

export const noteById = new Map(noteEntries.map((entry) => [entry.id, entry]));

export const noteByProjectId = new Map(
	noteEntries
		.filter((entry): entry is NoteMeta & { projectId: string } => Boolean(entry.projectId))
		.map((entry) => [entry.projectId, entry])
);

export async function loadNote(id: string) {
	const meta = noteById.get(id);
	const loader = svxModules[`./${id}.svx`];
	if (!meta || !loader) return null;
	const mod = await loader();
	return { meta, Content: mod.default };
}
