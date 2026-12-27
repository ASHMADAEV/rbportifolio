import { frase } from './idioma.js';
// Componentes das seções: filtro e busca dos projetos, faixa das ferramentas, comparador de conceito, sanfona da
// trajetória, replay. Funcionam sozinhos, com ou sem enxame. Quando a pessoa mexe num deles (ponteiro ou teclado),
// o grupo ganha data-tocado e os agentes não o testam mais.
import { gsap } from 'gsap';

const raiz = document.documentElement;
const marcaToque = (el) => {
  const f = () => { el.dataset.tocado = ''; };
  el.addEventListener('pointerdown', f);
  el.addEventListener('keydown', f);
};
const sem = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// A busca usa o conteúdo original, antes da digitação e das cópias do enxame.
function projetos(sec) {
  const grupo = sec.querySelector('.filtro');
  const bts = [...grupo.querySelectorAll('[data-filtro]')];
  const grade = sec.querySelector('.projetos__grade');
  const cards = [...grade.children].map((el) => ({
    el,
    texto: sem(`${el.dataset.busca ?? ''} ${el.textContent}`).replace(/\s+/g, ' '),
    video: el.querySelector('video'),
  }));
  const campo = sec.querySelector('.busca__campo');
  const vazioTexto = sec.querySelector('[data-vazio-texto]');
  const limpa = sec.querySelector('.projetos__limpa');
  const nota = sec.querySelector('.projetos__nota');
  let filtro = 'todos';
  function aplica(tipo) {
    sec.dispatchEvent(new Event('antesdefiltrar', { bubbles: true }));
    filtro = tipo;
    bts.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
    const termos = sem(campo.value).split(/\s+/);
    let temCategoria = false;
    let temResultado = false;
    let temConceito = false;
    for (const { el, texto, video } of cards) {
      const pertence = filtro === 'todos' || el.dataset.tipo === filtro;
      const visivel = pertence && termos.every((t) => texto.includes(t));
      el.hidden = !visivel;
      if (!visivel) video?.pause();
      temCategoria ||= pertence;
      temResultado ||= visivel;
      temConceito ||= visivel && el.dataset.tipo !== 'sites';
    }
    grade.hidden = !temResultado;
    grade.scrollLeft = 0;
    nota.hidden = !temConceito;
    limpa.hidden = temResultado;
    const mensagem = temCategoria
      ? frase('No matching projects in this selection.', 'Aucun projet ne correspond à cette recherche.', 'Nenhum projeto corresponde à busca nesta seleção.')
      : frase('No demos in this category yet.', 'Aucune démo dans cette catégorie pour le moment.', 'Ainda não há demonstrações nesta categoria.');
    const aviso = temResultado ? '' : mensagem;
    if (vazioTexto.textContent !== aviso) vazioTexto.textContent = aviso;
  }
  bts.forEach((b) => b.addEventListener('click', (e) => {
    if (e.isTrusted) grupo.dataset.tocado = '';
    aplica(b.dataset.filtro);
  }));
  campo.addEventListener('input', () => {
    grupo.dataset.tocado = '';
    aplica(filtro);
  });
  limpa.addEventListener('click', () => {
    grupo.dataset.tocado = '';
    campo.value = '';
    aplica('todos');
    campo.focus();
  });
  sec.addEventListener('focusin', () => { grupo.dataset.tocado = ''; });
  grade.addEventListener('play', () => { grupo.dataset.tocado = ''; }, true);
  marcaToque(grupo);
}

// faixa das ferramentas: corre devagar para a esquerda; pausa, setas (um logo por vez) e "ver todas" (vira grade).
// Enquanto os agentes ainda montam os logos, ela fica parada (as caixas são medidas no lugar).
function ferramentas(el) {
  const trilho = el.querySelector('.ferramentas__trilho');
  const orig = [...trilho.children];
  for (const li of orig) {
    const c = li.cloneNode(true);
    c.removeAttribute('data-camada');
    c.setAttribute('aria-hidden', 'true');
    trilho.append(c);
  }
  const pausa = el.querySelector('.ferramentas__pausa');
  const todas = el.querySelector('.ferramentas__todas');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0;
  let parado = reduz;
  let empurra = null;
  const largura = () => trilho.scrollWidth / 2;
  const passo = () => orig[0].getBoundingClientRect().width;
  const pronto = () => !raiz.classList.contains('monta') || orig.every((li) => li.classList.contains('c-pronta'));
  const visivel = { v: false };
  new IntersectionObserver(([e]) => (visivel.v = e.isIntersecting)).observe(el);
  const poe = () => {
    const w = largura();
    x = ((x % w) + w) % w;
    trilho.style.transform = `translate3d(${-x}px, 0, 0)`;
  };
  gsap.ticker.add((_, dt) => {
    if (!visivel.v || el.classList.contains('todas') || empurra || parado || !pronto()) return;
    x += (dt / 1000) * 28;
    poe();
  });
  const pausar = pausa.ariaLabel;
  const continuar = frase('Resume scrolling', 'Reprendre le défilement', 'Continuar a faixa');
  const verTodas = todas.querySelector('.ferramentas__todas-t').textContent;
  if (reduz) { pausa.ariaPressed = 'true'; pausa.ariaLabel = continuar; }
  pausa.addEventListener('click', () => {
    parado = !parado;
    pausa.setAttribute('aria-pressed', String(parado));
    pausa.setAttribute('aria-label', parado ? continuar : pausar);
  });
  el.querySelectorAll('[data-passo]').forEach((b) => b.addEventListener('click', () => {
    const o = { x };
    empurra?.kill();
    empurra = gsap.to(o, {
      x: x + Number(b.dataset.passo) * passo(),
      duration: 0.5,
      ease: 'power3.out',
      onUpdate: () => { x = o.x; poe(); },
      onComplete: () => (empurra = null),
    });
  }));
  todas.addEventListener('click', () => {
    const abre = !el.classList.contains('todas');
    el.classList.toggle('todas', abre);
    todas.setAttribute('aria-expanded', String(abre));
    todas.querySelector('.ferramentas__todas-t').textContent = abre ? frase('Show less', 'Réduire', 'Ver menos') : verTodas;
    if (!abre) poe();
  });
}

