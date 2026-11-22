import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderSections, isSectionFile } from '../build/secoes.js';
import { contato } from '../src/config/contato.js';

test('compõe a página com todos os destinos e sem marcas pendentes', () => {
  const html = renderSections(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  assert.doesNotMatch(html, /<!--\s*@secao|\{\{contato\./);
  for (const id of ['topo', 'projetos', 'sobre', 'trajetoria', 'contato']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes('mailto:admin@esytechcreative.com'));
});

test('renderização escapa atributos e rejeita contatos sem configuração', () => {
  const data = { ...contato, email: 'a&b"<test>@example.com' };
  const html = renderSections('<!-- @secao contato -->', { data });
  assert.ok(html.includes('a&amp;b&quot;&lt;test&gt;@example.com'));
  assert.throws(() => renderSections('<!-- @secao contato -->', { data: {} }), /Contato não configurado/);
});

test('interrompe inclusão circular com erro explicativo', () => {
  assert.throws(() => renderSections('<!-- @secao sobre -->', { stack: ['sobre'] }), /Inclusão circular/);
});

test('reconhece alterações de HTML em caminhos Windows e POSIX', () => {
  const file = resolve('src/sections/sobre.html');
  assert.equal(isSectionFile(file.replaceAll('\\', '/')), true);
  assert.equal(isSectionFile(file.replaceAll('/', '\\')), true);
  assert.equal(isSectionFile(resolve('src/sections/sobre.css')), false);
  assert.equal(isSectionFile(resolve('arquivos/site/src/sections/sobre.html')), false);
});

test('WhatsApp conserva o número e a mensagem em todos os usos', () => {
  const url = new URL(contato.whatsapp);
  assert.equal(url.origin, 'https://wa.me');
  assert.equal(url.pathname, '/5521967188404');
  assert.equal(url.searchParams.get('text'), 'Olá, encontrei seu portfólio RODRIGO e gostaria de conversar sobre um projeto.');
  const html = renderSections('<!-- @secao contato -->');
  assert.equal(html.split(`href="${contato.whatsapp}"`).length - 1, 3);
});
