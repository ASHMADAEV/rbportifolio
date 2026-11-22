# Deploy e validação

## Publicação estática

1. Instale com `npm ci`, usando Node compatível com `package.json`.
2. Execute `npm run check`.
3. Revise a página com `npm run preview`.
4. Publique **somente o conteúdo de `dist/`** no diretório público da hospedagem, ou selecione `dist` como saída na integração Git.

Não publique a raiz do repositório. `backups/`, `tools/`, `arquivos/`, `fonte/`, arquivos de configuração e `node_modules/` não fazem parte do site.

As rotas são âncoras de uma única página; não é necessário fallback de SPA para redirecionar caminhos inexistentes a `index.html`. Nenhuma variável secreta é necessária. Não coloque credenciais em `src/`, `public/` ou variáveis `VITE_*`: elas ficam visíveis ao visitante.

Os recursos compilados em `assets/` têm nomes com hash e podem receber cache longo. Evite cache longo para `index.html`; ele deve apontar para a versão atual dos recursos. Imagens em `img/` conservam seus nomes: ao substituí-las, invalide o cache ou renomeie-as e atualize as referências.

## Hospedagem em subpasta

Exemplo para publicar em `/portfolio/`:

```sh
npm run build -- --base=/portfolio/
node scripts/check-dist.mjs /portfolio/
```

O Vite ajusta os recursos do HTML e o logo da abertura usa `import.meta.env.BASE_URL`. Para voltar à raiz, execute `npm run check` novamente. Cada build substitui a saída anterior.

## Checklist visual ainda necessário

- Chrome e Safari, em 1456 × 840 e 390 × 844, e uma largura intermediária de tablet.
- Com e sem `?pronto`; nenhuma decoração aparece antes da montagem.
- Tour, replay, velocidades 2× e 4× e rolagem rápida durante a montagem.
- Accordion da Trajetória: cliques rápidos, exclusividade, Tab e conteúdo fechado sem foco.
- Filtros, faixa das ferramentas, comparador, gráfico e formulário.
- Movimento reduzido, foco visível e console sem erros.
- Nenhuma rolagem horizontal; descrições e endereço de e-mail sem cortes.
- Links de WhatsApp com número/mensagem corretos e destinos de e-mail, GitHub e LinkedIn.

Os testes automatizados de estrutura não confirmam identidade dos perfis externos, entrega de mensagens ou aparência visual.

## Reversão desta reorganização

Backup anterior: `backups/preparacao-deploy-2026-11-22_17-56-48/`.

Ele guarda os arquivos de código, configurações e guias antes da reorganização. Para reverter sem substituir outras seções, restaure **somente** estes arquivos do backup nos mesmos caminhos:

- `vite.config.js`, `package.json`, `package-lock.json`, `.gitignore`, `AGENTS.md` e `CLAUDE.md`;
- `src/motion/enxame.js` e `src/sections/contato.css`;
- `src/contato.config.js` (o caminho antigo da configuração).

Mova `docs/COMECE-AQUI.md` e `docs/PROMPT.md` de volta para a raiz; mova `tools/local/_tmp/` e `tools/local/scratch/` de volta para os caminhos antigos. Os temporários foram apenas movidos, sem exclusão.

Os arquivos novos em `build/`, `scripts/`, `tests/`, `src/config/`, `.github/workflows/ci.yml`, `.nvmrc`, `.editorconfig`, `README.md` e este guia não existiam no backup. Guarde-os separadamente caso queira desfazer completamente a organização. Após restaurar `vite.config.js` e `package.json`, eles deixam de integrar o build antigo. Execute `npm run build` para recriar `dist/`.

Restaurar um arquivo também substitui eventuais alterações feitas nele depois deste backup; compare antes se já houver trabalho posterior. Não restaure `src/` inteiro por cima do projeto.
