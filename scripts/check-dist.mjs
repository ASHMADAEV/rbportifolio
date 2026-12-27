import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const base = process.argv[2] || '/';
const dist = resolve('dist');
let ids;
let total = 0;
function verifica(valor) {
  if (/^(?:https?:|mailto:|tel:|data:)/.test(valor)) return;
  if (valor.startsWith('#')) {
    assert.ok(ids.includes(valor.slice(1)), `Âncora sem destino: ${valor}`);
    return;
  }
  let caminho = valor.split(/[?#]/)[0];
  if (!caminho) return;
  if (caminho.startsWith('/')) {
    assert.ok(caminho.startsWith(base), `Recurso fora da base ${base}: ${caminho}`);
    caminho = caminho.slice(base.length);
  }
  if (!caminho || caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = resolve(dist, decodeURIComponent(caminho));
  assert.ok(arquivo.startsWith(dist + sep), `Recurso fora de dist: ${valor}`);
  assert.ok(existsSync(arquivo), `Recurso ausente: ${valor}`);
  total++;
}
for (const [file, lang] of [['index.html','en'], ['fr/index.html','fr'], ['pt/index.html','pt-BR']]) {
  const html = readFileSync(resolve(dist, file), 'utf8');
  assert.doesNotMatch(html, /<!--\s*@(?:secao|sites|pagina|seo|idiomas)|\{\{(?:contato|site|servico)\./, 'Há placeholders no build');
  ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'IDs duplicados');
  assert.ok(html.includes('lang="' + lang + '"'), file);
  assert.equal(html.match(/rel="alternate"/g)?.length, 4);
  for (const match of html.matchAll(/\b(?:src|poster|href|aria-controls)="([^"]+)"/g)) {
    // aria-controls referencia IDs, não arquivos.
    if (match[0].startsWith('aria-controls')) assert.ok(ids.includes(match[1]), `Controle sem conteúdo: ${match[1]}`);
    else verifica(match[1]);
  }
}
for (const nome of readdirSync(resolve(dist, 'assets')).filter((nome) => nome.endsWith('.css'))) {
  const css = readFileSync(resolve(dist, 'assets', nome), 'utf8');
  for (const match of css.matchAll(/url\((?:"([^"]*)"|'([^']*)'|([^)]*))\)/g)) {
    const valor = (match[1] ?? match[2] ?? match[3]).trim();
    if (valor.startsWith('.') || !/^(?:\/|#|[a-z]+:)/i.test(valor)) verifica(`assets/${valor}`);
    else verifica(valor);
  }
}
for (const pasta of ['backups', 'tools', 'arquivos', 'fonte', 'src', 'node_modules']) {
  assert.equal(existsSync(resolve(dist, pasta)), false, `Pasta interna publicada: ${pasta}`);
}
console.log(`Build verificado: ${total} recursos locais; âncoras, IDs e controles válidos; base ${base}.`);
