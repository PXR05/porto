import { redirect } from '@sveltejs/kit';
import { projects } from '#lib/data.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ url }) => {
	const id = url.searchParams.get('project');
	if (id === null && !url.searchParams.has('projects')) return;

	const target = new URL(url.href);
	target.pathname =
		id && id !== 'others' && Object.hasOwn(projects, id) ? `/projects/${id}` : '/projects';
	target.searchParams.delete('project');
	target.searchParams.delete('projects');
	target.hash = '';
	redirect(307, target.pathname + target.search);
};
