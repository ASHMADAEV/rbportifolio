import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contato } from '../src/config/contato.js';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const escapa = (valor) => String(valor)
  .replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll("'", '&#39;');

export function renderSections(html, { root = raiz, data = contato, stack = [] } = {}) {
  return html.replace(/<!--\s*@secao\s+([\w-]+)\s*-->/g, (_, nome) => {
    if (stack.includes(nome)) throw new Error(`Inclusão circular de seções: ${[...stack, nome].join(' → ')}`);
    let secao = readFileSync(resolve(root, 'src/sections', `${nome}.html`), 'utf8');
    if (nome === 'contato') {
      secao = secao.replace(/\{\{contato\.([\w]+)\}\}/g, (_, chave) => {
        if (!Object.hasOwn(data, chave)) throw new Error(`Contato não configurado: ${chave}`);
        return escapa(data[chave]);
      });
    }
    return renderSections(secao, { root, data, stack: [...stack, nome] });
  });
}

export function isSectionFile(file, root = raiz) {
  const normaliza = (p) => p.replaceAll('\\', '/');
  const pasta = normaliza(resolve(root, 'src/sections') + sep);
  return normaliza(file).startsWith(pasta) && file.endsWith('.html');
}

export const secoes = () => ({
  name: 'secoes',
  transformIndexHtml: { order: 'pre', handler: (html) => renderSections(html) },
  configureServer(server) {
    server.watcher.add(resolve(raiz, 'src/sections'));
  },
  handleHotUpdate({ file, server }) {
    if (isSectionFile(file)) server.ws.send({ type: 'full-reload' });
  },
});
