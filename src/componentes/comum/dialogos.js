/* =====================================================================
   DIALOGOS.JS — modal, confirmação, toast e "botão carregando"
   ===================================================================== */
import { esc } from "../../utils/seguranca.js";
import { icone } from "./icones.js";

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

/* ---------------- Toast (aviso rápido) ---------------- */
export function toast(msg, tipo = "") {
  let box = $(".toasts");
  if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); document.body.append(box); }
  const t = document.createElement("div");
  t.className = `toast ${tipo}`;
  t.textContent = msg;
  box.append(t);
  setTimeout(() => { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(() => t.remove(), 300); }, 3600);
}

/* ---------------- Modal ----------------
   abrirModal({ titulo, html, aoAbrir(el, fechar), aoFechar, largo })
   Fecha com ESC, clique fora ou no X. Devolve a função fechar(). */
export function abrirModal({ titulo, html, aoAbrir, aoFechar, largo = false }) {
  const fundo = document.createElement("div");
  fundo.className = "modal-fundo";
  fundo.innerHTML = `
    <div class="modal ${largo ? "largo" : ""}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-cabecalho"><h2>${esc(titulo)}</h2><button class="modal-fechar" aria-label="Fechar">${icone.mais.replace("<path", '<path transform="rotate(45 12 12)"')}</button></div>
      <div class="modal-corpo">${html}</div>
    </div>`;
  const anterior = document.activeElement;
  let fechado = false;
  const fechar = () => {
    if (fechado) return;
    fechado = true;
    fundo.remove();
    document.removeEventListener("keydown", tecla);
    if (!$(".modal-fundo")) document.body.style.overflow = "";
    anterior?.focus?.();
    aoFechar?.();
  };
  const tecla = (e) => { if (e.key === "Escape" && fundo === [...document.querySelectorAll(".modal-fundo")].pop()) fechar(); };
  fundo.addEventListener("mousedown", (e) => { if (e.target === fundo) fechar(); });
  $(".modal-fechar", fundo).addEventListener("click", fechar);
  document.addEventListener("keydown", tecla);
  document.body.append(fundo);
  document.body.style.overflow = "hidden";
  const modal = $(".modal", fundo);
  aoAbrir?.(modal, fechar);
  if (matchMedia("(min-width: 700px)").matches) $("input, select, textarea, [contenteditable]", modal)?.focus();
  return fechar;
}

/** Confirmação. Devolve Promise<boolean>. */
export function confirmar(mensagem, { titulo = "Confirmar", botao = "Confirmar", perigo = false } = {}) {
  return new Promise((resolve) => {
    let resposta = false;
    abrirModal({
      titulo,
      html: `<p style="font-size:15px;line-height:1.55">${esc(mensagem)}</p>
        <div class="modal-acoes"><button class="btn btn-texto" data-nao>Voltar</button>
        <button class="btn ${perigo ? "btn-perigo" : "btn-escuro"}" data-sim>${esc(botao)}</button></div>`,
      aoAbrir: (el, fechar) => {
        $("[data-nao]", el).onclick = fechar;
        $("[data-sim]", el).onclick = () => { resposta = true; fechar(); };
      },
      aoFechar: () => resolve(resposta),
    });
  });
}

/* ---------------- Botão com "Aguarde…" ----------------
   Uso: if ((await comCarregando(botao, () => api.algo())) === FALHA) return; */
export const FALHA = Symbol("falha");
export async function comCarregando(botao, acao) {
  const texto = botao?.innerHTML;
  if (botao) { botao.disabled = true; botao.innerHTML = "Aguarde…"; }
  try { return await acao(); }
  catch (e) { toast(e.message, "erro"); return FALHA; }
  finally { if (botao?.isConnected) { botao.disabled = false; botao.innerHTML = texto; } }
}

/* ---------------- Animações ---------------- */
/** Elementos com .revelar aparecem suavemente ao entrar na tela */
export function revelar(raiz = document) {
  const itens = $$(".revelar:not(.visivel)", raiz);
  if (!("IntersectionObserver" in window)) return itens.forEach((el) => el.classList.add("visivel"));
  const obs = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visivel"); obs.unobserve(e.target); }
  }), { threshold: 0.08 });
  itens.forEach((el, i) => { el.style.transitionDelay = `${Math.min(i % 6, 5) * 60}ms`; obs.observe(el); });
}

/** Número que "conta" até o valor final */
export function contarAte(el, valor, formatar, duracao = 900) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = formatar(valor); return; }
  const inicio = performance.now();
  const passo = (agora) => {
    const p = Math.min(1, (agora - inicio) / duracao);
    el.textContent = formatar(valor * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}
