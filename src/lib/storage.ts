const BROWSER_ID_KEY = 'iskorate:browser_id';
const UPVOTES_KEY = 'iskorate:upvotes';

export function getBrowserId() {
  try {
    let id = localStorage.getItem(BROWSER_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(BROWSER_ID_KEY, id);
    }
    return id;
  } catch {
    // Storage can be blocked in private browsing. A session-only ID still
    // lets the user upvote, but it will not survive a reload.
    return crypto.randomUUID();
  }
}

export function getVotedIds(): string[] {
  try {
    const raw = localStorage.getItem(UPVOTES_KEY);
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function hasVoted(ratingId: string) {
  return getVotedIds().includes(ratingId);
}

export function markVoted(ratingId: string) {
  try {
    const ids = getVotedIds();
    if (!ids.includes(ratingId)) {
      ids.push(ratingId);
      localStorage.setItem(UPVOTES_KEY, JSON.stringify(ids));
    }
  } catch {
    // Nothing to do when storage is unavailable.
  }
}
