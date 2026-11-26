import { supabase } from './supabase.js';
import { escapeHtml, formatDate, showSetupNotice } from './ui.js';

const signOutBtn = document.getElementById('signOutBtn');
const adminEmail = document.getElementById('adminEmail');
const queue = document.getElementById('queue');
const queueFeedback = document.getElementById('queueFeedback');
const professorList = document.getElementById('professorList');
const professorFeedback = document.getElementById('professorFeedback');
const professorSearch = document.getElementById('professorSearch');
const statusButtons = document.querySelectorAll('[data-status]');

const state = {
  status: 'pending',
  professors: [],
};

if (!supabase) {
  showSetupNotice();
} else {
  init();
}

async function init() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    window.location.replace('login.html');
    return;
  }

  const { data: isAdmin, error } = await supabase.rpc('is_admin');
  if (error || !isAdmin) {
    await supabase.auth.signOut();
    window.location.replace('login.html');
    return;
  }

  adminEmail.textContent = session.user.email ?? '';
  signOutBtn.addEventListener('click', handleSignOut);
  queue.addEventListener('click', handleQueueClick);
  professorList.addEventListener('click', handleProfessorClick);
  professorSearch.addEventListener('input', renderProfessors);

  statusButtons.forEach((button) => {
    button.addEventListener('click', () => {
      state.status = button.dataset.status;
      statusButtons.forEach((other) => {
        other.classList.toggle('active', other === button);
      });
      loadQueue();
    });
  });

  await Promise.all([loadQueue(), loadProfessors()]);
}

async function handleSignOut() {
  await supabase.auth.signOut();
  window.location.replace('login.html');
}

async function loadQueue() {
  queue.innerHTML = '<p class="text-secondary small mb-0">Loading posts...</p>';
  queueFeedback.innerHTML = '';

  let query = supabase
    .from('ratings')
    .select('id, stars, subject, comment, status, upvote_count, created_at, professors ( name, campus, college )')
    .order('created_at', { ascending: false })
    .limit(200);

  if (state.status !== 'all') query = query.eq('status', state.status);

  const { data, error } = await query;

  if (error) {
    queue.innerHTML = '';
    setFeedback(queueFeedback, `Could not load posts. ${error.message}`, 'danger');
    return;
  }

  if (!data || data.length === 0) {
    queue.innerHTML = `
      <div class="empty-state">
        <p class="mb-0">Nothing here right now.</p>
      </div>`;
    return;
  }

  queue.innerHTML = `
    <table class="table table-sm align-middle bg-white">
      <thead>
        <tr>
          <th scope="col">Professor</th>
          <th scope="col">Rating</th>
          <th scope="col">Subject and comment</th>
          <th scope="col">Status</th>
          <th scope="col">Date</th>
          <th scope="col"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>${data.map(queueRow).join('')}</tbody>
    </table>`;
}

function queueRow(rating) {
  const professor = rating.professors ?? {};
  const actions = [];

  if (rating.status !== 'published') {
    actions.push(`<button class="btn btn-sm btn-success" type="button" data-action="publish" data-id="${rating.id}">Publish</button>`);
  }
  if (rating.status !== 'hidden') {
    actions.push(`<button class="btn btn-sm btn-outline-secondary" type="button" data-action="hide" data-id="${rating.id}">Hide</button>`);
  }
  actions.push(`<button class="btn btn-sm btn-outline-danger" type="button" data-action="delete" data-id="${rating.id}">Delete</button>`);

  return `
    <tr>
      <td>
        <span class="fw-semibold">${escapeHtml(professor.name ?? 'Unknown')}</span>
        <div class="small text-secondary">${escapeHtml(professor.campus ?? '')}</div>
        <div class="small text-secondary">${escapeHtml(professor.college ?? '')}</div>
      </td>
      <td class="text-nowrap">${rating.stars} / 5</td>
      <td>
        <div class="small fw-semibold">${escapeHtml(rating.subject)}</div>
        <div class="small comment-text">${escapeHtml(rating.comment)}</div>
      </td>
      <td>${statusBadge(rating.status)}</td>
      <td class="small text-nowrap">${formatDate(rating.created_at)}</td>
      <td>
        <div class="d-flex flex-wrap gap-1">${actions.join('')}</div>
      </td>
    </tr>`;
}

