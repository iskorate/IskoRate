import { supabase } from './supabase.js';
import { escapeHtml, showSetupNotice } from './ui.js';

const form = document.getElementById('loginForm');
const emailInput = document.getElementById('adminEmail');
const passwordInput = document.getElementById('adminPassword');
const loginBtn = document.getElementById('loginBtn');
const feedback = document.getElementById('loginFeedback');

if (!supabase) {
  showSetupNotice();
  loginBtn.disabled = true;
} else {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    const { data: isAdmin } = await supabase.rpc('is_admin');
    if (isAdmin) window.location.replace('index.html');
  }
  form.addEventListener('submit', handleLogin);
}

async function handleLogin(event) {
  event.preventDefault();
  feedback.innerHTML = '';

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    setFeedback('Enter your email and password.', 'danger');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    resetButton();
    setFeedback('Sign in failed. Check the email and password.', 'danger');
    return;
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin');

  if (adminError || !isAdmin) {
    await supabase.auth.signOut();
    resetButton();
    setFeedback('This account is not an admin.', 'danger');
    return;
  }

  window.location.replace('index.html');
}

function resetButton() {
  loginBtn.disabled = false;
  loginBtn.textContent = 'Sign in';
}

function setFeedback(message, type) {
  feedback.innerHTML = `
    <div class="alert alert-${type} py-2 small mb-3">${escapeHtml(message)}</div>`;
}
