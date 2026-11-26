const BROWSER_ID_KEY = 'iskorate:browser_id';
const UPVOTES_KEY = 'iskorate:upvotes';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[char];
  });
}

export function escapeLike(value) {
  return value
    .replace(/[,()]/g, ' ')
    .replace(/[%_\\]/g, '\\$&')
    .trim();
}

export function fillSelect(select, values, placeholder) {
  const options = values
    .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
    .join('');
  select.innerHTML = `<option value="">${escapeHtml(placeholder)}</option>${options}`;
}

export function showSetupNotice() {
  const slot = document.querySelector('[data-setup-notice]');
  if (!slot) return;
  slot.innerHTML = `
    <div class="alert alert-warning" role="alert">
      Supabase is not configured yet. Add the project URL and anon key to
      <code>assets/js/config.js</code>, then reload this page. The steps are in
      <code>supabase/setup.md</code>.
    </div>`;
}

export function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function plural(count, singular, pluralForm) {
  return count === 1 ? singular : pluralForm;
}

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

function readVotedIds() {
  try {
    const raw = localStorage.getItem(UPVOTES_KEY);
    const parsed = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasVoted(ratingId) {
  return readVotedIds().includes(ratingId);
}

export function markVoted(ratingId) {
  try {
    const ids = readVotedIds();
    if (!ids.includes(ratingId)) {
      ids.push(ratingId);
      localStorage.setItem(UPVOTES_KEY, JSON.stringify(ids));
    }
  } catch {
    // Nothing to do when storage is unavailable.
  }
}
