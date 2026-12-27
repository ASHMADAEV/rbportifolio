# Rodrigo Barbosa · Portfólio

Site estático com Vite, HTML por seção e animações GSAP. Fontes locais pelo Fontsource; sem backend ou credenciais para servir a página.

## Desenvolvimento

Use uma versão do Node compatível com `package.json` (a CI usa Node 22).

```sh
npm ci
npm run dev
```

Abra `http://localhost:5300`. `?pronto` mostra a página montada; movimento reduzido também desativa os agentes.

## Estrutura

```text
src/
  config/       Dados de contato e demonstrações de sites
  sections/     HTML e CSS de cada seção
  styles/       Tokens e estilos compartilhados
  motion/       Enxame, navegação e interações
  main.js       Entrada da aplicação
build/          Plugin de composição das seções
scripts/        Verificações de sintaxe e da saída de produção
tests/          Testes do build e da configuração
public/         Somente arquivos públicos que serão publicados
docs/           Guia de deploy e instruções originais da demo
tools/local/    Ferramentas e temporários locais, fora do Git
backups/        Cópias locais para reversão, fora do Git
arquivos/       Material de referência original, fora do Git
fonte/          Originais das imagens, fora do Git
dist/           Site compilado, fora do Git
```

As seções mantêm HTML e CSS juntos de propósito. Não edite `dist/`: ela é recriada a cada build. Somente os arquivos de `public/` e os recursos compilados entram no deploy.

## Verificação e produção

```sh
npm run check
npm run preview
```

`check` verifica sintaxe, testes, build, recursos locais, âncoras, IDs, controles e placeholders. A CI executa a mesma sequência; isso não substitui testes visuais de teclado, celular e animações.

Para publicar, configure `npm ci` como instalação, `npm run check` como build e `dist` como diretório de saída. O site é estático; não precisa executar `npm run dev` no servidor.

Veja [deploy e validação](docs/DEPLOY.md) para subpastas, limitações e restauração do backup.

## Alterações de conteúdo

- Contatos: `src/config/contato.js`. O plugin injeta os valores no HTML, inclusive sem JavaScript. O formulário lê o endereço gerado no próprio `action`.
- Textos: `src/sections/<nome>.html`.
- Cores e escalas: `src/styles/tokens.css`.
- Imagens publicadas: `public/img/`.

Preserve os atributos `data-camada`, `data-montagem`, `data-duplica`, `data-ajusta` e `data-teste`. As regras completas estão no [AGENTS.md](AGENTS.md).

## Sites interativos

Mantenha a lista em `src/config/sites.js` vazia até ter os textos, a demonstração funcionando e os arquivos próprios ou autorizados. Para cada site, acrescente um objeto com estes campos de texto.

| Campo | Conteúdo |
|---|---|
| `titulo` | Nome da demonstração |
| `categoria` | Tipo de experiência, como animação, narrativa cinematográfica ou 3D |
| `descricao` | Uma frase sobre o que a pessoa pode explorar |
| `link` | URL HTTPS da demonstração, conferida em desktop e celular |
| `capa` | Caminho local a partir de `/` para um WebP de 1280 × 800 em `public/img/`. Também serve de pôster do vídeo |
| `alt` | Descrição visual da capa |
| `video` | Opcional. Caminho local para o clipe em `public/video/`. Prefira MP4 com H.264 |
| `legendas` | Caminho local para WebVTT em português quando houver fala ou sons relevantes |

Use nomes de arquivo sem espaços ou acentos. Omita o prefixo `public` nos caminhos. O plugin em `build/secoes.js` preenche `src/sections/site.html` antes da montagem. O vídeo tem controles nativos, reprodução na página e início manual. O link fica separado dos controles. Sem vídeo, aparece a capa.

Execute `npm run check` para validar os campos e a presença dos arquivos locais. Verifique manualmente as permissões de uso, o destino do link, o enquadramento e as legendas antes de publicar.

## Pendências de conteúdo antes de publicar

Balcão Ágil, Cobrança Leve e Medidor são conceitos visuais da demo. As telas são imagens geradas. O wireframe corresponde apenas ao Balcão Ágil. O gráfico mostra uma série simulada. O hero apresenta áreas de atuação.

A foto da demo original representa uma pessoa que não existe. O retrato e a marca já foram substituídos nesta personalização. Confirme a origem, a autorização de uso e a versão final de ambos, assim como a bio, a formação, os cargos, os períodos da trajetória e os prazos de atendimento.

O formulário abre o aplicativo de e-mail do visitante via `mailto:`. Não envia mensagens por servidor nem confirma entrega. WhatsApp, GitHub e LinkedIn abrem os serviços externos.

## Idiomas e prévia

O Vite monta HTML em inglês em `/`, francês em `/fr/` e português brasileiro em `/pt/`. Use `?pronto` para revisar sem a montagem. As seções em `src/sections/` fornecem o texto em português. Ao editar uma frase ou atributo, atualize também a chave correspondente em `build/traducoes.json`. Os textos de interação ficam em `src/motion/`.

Se o domínio mudar, revise `build/idiomas.js`, `public/sitemap.xml` e `public/robots.txt`. O formulário prepara um rascunho no aplicativo de e-mail do visitante.
