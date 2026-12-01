/* =====================================================================
   SEGURANCA.JS — proteção contra XSS
   ---------------------------------------------------------------------
   Sempre que um texto digitado por alguém (nome, observação...) for
   colocado dentro de HTML, ele passa por esc(). Sem isso, uma cliente
   poderia se cadastrar com o nome  <img src=x onerror="roubar()">  e o
   código rodaria no painel da dona. Esse ataque se chama XSS.
   (Em frameworks como React isso é automático; aqui fazemos na mão.)
   ===================================================================== */
export function esc(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

/** Só aceita voltar para páginas do próprio site (evita "open redirect") */
export function destinoSeguro(valor, padrao) {
  return valor && /^[\w-]+\.html([?#][\w=&%.-]*)?$/.test(valor) ? valor : padrao;
}
