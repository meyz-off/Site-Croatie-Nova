const WHITELIST = {
  'meyz_': 'Premier Ministre de la Croatie',
  'rafael123soleil': 'Président de la Croatie'
};

const ACCOUNTS_KEY = 'croatie_accounts_v1';
const SESSION_KEY = 'croatie_session_v1';
const PSEUDO_EMAIL_DOMAIN = '@croatie-ng.site';

function supabaseReady() {
  return Boolean(
    typeof window.SUPABASE_URL === 'string' && window.SUPABASE_URL &&
    typeof window.SUPABASE_ANON_KEY === 'string' && window.SUPABASE_ANON_KEY &&
    window.supabase && typeof window.supabase.createClient === 'function'
  );
}

function sb() {
  if (!supabaseReady()) throw new Error('Serveur non configuré.');
  if (!window._sbClient) {
    window._sbClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  }
  return window._sbClient;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function roleFor(pseudo) {
  return pseudo ? (WHITELIST[pseudo.toLowerCase()] || 'Citoyen') : null;
}

function canPublishFor(pseudo) {
  return Boolean(pseudo && WHITELIST[pseudo.toLowerCase()]);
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

async function currentUser() {
  if (supabaseReady()) {
    const { data } = await sb().auth.getUser();
    return data && data.user ? (data.user.user_metadata && data.user.user_metadata.pseudo) || null : null;
  }
  const key = localStorage.getItem(SESSION_KEY);
  if (!key) return null;
  const accounts = loadAccounts();
  return accounts[key] ? accounts[key].pseudo : null;
}

async function currentRole() {
  return roleFor(await currentUser());
}

async function canPublish() {
  return canPublishFor(await currentUser());
}

function pseudoToEmail(pseudo) {
  return pseudo.trim().toLowerCase() + PSEUDO_EMAIL_DOMAIN;
}

async function register(pseudo, password) {
  const clean = pseudo.trim();
  if (clean.length < 3) throw new Error('Le pseudo doit faire au moins 3 caractères.');
  if (password.length < 8) throw new Error('Le mot de passe doit faire au moins 8 caractères.');

  if (supabaseReady()) {
    const { error } = await sb().rpc('register_member', {
      p_pseudo: clean,
      p_password: password
    });
    if (error) {
      const msg = error.message || '';
      if (/PSEUDO_PRIS|already registered/i.test(msg)) {
        throw new Error('Ce pseudo est déjà inscrit. Connecte-toi plutôt.');
      }
      if (/MOT_DE_PASSE_COURT/.test(msg)) {
        throw new Error('Le mot de passe doit faire au moins 8 caractères.');
      }
      if (/PSEUDO_INVALIDE/.test(msg)) {
        throw new Error('Le pseudo doit contenir entre 3 et 20 caractères (lettres, chiffres ou _).');
      }
      throw new Error(msg);
    }
    const { error: loginError } = await sb().auth.signInWithPassword({
      email: pseudoToEmail(clean),
      password
    });
    if (loginError) {
      throw new Error('Compte créé, mais la connexion a échoué. Réessaie de te connecter.');
    }
    return clean;
  }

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
  const clean = pseudo.trim();

  if (supabaseReady()) {
    const { data, error } = await sb().auth.signInWithPassword({
      email: pseudoToEmail(clean),
      password
    });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('Pseudo ou mot de passe incorrect.');
      }
      throw new Error(error.message);
    }
    return (data.user && data.user.user_metadata && data.user.user_metadata.pseudo) || clean;
  }

  const key = clean.toLowerCase();
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account) throw new Error('Aucun compte avec ce pseudo. Inscris-toi d\u2019abord.');
  if (account.hash !== await hashPassword(key, password)) {
    throw new Error('Mot de passe incorrect.');
  }
  localStorage.setItem(SESSION_KEY, key);
  return account.pseudo;
}

async function logout() {
  if (supabaseReady()) {
    await sb().auth.signOut();
    return;
  }
  localStorage.removeItem(SESSION_KEY);
}

async function changePassword(oldPassword, newPassword) {
  if (newPassword.length < 8) throw new Error('Le nouveau mot de passe doit faire au moins 8 caractères.');

  if (supabaseReady()) {
    const pseudo = await currentUser();
    const check = await sb().auth.signInWithPassword({
      email: pseudoToEmail(pseudo || ''),
      password: oldPassword
    });
    if (check.error) throw new Error('Ancien mot de passe incorrect.');
    const { error } = await sb().auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    return;
  }

  const key = localStorage.getItem(SESSION_KEY);
  if (!key) throw new Error('Tu n\u2019es pas connecté.');
  const accounts = loadAccounts();
  const account = accounts[key];
  if (!account) throw new Error('Compte introuvable.');
  if (account.hash !== await hashPassword(key, oldPassword)) {
    throw new Error('Ancien mot de passe incorrect.');
  }
  account.hash = await hashPassword(key, newPassword);
  saveAccounts(accounts);
}

async function renderAuthSlot() {
  const slot = document.getElementById('authSlot');
  if (!slot) return;
  const pseudo = await currentUser();
  if (pseudo) {
    slot.innerHTML = '<a href="connexion.html" class="user-chip" title="Mon profil">👤 ' + escapeHtml(pseudo) + '</a>';
  } else {
    slot.innerHTML = '<a href="connexion.html" class="btn btn-primary auth-btn">Se connecter</a>';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  renderAuthSlot();
});
