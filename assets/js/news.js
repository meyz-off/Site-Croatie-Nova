async function loadNews() {
  try {
    const res = await fetch('data/news.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('fetch failed');
    return await res.json();
  } catch {
    return null;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function newsItemFull(item) {
  return `
    <article class="news-item reveal visible">
      <div class="news-meta">
        <span class="news-tag">${escapeHtml(item.tag || 'Info')}</span>
        <span class="news-date">${escapeHtml(item.date || '')}</span>
      </div>
      <h2>${escapeHtml(item.title)}</h2>
      <p>${escapeHtml(item.text)}</p>
    </article>`;
}

function newsItemPreview(item) {
  return `
    <article class="card news-card reveal visible">
      <span class="news-date">${escapeHtml(item.date || '')}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.text)}</p>
    </article>`;
}

(async () => {
  const items = await loadNews();
  const list = document.getElementById('newsList');
  const preview = document.getElementById('newsPreview');

  if (!items) {
    const msg = '<p class="note">Actualités indisponibles pour le moment.</p>';
    if (list) list.innerHTML = msg;
    if (preview) preview.innerHTML = msg;
    return;
  }

  if (list) {
    list.innerHTML = items.map(newsItemFull).join('') || '<p class="note">Aucune actualité pour le moment.</p>';
  }

  if (preview) {
    preview.innerHTML = items.slice(0, 3).map(newsItemPreview).join('');
  }
})();
