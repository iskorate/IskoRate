import { supabase } from './supabase.js';
import { CAMPUSES, COLLEGES } from './constants.js';
import { escapeHtml, fillSelect, showSetupNotice } from './ui.js';

const form = document.getElementById('addProfessorForm');
const nameInput = document.getElementById('profName');
const campusSelect = document.getElementById('profCampus');
const collegeSelect = document.getElementById('profCollege');
const submitBtn = document.getElementById('submitBtn');
const feedback = document.getElementById('formFeedback');
const params = new URLSearchParams(window.location.search);

fillSelect(campusSelect, CAMPUSES, 'Choose a campus');
fillSelect(collegeSelect, COLLEGES, 'Choose a college or department');

const presetName = params.get('name');
if (presetName) nameInput.value = presetName;

if (!supabase) {
  showSetupNotice();
  submitBtn.disabled = true;
} else {
  form.addEventListener('submit', handleSubmit);
}

async function handleSubmit(event) {
  event.preventDefault();
  setFeedback('');

  const name = nameInput.value.trim();
  const campus = campusSelect.value;
  const college = collegeSelect.value;

  if (name.length < 2) {
    setFeedback('Enter the professor name, at least 2 characters.', 'danger');
    nameInput.focus();
    return;
  }
  if (!campus) {
    setFeedback('Choose a campus.', 'danger');
    campusSelect.focus();
    return;
  }
  if (!college) {
    setFeedback('Choose a college or department.', 'danger');
    collegeSelect.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Adding...';

  const { data, error } = await supabase
    .from('professors')
    .insert({ name, campus, college })
    .select('id')
    .single();

  if (error) {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Add professor';
    setFeedback(`The professor was not saved. ${error.message}`, 'danger');
    return;
  }

  window.location.href = `professor.html?id=${encodeURIComponent(data.id)}`;
}

function setFeedback(message, type = 'danger') {
  feedback.innerHTML = message
    ? `<div class="alert alert-${type} py-2 small mb-3">${escapeHtml(message)}</div>`
    : '';
}
