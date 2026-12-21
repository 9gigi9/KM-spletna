import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Client },
  // pages with assets/data/*.json should not be prerendered
  { path: 'store', renderMode: RenderMode.Client },
  { path: 'store/**', renderMode: RenderMode.Client },
  { path: 'tickets-store', renderMode: RenderMode.Client },
  { path: 'tickets-store/:id', renderMode: RenderMode.Client },
  { path: 'my-quizzes', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
