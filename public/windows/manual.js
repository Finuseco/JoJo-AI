(() => {
  const key = 'jojo-showcase-language';
  const set = value => {
    const lang = value === 'en' ? 'en' : 'fr';
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'JOJO AI for Windows — download and manual' : 'JOJO AI pour Windows — téléchargement et manuel';
    document.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === lang)));
    try { localStorage.setItem(key, lang); } catch {}
  };
  document.querySelectorAll('[data-l]').forEach(b => b.addEventListener('click', () => set(b.dataset.l)));
  let saved = ''; try { saved = localStorage.getItem(key) || ''; } catch {}
  set(saved || (navigator.language.startsWith('fr') ? 'fr' : 'en'));
})();
