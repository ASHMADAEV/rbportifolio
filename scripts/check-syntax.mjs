import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

function arquivos(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(pasta, item.name);
    return item.isDirectory() ? arquivos(caminho) : /\.(?:m?js)$/.test(item.name) ? [caminho] : [];
  });
}
const lista = ['vite.config.js', ...['src', 'build', 'scripts', 'tests'].flatMap(arquivos)];
for (const arquivo of lista) execFileSync(process.execPath, ['--check', arquivo], { stdio: 'inherit' });
console.log(`Sintaxe aprovada: ${lista.length} arquivos JavaScript.`);
