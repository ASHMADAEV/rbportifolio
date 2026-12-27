import { gsap } from 'gsap';
import { vai } from './agentes.js';

// O palco e os agentes usam coordenadas do documento. A matriz do grupo
// inclui a inclinação das letras e a escala responsiva do SVG.
export function desenhaMarca(logo, agentes) {
  const letras = logo.querySelector('.enx-logo__letras');
  const caminhos = [...letras.querySelectorAll('path')];
  const [inicio, fim] = logo.querySelectorAll('stop');
  const legenda = logo.querySelector('text');
  const caixa = logo.getBoundingClientRect();
  const cx = caixa.left + scrollX + caixa.width / 2;
  const cy = caixa.top + scrollY + caixa.height / 2;
  const raio = Math.hypot(innerWidth, innerHeight) * 0.62;
  const arco = Math.min(innerHeight * 0.32, caixa.height * 1.65 + 40);
  const tl = gsap.timeline();

  gsap.set(logo, { autoAlpha: 1 });
  gsap.set(letras, { strokeOpacity: 1 });
  gsap.set(legenda, { opacity: 0 });
  inicio.setAttribute('offset', 1);
  fim.setAttribute('offset', 1);

  // Mesma distância para o traço e a ponta da seta, inclusive nas curvas.
  const matriz = letras.getScreenCTM();
  const x0 = scrollX;
  const y0 = scrollY;
  caminhos.forEach((path, i) => {
    const a = agentes[i];
    const comprimento = path.getTotalLength();
    const ponto = (d) => {
      const p = path.getPointAtLength(d).matrixTransform(matriz);
      return { x: p.x + x0, y: p.y + y0 };
    };
    const origem = ponto(0);
    const lado = origem.y < cy - caixa.height * 0.25 ? -1 : 1;
    const chegada = 0.32 + i * 0.035;
    a.x = cx + (origem.x - cx) * 1.65;
    a.y = cy + lado * raio;
    vai(a, origem.x, origem.y, { dur: chegada, ease: 'power2.out' });
    path.style.strokeDasharray = comprimento;
    path.style.strokeDashoffset = comprimento;
    const traco = { d: 0 };
    tl.to(traco, {
      d: comprimento, duration: 0.89, ease: 'sine.inOut',
      onUpdate() {
        const p = ponto(traco.d);
        a.x = p.x;
        a.y = p.y;
        path.style.strokeDashoffset = comprimento - traco.d;
      },
      onComplete() {
        const x = gsap.utils.clamp(x0 + 20, x0 + document.documentElement.clientWidth - 24, cx + (a.x - cx) * 1.1);
        vai(a, x, cy + lado * arco, { dur: 0.38, ease: 'power2.inOut' });
      },
    }, chegada);
  });

  // Os demais se aproximam em dois arcos, deixando a área de leitura livre.
  const apoio = agentes.slice(caminhos.length);
  apoio.forEach((a, i) => {
    const ang = apoio.length === 1 ? Math.PI / 2 : Math.PI * 2 * (i + 0.5) / apoio.length;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    a.x = cx + raio * dx;
    a.y = cy + raio * dy;
    const x = Math.min(innerWidth * 0.44, caixa.width * 0.72) * dx;
    const y = arco * dy;
    vai(a, cx + x, cy + y, { dur: 0.8 + (i % 3) * 0.12, ease: 'power2.out' });
    tl.call(() => vai(a, cx + x * 1.1, cy + y * 1.5, { dur: 0.55 }), [], 1.25);
  });

  // A tinta sobe enquanto os últimos trechos de contorno se fecham.
  tl.to(inicio, { attr: { offset: 0 }, duration: 0.56, ease: 'power1.inOut' }, 0.76)
    .to(fim, { attr: { offset: 0 }, duration: 0.56, ease: 'power1.inOut' }, 0.91)
    .to(letras, { strokeOpacity: 0, duration: 0.24 }, 1.41)
    .to(legenda, { opacity: 1, duration: 0.36, ease: 'power1.out' }, 1.15);
}
