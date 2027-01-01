// Anime le moniteur : le code s'écrit, l'agent demande l'accord, le terminal vérifie. Illustration, rien n'est exécuté.
(() => {
  const root = document.querySelector('[data-monitor]');
  if (!root) return;
  const code = root.querySelector('.jm-code'), term = root.querySelector('.jm-term'), messages = [...root.querySelectorAll('.jm-msg')], ask = root.querySelector('.jm-ask');
  const lines = () => [
    [['c', en() ? '// Order total, written with JOJO' : '// Total de la commande, écrit avec JOJO']],
    [['k', 'type '], ['t', 'Line'], ['', ' = { price: '], ['t', 'number'], ['', '; qty: '], ['t', 'number'], ['', ' };']],
    [['k', 'export function '], ['f', 'total'], ['', '(lines: '], ['t', 'Line'], ['', '[]) {']],
    [['k', '  return '], ['', 'lines.'], ['f', 'reduce'], ['', '(']],
    [['', '    (sum, l) => sum + l.price * l.qty,']],
    [['n', '    0']],
    [['', '  );']],
    [['', '}']],
    [['f', 'console.log'], ['', '('], ['f', 'total'], ['', '([{ price: '], ['n', '3'], ['', ', qty: '], ['n', '4'], ['', ' }]));']]
  ];
  const en = () => document.documentElement.lang === 'en';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let run = 0, visible = true;
  const pause = ms => new Promise(done => setTimeout(done, ms));
  const make = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; };
  const caret = make('span', 'jm-caret');

  async function play() {
    const me = ++run, alive = () => me === run;
    const wait = async ms => { if (!still) await pause(ms); while (!visible && alive()) await pause(300); };
    code.replaceChildren(); term.replaceChildren();
    messages.forEach(m => m.classList.add('jm-wait')); ask.classList.remove('done');
    const show = i => messages[i].classList.remove('jm-wait');
    show(0); await wait(700); show(1); await wait(500); show(2); await wait(1200);
    ask.classList.add('done'); await wait(400);
    for (const parts of lines()) {
      const line = make('span', 'jm-line'); code.append(line); line.append(caret);
      for (const [kind, text] of parts) {
        const span = make('span', kind && 'jm-' + kind, ''); line.insertBefore(span, caret);
        if (still) { span.textContent = text; continue; }
        for (const letter of text) { if (!alive()) return; span.textContent += letter; await wait(letter === ' ' ? 8 : 24); }
      }
      await wait(110); if (!alive()) return;
    }
    term.append(make('div', '', '> node total.ts')); await wait(700); if (!alive()) return;
    term.append(make('div', '', '12')); await wait(400); if (!alive()) return;
    term.append(make('div', 'ok', en() ? '✓ Checked: the total is correct' : '✓ Vérifié : le total est correct')); show(3);
    await wait(5000);
    if (alive() && !still) play();
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(root);
  new MutationObserver(() => play()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  play();
})();
