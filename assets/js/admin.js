const el = id => document.getElementById(id);

function show(id, visible) {
  const node = el(id);
  if (node) node.hidden = !visible;
}

function setError(id, message) {
  const box = el(id);
  box.textContent = message;
  box.hidden = !message;
}

function setOk(id, message) {
  setError(id, message);
}

async function requireAdmin() {
  if (supabaseReady()) {
    const pseudo = await currentUser();
    if (pseudo && canPublishFor(pseudo)) {
      return { pseudo, mode: 'supabase' };
    }
    return null;
  }
  const pseudo = localStorage.getItem('ng_admin_pseudo');
  const token = localStorage.getItem('ng_admin_token');
  const github = localStorage.getItem('ng_admin_github');
  if (pseudo && token && WHITELIST[pseudo.toLowerCase()]) {
    try {
      await verifyToken(token);
      return { pseudo, github, mode: 'token' };
    } catch {
      legacyLogout();
      return null;
    }
  }
  return null;
}

async function openPanel({ pseudo, github, mode }) {
  const info = WHITELIST[pseudo.toLowerCase()];
  el('profilePseudo').textContent = pseudo;
  el('profileRole').textContent = info || 'Membre du gouvernement';
  el('profileAvatar').textContent = pseudo.toLowerCase() === 'meyz_' ? 'PM' : '👑';
  const githubLine = el('profileGithubLine');
  if (github) {
    githubLine.hidden = false;
    el('profileGithub').textContent = github;
  }
  el('passwordForm').hidden = mode !== 'supabase';
  el('tokenHelpBox').hidden = mode === 'supabase';
  show('loginBox', false);
  show('panelBox', true);
  await renderAdminNews();
}

async function renderAdminNews() {
  const list = el('adminNewsList');
  if (supabaseReady()) {
    const { data, error } = await sb()
      .from('news')
      .select('id,tag,title,created_at')
      .order('created_at', { ascending: false });
    if (error) {
      list.innerHTML = '<p class="form-error">' + escapeHtml(error.message) + '</p>';
      return;
    }
    if (!data.length) {
      list.innerHTML = '<p class="muted">Aucune actualité publiée pour le moment.</p>';
      return;
    }
    list.innerHTML = data.map(item => `
      <div class="admin-news-item">
        <div>
          <span class="news-tag">${escapeHtml(item.tag || 'Info')}</span>
          <strong>${escapeHtml(item.title)}</strong>
          <span class="muted"> — ${new Date(item.created_at).toLocaleDateString('fr-FR')}</span>
        </div>
        <button class="btn btn-danger" data-del="${item.id}" type="button">Supprimer</button>
      </div>
    `).join('');
  } else {
    const { items } = await fetchNewsWithSha();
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
  }

  list.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Supprimer cette actualité ?')) return;
      btn.disabled = true;
      try {
        if (supabaseReady()) {
          const { error } = await sb().from('news').delete().eq('id', btn.dataset.del);
          if (error) throw new Error(error.message);
        } else {
          const { items: current, sha } = await fetchNewsWithSha();
          const next = current.filter(i => String(i.id) !== btn.dataset.del);
          await saveNews(next, sha, 'Suppression actualité: ' + btn.dataset.del);
        }
        await renderAdminNews();
      } catch (err) {
        alert('Échec : ' + err.message);
        btn.disabled = false;
      }
    });
  });
}

function legacyLogout() {
  ['ng_admin_pseudo', 'ng_admin_token', 'ng_admin_github'].forEach(k => localStorage.removeItem(k));
  location.reload();
}

el('logoutBtn').addEventListener('click', () => {
  if (supabaseReady()) {
    logout().then(() => location.reload());
  } else {
    legacyLogout();
  }
});

el('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('loginError', '');
  try {
    if (typeof supabaseReady !== 'function' || typeof login !== 'function') {
      setError('loginError', 'Script d’authentification non chargé. Rafraîchis la page (ou attends 2 minutes puis recharge).');
      return;
    }
    const pseudo = el('loginPseudo').value.trim();

    if (supabaseReady()) {
      const logged = await login(pseudo, el('loginToken').value);
      if (!canPublishFor(logged)) {
        await logout();
        setError('loginError', 'Ce compte n’est pas autorisé à accéder à l’administration.');
        return;
      }
      await openPanel({ pseudo: logged, mode: 'supabase' });
      return;
    }

    setError('loginError', 'Connexion au serveur impossible. Vérifie ta connexion internet et recharge la page.');
  } catch (err) {
    setError('loginError', (err && err.message) ? err.message : 'Erreur inconnue');
  }
});

el('passwordForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('passwordError', '');
  setError('passwordOk', '');
  try {
    await changePassword(el('oldPasswordAdmin').value, el('newPasswordAdmin').value);
    el('oldPasswordAdmin').value = '';
    el('newPasswordAdmin').value = '';
    setOk('passwordOk', 'Mot de passe mis à jour !');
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
    const pseudo = await currentUser();
    const item = {
      tag: el('newsTag').value,
      title: el('newsTitle').value.trim(),
      text: el('newsText').value.trim()
    };
    if (!item.title || !item.text) throw new Error('Titre et texte obligatoires.');

    if (supabaseReady()) {
      const { error } = await sb().from('news').insert({ ...item, author: pseudo });
      if (error) throw new Error(error.message);
    } else {
      const { items, sha } = await fetchNewsWithSha();
      const nextId = items.reduce((max, i) => Math.max(max, Number(i.id) || 0), 0) + 1;
      const next = [{ id: nextId, ...item, date: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }, ...items];
      await saveNews(next, sha, 'Actualité: ' + item.title);
    }
    setOk('newsOk', 'Publié ! Le site sera à jour dans 1 à 2 minutes.');
    el('newsTitle').value = '';
    el('newsText').value = '';
    await renderAdminNews();
  } catch (err) {
    setError('newsError', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Publier';
  }
});

(async () => {
  try {
    const admin = await requireAdmin();
    if (admin) {
      await openPanel(admin);
    } else {
      el('tokenHelpBox').hidden = supabaseReady();
    }
  } catch (err) {
    setError('loginError', 'Erreur au chargement : ' + ((err && err.message) || err));
  }
})();
