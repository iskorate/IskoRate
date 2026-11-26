import { supabase } from './supabase.js';
import {
  escapeHtml,
  formatDate,
  getBrowserId,
  hasVoted,
  markVoted,
  plural,
  showSetupNotice,
} from './ui.js';

const params = new URLSearchParams(window.location.search);
const professorId = params.get('id');

const pageState = document.getElementById('pageState');
const profileCard = document.getElementById('profileCard');
const profName = document.getElementById('profName');
const profMeta = document.getElementById('profMeta');
const profAverage = document.getElementById('profAverage');
const profCount = document.getElementById('profCount');

const ratingCard = document.getElementById('ratingCard');
const ratingForm = document.getElementById('ratingForm');
const ratingFeedback = document.getElementById('ratingFeedback');
const ratingSubject = document.getElementById('ratingSubject');
const ratingComment = document.getElementById('ratingComment');
const ratingSubmit = document.getElementById('ratingSubmit');

const commentsSection = document.getElementById('commentsSection');
const comments = document.getElementById('comments');
const commentSummary = document.getElementById('commentSummary');
const commentFeedback = document.getElementById('commentFeedback');
const sortButtons = document.querySelectorAll('[data-sort]');

let ratings = [];
let sortMode = 'newest';

start();

async function start() {
  if (!supabase) {
    showSetupNotice();
    return;
  }

  if (!professorId) {
    showPageError('No professor was selected.', 'Go back to the search page and pick a professor.');
    return;
  }

  const { data, error } = await supabase
    .from('professor_summary')
    .select('id, name, campus, college, average_rating, rating_count')
    .eq('id', professorId)
    .maybeSingle();

  if (error) {
    showPageError('Could not load this professor.', error.message);
    return;
  }

  if (!data) {
    showPageError(
      'This professor is not on IskoRate.',
      'The entry may have been removed by an admin. You can add the professor again.'
    );
    return;
  }

  document.title = `${data.name} | IskoRate`;
  renderProfile(data);
  ratingForm.addEventListener('submit', handleRatingSubmit);
  comments.addEventListener('click', handleCommentClick);

  sortButtons.forEach((button) => {
    button.addEventListener('click', () => {
      sortMode = button.dataset.sort;
      sortButtons.forEach((other) => {
        other.classList.toggle('active', other === button);
      });
      renderComments();
    });
  });

  await loadRatings();
}

function renderProfile(professor) {
  const count = Number(professor.rating_count) || 0;
  const average = Number(professor.average_rating) || 0;

  profName.textContent = professor.name;
  profMeta.textContent = `${professor.campus} | ${professor.college}`;
  profAverage.textContent = count > 0 ? `${average.toFixed(1)} / 5` : 'No rating yet';
  profCount.textContent = count > 0
    ? `${count} ${plural(count, 'rating', 'ratings')}`
    : 'Be the first to rate';

  profileCard.hidden = false;
  ratingCard.hidden = false;
  commentsSection.hidden = false;
}

async function loadRatings() {
  commentSummary.textContent = 'Loading comments...';

  const { data, error } = await supabase
    .from('ratings')
    .select('id, stars, subject, comment, upvote_count, created_at')
    .eq('professor_id', professorId)
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error) {
    commentSummary.textContent = '';
    comments.innerHTML = `
      <div class="alert alert-danger mb-0" role="alert">
        Could not load comments. ${escapeHtml(error.message)}
      </div>`;
    return;
  }

  ratings = data ?? [];
  renderComments();
}

function renderComments() {
  const sorted = [...ratings].sort((a, b) => {
    if (sortMode === 'upvoted') {
      const byUpvotes = (b.upvote_count ?? 0) - (a.upvote_count ?? 0);
      if (byUpvotes !== 0) return byUpvotes;
    }
    return new Date(b.created_at) - new Date(a.created_at);
  });

  commentSummary.textContent = `${sorted.length} published ${plural(sorted.length, 'comment', 'comments')}`;

  if (sorted.length === 0) {
    comments.innerHTML = `
      <div class="empty-state">
        <p class="mb-1">No published comments yet.</p>
        <p class="small text-secondary mb-0">Ratings appear here after an admin reviews them.</p>
      </div>`;
    return;
  }

  comments.innerHTML = sorted.map(commentCard).join('');
}

