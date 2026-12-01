/* =====================================================================
   VITE.CONFIG.JS — configuração do Vite
   ---------------------------------------------------------------------
   - root: as páginas HTML ficam em src/paginas (cliente/ e painel/)
   - publicDir: arquivos copiados sem alteração (imagens, fontes, PWA)
   - base: caminho onde o site vai morar. Local é "/".
     No GitHub Pages o site fica numa subpasta, então rodamos:
       BASE=/nome-do-repositorio/ npm run build
   - build.rollupOptions.input: o Vite precisa saber TODAS as páginas
     (site com várias páginas = "multi-page app")
   ===================================================================== */
import { defineConfig } from "vite";
import { resolve } from "node:path";
import { readdirSync } from "node:fs";

const raizPaginas = resolve(__dirname, "src/paginas");

// Encontra todos os .html dentro de src/paginas automaticamente
function paginasHtml(pasta, base = "") {
  const entradas = {};
  for (const item of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = resolve(pasta, item.name);
    if (item.isDirectory()) Object.assign(entradas, paginasHtml(caminho, `${base}${item.name}/`));
    else if (item.name.endsWith(".html")) entradas[`${base}${item.name.replace(".html", "")}`] = caminho;
  }
  return entradas;
}

export default defineConfig({
  root: raizPaginas,
  base: process.env.BASE || "/",
  publicDir: resolve(__dirname, "public"),
  server: { port: 5173, open: "/cliente/inicio.html", fs: { allow: [__dirname] } },
  build: {
    // "await" fora de função (usado nas páginas) precisa de navegador atual:
    // Chrome 89+, Safari 15+, Firefox 89+ — qualquer celular dos últimos anos.
    target: "es2022",
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: true,
    rollupOptions: { input: paginasHtml(raizPaginas) },
  },
});
