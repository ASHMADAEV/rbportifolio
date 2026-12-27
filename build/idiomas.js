import textos from './traducoes.json' with { type: 'json' };
import { contato } from '../src/config/contato.js';

const origem = 'https://rbportifolio.vercel.app';
export const idiomas = {
  en: {
    path: '/', lang: 'en', locale: 'en_US', nome: 'English',
    titulo: 'Rodrigo Barbosa | Web development, networks and AI automation',
    descricao: 'Web and software development, network administration and AI automation for businesses in Brazil, France and abroad. Discuss your project with Rodrigo Barbosa.',
    mensagem: 'Hi Rodrigo, I found your portfolio and would like to discuss a project.',
    assunto: 'Project enquiry',
  },
  fr: {
    path: '/fr/', lang: 'fr', locale: 'fr_FR', nome: 'Français',
    titulo: 'Rodrigo Barbosa | Développement web, réseaux et IA',
    descricao: 'Développement web et logiciel, administration réseau et automatisation par IA pour les entreprises en France, au Brésil et à l’international. Parlons de votre projet.',
    mensagem: 'Bonjour Rodrigo, j’ai découvert votre portfolio et je souhaite vous parler de mon projet.',
    assunto: 'Demande de projet',
  },
  pt: {
    path: '/pt/', lang: 'pt-BR', locale: 'pt_BR', nome: 'Português do Brasil',
    titulo: 'Rodrigo Barbosa | Desenvolvimento web, redes e automação com IA',
    descricao: 'Desenvolvimento web e de software, administração de redes e automação com IA para empresas no Brasil, na França e no exterior. Fale com Rodrigo Barbosa.',
    mensagem: new URL(contato.whatsapp).searchParams.get('text'),
    assunto: 'Novo projeto',
  },
};

export function pagina(html, idioma, base = '/') {
  const atual = idiomas[idioma];
  const url = origem + atual.path;
  const alternativas = Object.values(idiomas);
  const links = alternativas.map(({ path, lang, nome }) =>
    `<a href="${base}${path.slice(1)}" hreflang="${lang}" lang="${lang}" aria-label="${nome}"${atual.lang === lang ? ' aria-current="page"' : ''}>${lang.toUpperCase()}</a>`
  ).join('<span aria-hidden="true">/</span>');
  const pessoa = {
    '@context': 'https://schema.org', '@type': 'Person', '@id': origem + '/#rodrigo',
    name: 'Rodrigo Barbosa', url, image: origem + '/img/kairo-perfil.webp',
    sameAs: [contato.github, contato.linkedin],
  };
  const meta = `<title>${atual.titulo}</title>
  <meta name="description" content="${atual.descricao}" />
  <link rel="canonical" href="${url}" />
  ${alternativas.map(i => `<link rel="alternate" hreflang="${i.lang}" href="${origem}${i.path}" />`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${origem}/" />
  <meta property="og:type" content="profile" />
  <meta property="og:locale" content="${atual.locale}" />
  <meta property="og:title" content="${atual.titulo}" />
  <meta property="og:description" content="${atual.descricao}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${pessoa.image}" />
  <meta property="og:image:alt" content="Rodrigo Barbosa" />
  <script type="application/ld+json">${JSON.stringify(pessoa)}</script>`;

  // Tradução de nós de texto e atributos das seções antes de o Vite processar o HTML.
  const traduz = chave => textos[chave]?.[idioma] ?? chave;
  const corpo = html.indexOf('<header');
  const secoes = html.slice(corpo).replace(/(?:aria-label|alt|placeholder|data-busca|title|data-label)="([^"]+)"|>([^<>]+)(?=<)/g,
    (trecho, atributo, texto) => {
      const chave = (atributo || texto).trim();
      return trecho.replace(chave, () => traduz(chave));
    });
  const zap = mensagem => contato.whatsapp.split('?')[0] + '?text=' + encodeURIComponent(mensagem);
  const servicos = [...secoes.matchAll(/<h3 data-servico[^>]*>([^<]+)/g)].map(m => m[1]);
  return (html.slice(0, corpo) + secoes)
    .replace('lang="pt-BR"', `lang="${atual.lang}"`)
    .replace('<!-- @seo -->', () => meta)
    .replace('<!-- @idiomas -->', links)
    .replaceAll(contato.whatsapp, zap(atual.mensagem))
    .replace(/href="\{\{servico\.(\d+)\}\}"/g, (_, i) =>
      `aria-label="WhatsApp · ${servicos[i]}" href="${zap(atual.mensagem + ' ' + servicos[i] + '.')}"`)
    .replaceAll(`href="mailto:${contato.email}"`, `href="mailto:${contato.email}?subject=${encodeURIComponent(atual.assunto)}&amp;body=${encodeURIComponent(atual.mensagem)}"`)
    .replace('class="form__corpo"', `class="form__corpo" data-assunto="${atual.assunto}"`);
}
