import { fullProjects } from '#lib/data.js';
import { error } from '@sveltejs/kit';

export const load = (({ params }) => {
  const project = fullProjects.get(params.id);

  if (!project) {
    error(404, 'Project not found');
  }

  return { project };
})
