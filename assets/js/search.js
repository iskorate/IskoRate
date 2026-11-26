import { supabase } from './supabase.js';
import { CAMPUSES, COLLEGES } from './constants.js';
import {
  escapeHtml,
  escapeLike,
  fillSelect,
  plural,
  showSetupNotice,
} from './ui.js';

const form = document.getElementById('searchForm');
const searchInput = document.getElementById('searchInput');
const campusFilter = document.getElementById('campusFilter');
const collegeFilter = document.getElementById('collegeFilter');
const results = document.getElementById('results');
const resultSummary = document.getElementById('resultSummary');

let activeRequest = 0;

fillSelect(campusFilter, CAMPUSES, 'All campuses');
fillSelect(collegeFilter, COLLEGES, 'All colleges and departments');

if (!supabase) {
  showSetupNotice();
  resultSummary.textContent = 'Connect Supabase to load professors.';
} else {
  let timer;
  searchInput.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(runSearch, 300);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    runSearch();
  });

  form.addEventListener('reset', () => {
    setTimeout(runSearch, 0);
  });

  runSearch();
}

async function runSearch() {
  const term = searchInput.value.trim();
  const campus = campusFilter.value;
  const college = collegeFilter.value;
  const requestId = ++activeRequest;

  resultSummary.textContent = 'Loading professors...';

  let query = supabase
    .from('professor_summary')
    .select('id, name, campus, college, average_rating, rating_count')
    .order('name', { ascending: true })
    .limit(100);

  if (term) query = query.ilike('name', `%${escapeLike(term)}%`);
  if (campus) query = query.eq('campus', campus);
  if (college) query = query.eq('college', college);

  const { data, error } = await query;

  if (requestId !== activeRequest) return;

  if (error) {
    resultSummary.textContent = '';
    results.innerHTML = `
      <div class="alert alert-danger mb-0" role="alert">
        Could not load professors. ${escapeHtml(error.message)}
      </div>`;
    return;
  }

  render(data ?? [], term);
}

function render(rows, term) {
  if (rows.length === 0) {
    resultSummary.textContent = 'No professor matched that search.';
    results.innerHTML = `
      <div class="empty-state">
        <p class="mb-1">No professor matched that search.</p>
        <p class="small text-secondary mb-3">The list grows through students, so you can add this professor.</p>
        <a class="btn btn-brand btn-sm" href="add-professor.html?name=${encodeURIComponent(term)}">Add a professor</a>
      </div>`;
    return;
  }

  resultSummary.textContent = `${rows.length} ${plural(rows.length, 'professor', 'professors')} found`;
  results.innerHTML = rows.map(professorCard).join('');
}

function professorCard(row) {
  const count = Number(row.rating_count) || 0;
  const average = Number(row.average_rating) || 0;
  const ratingText = count > 0 ? average.toFixed(1) : '-';
  const countText = count > 0
    ? `${count} ${plural(count, 'rating', 'ratings')}`
    : 'No ratings yet';

  return `
    <a class="card professor-item" href="professor.html?id=${encodeURIComponent(row.id)}">
      <div class="card-body py-3">
        <div class="d-flex justify-content-between align-items-start gap-3">
          <div>
            <h2 class="h6 mb-1">${escapeHtml(row.name)}</h2>
            <p class="small text-secondary mb-0">${escapeHtml(row.campus)}</p>
            <p class="small text-secondary mb-0">${escapeHtml(row.college)}</p>
          </div>
          <div class="text-end">
            <div class="rating-value">${ratingText}</div>
            <p class="small text-secondary mb-0">${countText}</p>
          </div>
        </div>
      </div>
    </a>`;
}
