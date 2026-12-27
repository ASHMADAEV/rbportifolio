export const locale = document.documentElement.lang;
export const frase = (en, fr, pt) => ({ en, fr, 'pt-BR': pt })[locale] ?? en;

export function idiomas() {
  const links = [...document.querySelectorAll('.idiomas a')];
  const secoes = [...document.querySelectorAll('main > section[id]')];
  let preferido;
  try { preferido = localStorage.getItem('idioma'); } catch { /* armazenamento opcional */ }
  const sugestao = preferido || navigator.languages.find(l => /^(en|fr|pt)\b/i.test(l))?.split('-')[0];
  const atualizar = () => {
    const atual = secoes.findLast(s => s.getBoundingClientRect().top <= innerHeight * 0.4);
    for (const a of links) a.hash = atual?.id === 'topo' ? '' : atual?.id || '';
  };
  for (const a of links) {
    if (location.search.includes('pronto')) a.search = '?pronto';
    if (!a.hasAttribute('aria-current') && a.lang.split('-')[0] === sugestao) {
      a.classList.add('sugerido');
      a.title = frase('Suggested language', 'Langue suggérée', 'Idioma sugerido') + ' · ' + a.ariaLabel;
      a.setAttribute('aria-label', a.title);
    }
    a.addEventListener('click', () => {
      atualizar();
      try { localStorage.setItem('idioma', a.lang.split('-')[0]); } catch { /* navegação normal */ }
    });
  }
  atualizar();
  document.querySelector('.idiomas').addEventListener('pointerenter', atualizar);
  document.querySelector('.idiomas').addEventListener('focusin', atualizar);
}
