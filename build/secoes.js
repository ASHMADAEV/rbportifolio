import { pagina } from './idiomas.js';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contato } from '../src/config/contato.js';
import { sites } from '../src/config/sites.js';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const escapa = (valor) => String(valor)
  .replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll("'", '&#39;');

function cartaoSite(modelo, site, numero) {
  for (const campo of ['titulo', 'categoria', 'descricao', 'link', 'capa', 'alt']) {
    if (!site[campo]?.trim()) throw new Error(`Site ${numero}: falta ${campo}`);
  }
  if (!URL.canParse(site.link) || new URL(site.link).protocol !== 'https:') {
    throw new Error(`Site ${numero}: use o link HTTPS da demonstração`);
  }
  for (const caminho of [site.capa, site.video, site.legendas].filter(Boolean)) {
    if (!/^\/[\w.-]+(?:\/[\w.-]+)*$/.test(caminho) || caminho.includes('..')) {
      throw new Error(`Site ${numero}: mídia deve ser um caminho local em public/`);
    }
  }
  const capa = escapa(site.capa);
  const alt = escapa(site.alt);
  const faixa = site.legendas
    ? `<track kind="captions" src="${escapa(site.legendas)}" srclang="pt-BR" label="Português" default />`
    : '';
  const midia = site.video
    ? `<video controls playsinline preload="none" poster="${capa}" src="${escapa(site.video)}" aria-label="${escapa(site.titulo)} — ${alt}">${faixa}</video>`
    : `<img src="${capa}" width="1280" height="800" alt="${alt}" loading="lazy" decoding="async" />`;
  const campos = { ...site, numero: String(numero).padStart(2, '0') };
  return modelo.replace(/\{\{site\.(\w+)\}\}/g, (_, chave) => chave === 'midia' ? midia : escapa(campos[chave]));
}

export function renderSections(html, { root = raiz, data = contato, demos = sites, stack = [] } = {}) {
  return html.replace(/<!--\s*@secao\s+([\w-]+)\s*-->/g, (_, nome) => {
    if (stack.includes(nome)) throw new Error(`Inclusão circular de seções: ${[...stack, nome].join(' → ')}`);
    let secao = readFileSync(resolve(root, 'src/sections', `${nome}.html`), 'utf8');
    if (nome === 'contato') {
      secao = secao.replace(/\{\{contato\.([\w]+)\}\}/g, (_, chave) => {
        if (!Object.hasOwn(data, chave)) throw new Error(`Contato não configurado: ${chave}`);
        return escapa(data[chave]);
      });
    }
    if (nome === 'projetos') {
      const modelo = readFileSync(resolve(root, 'src/sections/site.html'), 'utf8');
      const anteriores = secao.match(/<li class="projeto"/g)?.length ?? 0;
      secao = secao.replace('<!-- @sites -->', () =>
        demos.map((site, i) => cartaoSite(modelo, site, anteriores + i + 1)).join('\n'));
    }
    return renderSections(secao, { root, data, demos, stack: [...stack, nome] });
  });
}

export function isSectionFile(file, root = raiz) {
  const normaliza = (p) => p.replaceAll('\\', '/');
  const pasta = normaliza(resolve(root, 'src/sections') + sep);
  return normaliza(file).startsWith(pasta) && file.endsWith('.html');
}

let basePublica = '/';
export const secoes = () => ({
  name: 'secoes',
  configResolved(config) { basePublica = config.base; },
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      const idioma = ctx.path.split('/')[1];
      if (html.includes('<!-- @pagina -->')) html = readFileSync(resolve(raiz, 'index.html'), 'utf8');
      return pagina(renderSections(html), ['fr', 'pt'].includes(idioma) ? idioma : 'en', basePublica);
    },
  },
  configureServer(server) {
    server.watcher.add(resolve(raiz, 'src/sections'));
  },
  handleHotUpdate({ file, server }) {
    if (isSectionFile(file)) server.ws.send({ type: 'full-reload' });
  },
});