function statusBadge(status) {
  const styles = {
    pending: 'text-bg-warning',
    published: 'text-bg-success',
    hidden: 'text-bg-secondary',
  };
  return `<span class="badge ${styles[status] ?? 'text-bg-light'}">${escapeHtml(status)}</span>`;
}

async function handleQueueClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  if (action === 'delete' && !window.confirm('Delete this post for good? This cannot be undone.')) {
    return;
  }

  button.disabled = true;
  let error = null;

  if (action === 'publish' || action === 'hide') {
    const status = action === 'publish' ? 'published' : 'hidden';
    ({ error } = await supabase.from('ratings').update({ status }).eq('id', id));
  } else if (action === 'delete') {
    ({ error } = await supabase.from('ratings').delete().eq('id', id));
  }

  if (error) {
    button.disabled = false;
    setFeedback(queueFeedback, `The change was not saved. ${error.message}`, 'danger');
    return;
  }

  setFeedback(queueFeedback, 'Saved.', 'success');
  await loadQueue();
}

async function loadProfessors() {
  const { data, error } = await supabase
    .from('professor_summary')
    .select('id, name, campus, college, rating_count')
    .order('name', { ascending: true })
    .limit(500);

  if (error) {
    professorList.innerHTML = '';
    setFeedback(professorFeedback, `Could not load professors. ${error.message}`, 'danger');
    return;
  }

  state.professors = data ?? [];
  renderProfessors();
}

function renderProfessors() {
  const term = professorSearch.value.trim().toLowerCase();
  const rows = state.professors.filter((professor) => {
    if (!term) return true;
    return professor.name.toLowerCase().includes(term);
  });

  if (rows.length === 0) {
    professorList.innerHTML = `
      <div class="empty-state">
        <p class="mb-0">No professor matched that filter.</p>
      </div>`;
    return;
  }

  professorList.innerHTML = `
    <table class="table table-sm align-middle bg-white">
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Campus</th>
          <th scope="col">College</th>
          <th scope="col">Ratings</th>
          <th scope="col"><span class="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>${rows.map(professorRow).join('')}</tbody>
    </table>`;
}

function professorRow(professor) {
  return `
    <tr>
      <td class="fw-semibold">${escapeHtml(professor.name)}</td>
      <td class="small">${escapeHtml(professor.campus)}</td>
      <td class="small">${escapeHtml(professor.college)}</td>
      <td class="small">${Number(professor.rating_count) || 0}</td>
      <td>
        <button class="btn btn-sm btn-outline-danger" type="button" data-prof-id="${professor.id}" data-prof-name="${escapeHtml(professor.name)}">
          Delete
        </button>
      </td>
    </tr>`;
}

async function handleProfessorClick(event) {
  const button = event.target.closest('button[data-prof-id]');
  if (!button) return;

  const id = button.dataset.profId;
  const name = button.dataset.profName;

  if (!window.confirm(`Delete ${name} and every rating attached to this entry?`)) return;

  button.disabled = true;
  const { error } = await supabase.from('professors').delete().eq('id', id);

  if (error) {
    button.disabled = false;
    setFeedback(professorFeedback, `The professor was not deleted. ${error.message}`, 'danger');
    return;
  }

  setFeedback(professorFeedback, 'Professor deleted.', 'success');
  await Promise.all([loadProfessors(), loadQueue()]);
}

function setFeedback(element, message, type) {
  element.innerHTML = `
    <div class="alert alert-${type} py-2 small mb-3">${escapeHtml(message)}</div>`;
}
