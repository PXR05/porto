import { fullProjects } from '#lib/data.ts';
import { loadNote, noteEntries } from '#lib/notes/index.ts';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const loaded = await loadNote(params.id);

	if (!loaded) {
		error(404, 'Note not found');
	}

	const idx = noteEntries.findIndex((entry) => entry.id === params.id);
	const prev = idx > 0 ? noteEntries[idx - 1] : null;
	const next = idx >= 0 && idx < noteEntries.length - 1 ? noteEntries[idx + 1] : null;
	const project = loaded.meta.projectId ? (fullProjects.get(loaded.meta.projectId) ?? null) : null;

	return {
		meta: loaded.meta,
		Content: loaded.Content,
		project,
		prev,
		next
	};
};
