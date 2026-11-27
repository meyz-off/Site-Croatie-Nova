const REPO = 'meyz-off/Site-Croatie-Nova';
const NEWS_PATH = 'data/news.json';
const ALLOWED = {
  'meyz_': { role: 'Premier Ministre de la Croatie', avatar: 'PM' },
  'rafael123soleil': { role: 'Président de la Croatie', avatar: '👑' }
};

const STORE = {
  pseudo: 'ng_admin_pseudo',
  token: 'ng_admin_token',
  github: 'ng_admin_github'
};

const el = id => document.getElementById(id);

function show(elId, yes) {
  el(elId).hidden = !yes;
}

function setError(id, message) {
  const box = el(id);
  box.textContent = message;
  box.hidden = !message;
}

async function ghFetch(path, options = {}) {
  const token = localStorage.getItem(STORE.token);
  const headers = {
    Accept: 'application/vnd.github+json',
    ...(options.headers || {})
  };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch('https://api.github.com' + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data && data.message ? data.message : 'Erreur GitHub (' + res.status + ')';
    throw new Error(message);
  }
  return data;
}

async function verifyToken(token) {
  const res = await fetch('https://api.github.com/user', {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }
  });
  if (!res.ok) throw new Error('Mot de passe invalide (jeton refusé par GitHub).');
  const user = await res.json();
  const repo = await fetch('https://api.github.com/repos/' + REPO, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }
  });
  if (!repo.ok) throw new Error('Ce jeton n\u2019a pas acc\u00e8s au d\u00e9p\u00f4t du site.');
  const repoData = await repo.json();
  if (!(repoData.permissions && repoData.permissions.push)) {
    throw new Error('Ce compte n\u2019a pas le droit de modifier le site. Demande une invitation de collaborateur.');
  }
  return user;
}

function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

async function fetchNewsWithSha() {
  try {
    const data = await ghFetch('/repos/' + REPO + '/contents/' + NEWS_PATH + '?ref=main');
    const json = JSON.parse(new TextDecoder().decode(
      Uint8Array.from(atob(data.content.replace(/\n/g, '')), c => c.charCodeAt(0))
    ));
    return { items: json, sha: data.sha };
  } catch {
    return { items: [], sha: undefined };
  }
}

async function saveNews(items, sha, commitMessage) {
  await ghFetch('/repos/' + REPO + '/contents/' + NEWS_PATH, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: commitMessage,
      content: toBase64(JSON.stringify(items, null, 2) + '\n'),
      branch: 'main',
      sha
    })
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderAdminNews(items) {
  const list = el('adminNewsList');
  if (!items.length) {
    list.innerHTML = '<p class="muted">Aucune actualité publiée pour le moment.</p>';
    return;
  }
  list.innerHTML = items.map(item => `
    <div class="admin-news-item">
      <div>
        <span class="news-tag">${escapeHtml(item.tag || 'Info')}</span>
        <strong>${escapeHtml(item.title)}</strong>
        <span class="muted"> — ${escapeHtml(item.date || '')}</span>
      </div>
      <button class="btn btn-danger" data-del="${item.id}" type="button">Supprimer</button>
    </div>
  `).join('');

  list.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Supprimer cette actualité ?')) return;
      btn.disabled = true;
      try {
        const { items: current, sha } = await fetchNewsWithSha();
        const next = current.filter(i => String(i.id) !== btn.dataset.del);
        await saveNews(next, sha, 'Suppression actualité: ' + btn.dataset.del);
        renderAdminNews(next);
      } catch (err) {
        alert('Échec : ' + err.message);
        btn.disabled = false;
      }
    });
  });
}

async function openPanel(pseudo, githubLogin) {
  const info = ALLOWED[pseudo.toLowerCase()];
  el('profilePseudo').textContent = pseudo;
  el('profileRole').textContent = info ? info.role : 'Membre du gouvernement';
  el('profileAvatar').textContent = info ? info.avatar : '?';
  el('profileGithub').textContent = githubLogin;
  show('loginBox', false);
  show('panelBox', true);
  const { items } = await fetchNewsWithSha();
  renderAdminNews(items);
}

function logout() {
  Object.values(STORE).forEach(k => localStorage.removeItem(k));
  location.reload();
}

el('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('loginError', '');
  const pseudo = el('loginPseudo').value.trim();
  const token = el('loginToken').value.trim();

  if (!ALLOWED[pseudo.toLowerCase()]) {
    setError('loginError', 'Ce pseudo n\u2019est pas autorisé à se connecter.');
    return;
  }

  try {
    const user = await verifyToken(token);
    localStorage.setItem(STORE.pseudo, pseudo);
    localStorage.setItem(STORE.token, token);
    localStorage.setItem(STORE.github, user.login);
    openPanel(pseudo, user.login);
  } catch (err) {
    setError('loginError', err.message);
  }
});

el('logoutBtn').addEventListener('click', logout);

el('passwordForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('passwordError', '');
  setError('passwordOk', '');
  const newToken = el('newToken').value.trim();
  try {
    const user = await verifyToken(newToken);
    localStorage.setItem(STORE.token, newToken);
    localStorage.setItem(STORE.github, user.login);
    el('newToken').value = '';
    setError('passwordOk', 'Mot de passe mis à jour !');
  } catch (err) {
    setError('passwordError', err.message);
  }
});

el('newsForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('newsError', '');
  setError('newsOk', '');
  const btn = el('newsSubmit');
  btn.disabled = true;
  btn.textContent = 'Publication…';
  try {
    const { items, sha } = await fetchNewsWithSha();
    const nextId = items.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
    const item = {
      id: nextId,
      tag: el('newsTag').value,
      date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      title: el('newsTitle').value.trim(),
      text: el('newsText').value.trim()
    };
    const next = [item, ...items];
    await saveNews(next, sha, 'Actualité: ' + item.title);
    setError('newsOk', 'Publié ! Le site sera à jour dans 1 à 2 minutes.');
    el('newsTitle').value = '';
    el('newsText').value = '';
    renderAdminNews(next);
  } catch (err) {
    setError('newsError', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publier';
  }
});

(async () => {
  const pseudo = localStorage.getItem(STORE.pseudo);
  const token = localStorage.getItem(STORE.token);
  const github = localStorage.getItem(STORE.github);
  if (pseudo && token && ALLOWED[pseudo.toLowerCase()]) {
    try {
      await verifyToken(token);
      openPanel(pseudo, github || '?');
    } catch {
      logout();
    }
  }
})();