function commentCard(rating) {
  const voted = hasVoted(rating.id);

  return `
    <article class="card">
      <div class="card-body">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div class="d-flex align-items-center gap-2">
            <span class="badge text-bg-light border">${rating.stars} / 5</span>
            <span class="small text-secondary">${escapeHtml(rating.subject)}</span>
          </div>
          <span class="small comment-meta">${formatDate(rating.created_at)}</span>
        </div>
        <p class="comment-text mb-3">${escapeHtml(rating.comment)}</p>
        <button
          class="btn btn-sm btn-outline-secondary upvote-btn"
          type="button"
          data-rating-id="${rating.id}"
          ${voted ? 'disabled' : ''}
        >
          <i class="bi bi-hand-thumbs-up" aria-hidden="true"></i>
          Helpful (<span class="upvote-count">${rating.upvote_count ?? 0}</span>)
        </button>
      </div>
    </article>`;
}

async function handleRatingSubmit(event) {
  event.preventDefault();
  ratingFeedback.innerHTML = '';

  const checked = ratingForm.querySelector('input[name="stars"]:checked');
  const stars = Number(checked?.value ?? 0);
  const subject = ratingSubject.value.trim();
  const comment = ratingComment.value.trim();

  if (!stars) {
    setRatingFeedback('Choose a star rating from 1 to 5.', 'danger');
    return;
  }
  if (!subject) {
    setRatingFeedback('Enter the subject you took.', 'danger');
    ratingSubject.focus();
    return;
  }
  if (!comment) {
    setRatingFeedback('Write a comment about the professor.', 'danger');
    ratingComment.focus();
    return;
  }

  ratingSubmit.disabled = true;

  const { error } = await supabase.from('ratings').insert({
    professor_id: professorId,
    stars,
    subject,
    comment,
    status: 'pending',
  });

  ratingSubmit.disabled = false;

  if (error) {
    setRatingFeedback(`Your rating was not saved. ${error.message}`, 'danger');
    return;
  }

  ratingForm.reset();
  setRatingFeedback(
    'Your rating was submitted and is waiting for review. It will appear here once an admin publishes it.',
    'success'
  );
  ratingFeedback.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function handleCommentClick(event) {
  const button = event.target.closest('.upvote-btn');
  if (!button || button.disabled) return;

  const ratingId = button.dataset.ratingId;
  button.disabled = true;
  commentFeedback.innerHTML = '';

  const { error } = await supabase.from('upvotes').insert({
    rating_id: ratingId,
    browser_id: getBrowserId(),
  });

  if (error && error.code !== '23505') {
    button.disabled = false;
    setCommentFeedback('The upvote did not go through. Try again.', 'danger');
    return;
  }

  markVoted(ratingId);

  const { data } = await supabase
    .from('ratings')
    .select('upvote_count')
    .eq('id', ratingId)
    .maybeSingle();

  const countEl = button.querySelector('.upvote-count');
  if (data) {
    countEl.textContent = data.upvote_count;
  } else if (countEl) {
    countEl.textContent = Number(countEl.textContent) + 1;
  }
}

function showPageError(title, detail) {
  pageState.innerHTML = `
    <div class="alert alert-warning" role="alert">
      <p class="mb-1 fw-semibold">${escapeHtml(title)}</p>
      <p class="mb-2 small">${escapeHtml(detail)}</p>
      <a class="btn btn-sm btn-brand" href="index.html">Back to search</a>
    </div>`;
}

function setRatingFeedback(message, type) {
  ratingFeedback.innerHTML = `
    <div class="alert alert-${type} py-2 small">${escapeHtml(message)}</div>`;
}

function setCommentFeedback(message, type) {
  commentFeedback.innerHTML = `
    <div class="alert alert-${type} py-2 small">${escapeHtml(message)}</div>`;
}