// comparador: input range por cima de tudo (arrastar, clicar, setas do teclado); el.__poe(p) deixa o agente arrastar
function comparador(el) {
  const range = el.querySelector('.comp__range');
  el.__p = 50;
  el.__poe = (p) => {
    el.__p = Math.max(0, Math.min(100, p));
    el.style.setProperty('--p', `${el.__p}%`);
    range.value = String(Math.round(el.__p));
  };
  range.addEventListener('input', () => el.__poe(Number(range.value)));
  marcaToque(el);
}

// Trajetória: retoma a altura atual em cada clique, sem filas de animação.
function sanfona(lista) {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)');
  const cabs = [...lista.querySelectorAll('.sanfona__cab')];
  const corpos = new Map(cabs.map((cab) => [cab, lista.querySelector(`#${cab.getAttribute('aria-controls')}`)]));
  const finaliza = (corpo, aberto) => {
    corpo.hidden = !aberto;
    gsap.set(corpo, { clearProps: 'height,opacity,overflow' });
  };
  const estado = (cab, aberto, anima = true) => {
    const corpo = corpos.get(cab);
    gsap.killTweensOf(corpo);
    cab.setAttribute('aria-expanded', String(aberto));
    if (!aberto && corpo.contains(document.activeElement)) cab.focus({ preventScroll: true });
    corpo.inert = !aberto;
    corpo.setAttribute('aria-hidden', String(!aberto));
    if (!anima || reduz.matches) return finaliza(corpo, aberto);
    if (corpo.hidden && !aberto) return;
    const altura = corpo.hidden ? 0 : corpo.getBoundingClientRect().height;
    const opacidade = corpo.hidden ? 0 : Number(getComputedStyle(corpo).opacity);
    corpo.hidden = false;
    gsap.set(corpo, { height: altura, opacity: opacidade, overflow: 'hidden' });
    gsap.to(corpo, {
      height: aberto ? 'auto' : 0,
      opacity: aberto ? 1 : 0,
      duration: 0.3,
      ease: 'power2.inOut',
      onComplete: () => finaliza(corpo, aberto),
    });
  };
  cabs.forEach((cab) => {
    estado(cab, cab.getAttribute('aria-expanded') === 'true', false);
    cab.addEventListener('click', (e) => {
      if (e.isTrusted) lista.dataset.tocado = '';
      const abre = cab.getAttribute('aria-expanded') !== 'true';
      cabs.forEach((c) => {
        const aberto = c === cab && abre;
        if (aberto !== (c.getAttribute('aria-expanded') === 'true')) estado(c, aberto);
      });
    });
  });
  reduz.addEventListener('change', () => {
    cabs.forEach((cab) => estado(cab, cab.getAttribute('aria-expanded') === 'true', false));
  });
  marcaToque(lista);
}

// formulário: monta o e-mail com o que a pessoa escreveu
function formulario(form) {
  for (const campo of form.querySelectorAll('[required]')) {
    campo.addEventListener('input', () => campo.setCustomValidity(''));
    campo.addEventListener('invalid', () => campo.setCustomValidity(campo.validity.typeMismatch
      ? frase('Enter a valid email address.', 'Saisissez une adresse e-mail valide.', 'Informe um e-mail válido.')
      : frase('Please fill in this field.', 'Veuillez remplir ce champ.', 'Preencha este campo.')));
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const corpo = `Nome: ${d.get('nome')}\nE-mail: ${d.get('email')}\n\nO que se repete:\n${d.get('tarefa')}`;
    location.href = `${form.getAttribute('action')}?subject=${encodeURIComponent(form.dataset.assunto)}&body=${encodeURIComponent(corpo)}`;
  });
}

export function interface_() {
  document.querySelectorAll('.projetos').forEach(projetos);
  document.querySelectorAll('.ferramentas').forEach(ferramentas);
  document.querySelectorAll('.comp').forEach(comparador);
  document.querySelectorAll('#trajetoria .sanfona').forEach(sanfona);
  document.querySelectorAll('.form__corpo').forEach(formulario);
  // o play do card do contato é o "montar de novo" da barra
  document.querySelector('.replay__play')?.addEventListener('click', () => document.querySelector('.barra__refaz')?.click());
}
