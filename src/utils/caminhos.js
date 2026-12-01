/* =====================================================================
   CAMINHOS.JS — endereços de páginas e imagens
   ---------------------------------------------------------------------
   import.meta.env.BASE_URL é preenchido pelo Vite com o "base" do
   vite.config.js ("/" no computador, "/nome-do-repo/" no GitHub Pages).
   Usando estas funções, nenhum link quebra quando o site muda de lugar.
   ===================================================================== */
export const BASE = import.meta.env.BASE_URL;

/** Página do site: rota("cliente/agendar.html") */
export const rota = (caminho) => BASE + caminho;

/** Imagem salva no banco: caminho público ("img/x.svg") ou foto enviada ("data:...") */
export function urlImagem(src) {
  if (!src) return "";
  if (/^(data:|https?:|blob:)/.test(src)) return src;
  return BASE + src;
}
