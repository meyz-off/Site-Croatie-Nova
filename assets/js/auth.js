const WHITELIST = {
  'meyz_': 'Premier Ministre de la Croatie',
  'rafael123soleil': 'Président de la Croatie'
};

const ACCOUNTS_KEY = 'croatie_accounts_v1';
const SESSION_KEY = 'croatie_session_v1';

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function hashPassword(pseudo, password) {
  const data = new TextEncoder().encode(pseudo.toLowerCase() + '::' + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function loadAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function currentUser() {
  const key = localStorage.getItem(SESSION_KEY);
  if (!key) return null;
  const accounts = loadAccounts();
  return accounts[key] ? accounts[key].pseudo : null;
}

function currentRole() {
  const pseudo = currentUser();
  return pseudo ? (WHITELIST[pseudo.toLowerCase()] || 'Citoyen') : null;
}

function canPublish() {
  const pseudo = currentUser();
  return Boolean(pseudo && WHITELIST[pseudo.toLowerCase()]);
}

async function register(pseudo, password) {
  const clean = pseudo.trim();
  if (clean.length < 3) throw new Error('Le pseudo doit faire au moins 3 caractères.');
  if (password.length < 6) throw new Error('Le mot de passe doit faire au moins 6 caractères.');
  const accounts = loadAccounts();
  const key = clean.toLowerCase();
  if (accounts[key]) throw new Error('Ce pseudo est déjà inscrit.');
  accounts[key] = {
    pseudo: clean,
    hash: await hashPassword(clean, password),
    created: new Date().toISOString()
  };
  saveAccounts(accounts);
  localStorage.setItem(SESSION_KEY, key);
  return clean;
}

async function login(pseudo, password) {
  const key = pseudo.trim().toLowerCase();
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account) throw new Error('Aucun compte avec ce pseudo. Inscris-toi d\u2019abord.');
  if (account.hash !== await hashPassword(key, password)) {
    throw new Error('Mot de passe incorrect.');
  }
  localStorage.setItem(SESSION_KEY, key);
  return account.pseudo;
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
}

async function changePassword(oldPassword, newPassword) {
  const key = localStorage.getItem(SESSION_KEY);
  if (!key) throw new Error('Tu n\u2019es pas connecté.');
  if (newPassword.length < 6) throw new Error('Le nouveau mot de passe doit faire au moins 6 caractères.');
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account) throw new Error('Compte introuvable.');
  if (account.hash !== await hashPassword(key, oldPassword)) {
    throw new Error('Ancien mot de passe incorrect.');
  }
  account.hash = await hashPassword(key, newPassword);
  saveAccounts(accounts);
}

function renderAuthSlot() {
  const slot = document.getElementById('authSlot');
  if (!slot) return;
  const pseudo = currentUser();
  if (pseudo) {
    slot.innerHTML = '<a href="connexion.html" class="user-chip" title="Mon profil">👤 ' + escapeHtml(pseudo) + '</a>';
  } else {
    slot.innerHTML = '<a href="connexion.html" class="btn btn-primary auth-btn">Se connecter</a>';
  }
}

document.addEventListener('DOMContentLoaded', renderAuthSlot);
