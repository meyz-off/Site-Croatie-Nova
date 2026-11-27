const el = id => document.getElementById(id);

function setError(id, message) {
  const box = el(id);
  box.textContent = message;
  box.hidden = !message;
}

function showAuth() {
  el('authTabsBox').hidden = false;
  el('profileBox').hidden = true;
}

function showProfile(pseudo) {
  el('profilePseudo').textContent = pseudo;
  el('profileRole').textContent = currentRole();
  el('profileAvatar').textContent = canPublish()
    ? (pseudo.toLowerCase() === 'meyz_' ? 'PM' : '👑')
    : '👤';
  el('publishBox').hidden = !canPublish();
  el('authTabsBox').hidden = true;
  el('profileBox').hidden = false;
}

el('tabLogin').addEventListener('click', () => {
  el('tabLogin').classList.add('active');
  el('tabRegister').classList.remove('active');
  el('loginBox').hidden = false;
  el('registerBox').hidden = true;
});

el('tabRegister').addEventListener('click', () => {
  el('tabRegister').classList.add('active');
  el('tabLogin').classList.remove('active');
  el('registerBox').hidden = false;
  el('loginBox').hidden = true;
});

el('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('loginError', '');
  try {
    const pseudo = await login(el('loginPseudo').value, el('loginPassword').value);
    showProfile(pseudo);
    renderAuthSlot();
  } catch (err) {
    setError('loginError', err.message);
  }
});

el('registerForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('registerError', '');
  if (el('regPassword').value !== el('regPassword2').value) {
    setError('registerError', 'Les deux mots de passe ne sont pas identiques.');
    return;
  }
  try {
    const pseudo = await register(el('regPseudo').value, el('regPassword').value);
    showProfile(pseudo);
    renderAuthSlot();
  } catch (err) {
    setError('registerError', err.message);
  }
});

el('logoutBtn').addEventListener('click', () => {
  logout();
  renderAuthSlot();
  showAuth();
});

el('passwordForm').addEventListener('submit', async e => {
  e.preventDefault();
  setError('passwordError', '');
  setError('passwordOk', '');
  try {
    await changePassword(el('oldPassword').value, el('newPassword').value);
    el('oldPassword').value = '';
    el('newPassword').value = '';
    setError('passwordOk', 'Mot de passe mis à jour !');
  } catch (err) {
    setError('passwordError', err.message);
  }
});

const pseudo = currentUser();
if (pseudo) {
  showProfile(pseudo);
} else {
  showAuth();
}
