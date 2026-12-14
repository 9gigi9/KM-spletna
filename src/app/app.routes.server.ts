import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Client },
  { path: 'tickets-store/:id', renderMode: RenderMode.Client },
  { path: 'my-quizzes', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  // must come before store/:id, otherwise "special" matches :id and isn't prerendered
  { path: 'store/special', renderMode: RenderMode.Prerender },
  { path: 'store/special/:id', renderMode: RenderMode.Client },
  { path: 'store/:id', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
