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
  config/       Dados de contato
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

## Pendências de conteúdo antes de publicar

Os projetos Balcão Ágil, Cobrança Leve e Medidor e suas telas continuam sendo conteúdo da demo. As telas são imagens geradas; o wireframe corresponde somente ao primeiro projeto. Os números do hero e a série marcada “Demo” no gráfico precisam ser revisados antes de serem apresentados como resultados reais. A foto da demo original representa uma pessoa que não existe; o retrato e a marca já foram substituídos nesta personalização, mas a origem e a versão final das imagens devem ser confirmadas antes da publicação.

O formulário abre o aplicativo de e-mail do visitante via `mailto:`. Não envia mensagens por servidor nem confirma entrega. WhatsApp, GitHub e LinkedIn abrem os serviços externos.
