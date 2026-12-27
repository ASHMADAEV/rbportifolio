import { pagina, idiomas } from '../build/idiomas.js';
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

const projetos = (demos) => renderSections('<!-- @secao projetos -->', { demos });

test('sem material, mantém o filtro e não gera cartões de sites', () => {
  const html = projetos([]);
  assert.match(html, /data-filtro="sites"/);
  assert.doesNotMatch(html, /data-tipo="sites"|@sites|\{\{site\./);
});

// Dados só em memória para testar o escape e a estrutura do HTML.
const campos = {
  titulo: '<titulo>', categoria: 'A & B', descricao: '"descricao"',
  link: 'https://example.invalid/', capa: '/img/test.webp', alt: '"capa"',
};

test('cartão de imagem preserva a montagem e escapa os dados', () => {
  const html = projetos([campos]).split('data-tipo="sites"')[1].split('</li>')[0];
  assert.match(html, /data-camada="foto"><img src="\/img\/test.webp".*alt="&quot;capa&quot;"/);
  assert.match(html, /href="https:\/\/example\.invalid\/"/);
  assert.match(html, /&lt;titulo&gt;/);
  assert.match(html, /A &amp; B/);
  assert.match(html, /&quot;descricao&quot;/);
  assert.doesNotMatch(html, /<video|\{\{site\./);
});

test('vídeo tem controles, capa, legendas e link separado', () => {
  const html = projetos([{ ...campos, video: '/video/test.mp4', legendas: '/video/test.vtt' }]);
  const cartao = html.split('data-tipo="sites"')[1].split('</li>')[0];
  assert.match(cartao, /<video controls playsinline preload="none" poster="\/img\/test.webp" src="\/video\/test.mp4" aria-label="[^"]+"/);
  assert.match(cartao, /<track kind="captions" src="\/video\/test.vtt".*<\/video>[\s\S]*<a /);
  assert.doesNotMatch(cartao, /autoplay|<a [^>]*>[\s\S]*<video/);
});

test('rejeita cartões incompletos, links inválidos e mídia externa', () => {
  for (const chave of Object.keys(campos)) {
    assert.throws(() => projetos([{ ...campos, [chave]: ' ' }]), new RegExp('falta ' + chave));
  }
  assert.throws(() => projetos([{ ...campos, link: '#' }]), /HTTPS/);
  assert.throws(() => projetos([{ ...campos, video: '//example.invalid/test.mp4' }]), /local/);
});

test('entrega HTML localizado, metadados recíprocos e canais de contato', () => {
  const modelo = renderSections(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  const origem = 'https://rbportifolio.vercel.app';
  for (const [codigo, atual] of Object.entries(idiomas)) {
    const html = pagina(modelo, codigo);
    assert.ok(html.includes('<html lang="' + atual.lang + '">'));
    assert.ok(html.includes('<link rel="canonical" href="' + origem + atual.path + '"'));
    for (const { lang, path } of Object.values(idiomas)) {
      assert.ok(html.includes('hreflang="' + lang + '" href="' + origem + path + '"'));
    }
    const pessoa = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.deepEqual(pessoa.sameAs, [contato.github, contato.linkedin]);
    assert.equal(pessoa['@type'], 'Person');
    assert.equal(html.match(/<h1\b/g).length, 1);
    assert.equal(html.match(/aria-label="WhatsApp · /g).length, 3);
    assert.ok(html.includes('mailto:' + contato.email + '?subject=' + encodeURIComponent(atual.assunto)));
    assert.ok(html.includes(encodeURIComponent(atual.mensagem)));
    if (codigo !== 'pt') assert.doesNotMatch(html, /Vamos conversar|Como posso ajudar|Sites interativos|Limpar filtros|Projeto, objetivos e prazo/);
  }
});
