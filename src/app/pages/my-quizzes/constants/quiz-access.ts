const DAY_MS = 24 * 60 * 60 * 1000;

// 180 days, keep in sync with the firestore rules for quizzes
export const QUIZ_ACCESS_MS = 180 * DAY_MS;
