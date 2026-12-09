import { GOOGLE_SLIDES_URL } from '../constants/google-slides';

export function getQuizEmbedUrl(googleFileId: string, email?: string | null): string {
  const url = new URL(`${GOOGLE_SLIDES_URL}/${googleFileId}/embed`);
  url.searchParams.set('start', 'false');
  url.searchParams.set('loop', 'false');
  // no auto-advance
  url.searchParams.set('delayms', '86400000');
  // hides the google slides bar under the presentation
  url.searchParams.set('rm', 'minimal');
  // picks the buyer's account when several google accounts are logged in
  if (email) {
    url.searchParams.set('authuser', email);
  }
  return url.toString();
}
