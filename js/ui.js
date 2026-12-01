/* =====================================================================
   UI.JS — Ferramentas de interface usadas por todas as telas
   ---------------------------------------------------------------------
   Formatação (dinheiro, telefone), modal, toast, WhatsApp, compressão
   de imagem e o mais importante para segurança: escaparHtml().
   ===================================================================== */

/* Raiz do site, calculada a partir da localização DESTE arquivo.
   Funciona tanto em /index.html quanto em /painel/agenda.html,
   e também no GitHub Pages (que coloca o site numa subpasta). */
export const RAIZ = new URL("../", import.meta.url).href;

/** Converte um caminho salvo no banco ("img/x.svg") em URL utilizável.
    Fotos enviadas no protótipo ficam como "data:image/...". */
export function urlImagem(src) {
  if (!src) return "";
  if (/^(data:|https?:|blob:)/.test(src)) return src;
  return RAIZ + src;
}

/* ---------------------------------------------------------------------
   SEGURANÇA: escaparHtml
   Sempre que um texto digitado por alguém (nome, observação...) for
   colocado dentro de HTML, ele passa por aqui. Sem isso, uma cliente
   poderia se cadastrar com o nome  <img src=x onerror="roubar()">  e o
   código rodaria no painel da dona. Esse ataque se chama XSS.
   --------------------------------------------------------------------- */
export function esc(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

/* ---------------- Formatação ---------------- */
const fmtMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const moeda = (v) => fmtMoeda.format(Number(v) || 0);
export const porcento = (v) => `${(Number(v) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function telefone(dig) {
  const d = String(dig || "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

/** Máscara de telefone enquanto digita */
export function mascararTelefone(input) {
  input.addEventListener("input", () => {
    const d = input.value.replace(/\D/g, "").slice(0, 11);
    let r = d;
    if (d.length > 2) r = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) r = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    input.value = r;
  });
}

export function iniciais(nome) {
  return String(nome || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

/* ---------------- Atalho para criar HTML ---------------- */
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

/* ---------------- Toast ---------------- */
export function toast(msg, tipo = "") {
  let box = $(".toasts");
  if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("role", "status"); document.body.append(box); }
  const t = document.createElement("div");
  t.className = `toast ${tipo}`;
  t.textContent = msg;
  box.append(t);
  setTimeout(() => t.remove(), 3800);
}

/* ---------------- Modal ---------------- */
/**
 * abrirModal({ titulo, html, aoAbrir(el, fechar) })
 * Devolve a função fechar(). Fecha com ESC, clique fora ou no X.
 */
export function abrirModal({ titulo, html, aoAbrir, aoFechar, largo = false }) {
  const fundo = document.createElement("div");
  fundo.className = "modal-fundo";
  fundo.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" ${largo ? 'style="max-width:760px"' : ""}>
      <div class="modal-cabecalho">
        <h2>${esc(titulo)}</h2>
        <button class="modal-fechar" aria-label="Fechar">&times;</button>
      </div>
      <div class="modal-corpo">${html}</div>
    </div>`;
  const anterior = document.activeElement;
  const fechar = () => {
    fundo.remove();
    document.removeEventListener("keydown", tecla);
    document.body.style.overflow = "";
    anterior?.focus?.();
    aoFechar?.();
  };
  const tecla = (e) => { if (e.key === "Escape") fechar(); };
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.querySelector(".modal-fechar").addEventListener("click", fechar);
  document.addEventListener("keydown", tecla);
  document.body.append(fundo);
  document.body.style.overflow = "hidden";
  aoAbrir?.(fundo.querySelector(".modal"), fechar);
  const foco = fundo.querySelector("input, select, textarea, button:not(.modal-fechar)");
  foco?.focus();
  return fechar;
}

/** Confirmação simples. Devolve Promise<boolean>. */
export function confirmar(mensagem, { titulo = "Confirmar", botao = "Confirmar", perigo = false } = {}) {
  return new Promise((resolve) => {
    let resposta = false;
    abrirModal({
      titulo,
      html: `<p>${esc(mensagem)}</p>
        <div class="modal-acoes">
          <button class="btn btn-texto" data-nao>Voltar</button>
          <button class="btn ${perigo ? "btn-perigo" : "btn-preto"}" data-sim>${esc(botao)}</button>
        </div>`,
      aoAbrir: (el, fechar) => {
        el.querySelector("[data-nao]").onclick = fechar;
        el.querySelector("[data-sim]").onclick = () => { resposta = true; fechar(); };
      },
      aoFechar: () => resolve(resposta),
    });
  });
}

/* ---------------- WhatsApp ---------------- */
/** Link oficial wa.me: abre o WhatsApp com a mensagem pronta. Sem API, sem custo. */
export function linkWhatsApp(numero, texto = "") {
  const n = String(numero || "").replace(/\D/g, "");
  const comPais = n.startsWith("55") ? n : `55${n}`;
  return `https://wa.me/${comPais}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

/** Troca {nome}, {data}... pelos valores */
export function preencherMensagem(modelo, dados) {
  return String(modelo || "").replace(/\{(\w+)\}/g, (_, k) => dados[k] ?? `{${k}}`);
}

/* ---------------- Imagens ---------------- */
/**
 * Reduz uma foto antes de salvar/enviar (no celular as fotos têm 3–8 MB).
 * Desenha a imagem num <canvas> menor e exporta como JPEG.
 * No sistema real isso economiza internet da cliente e espaço no Supabase.
 */
export function comprimirImagem(arquivo, ladoMaximo = 1080, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) return reject(new Error("Escolha um arquivo de imagem."));
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", qualidade));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

/* ---------------- Formulário → objeto ---------------- */
export function lerFormulario(form) {
  const dados = {};
  new FormData(form).forEach((v, k) => { dados[k] = typeof v === "string" ? v.trim() : v; });
  return dados;
}

/** Valor devolvido por comCarregando quando a ação deu erro */
export const FALHA = Symbol("falha");

/** Executa uma ação assíncrona desabilitando o botão e mostrando o erro num toast.
    Uso: if ((await comCarregando(botao, () => api.algo())) === FALHA) return; */
export async function comCarregando(botao, acao) {
  const texto = botao?.innerHTML;
  if (botao) { botao.disabled = true; botao.innerHTML = "Aguarde…"; }
  try { return await acao(); }
  catch (e) { toast(e.message, "erro"); return FALHA; }
  finally { if (botao) { botao.disabled = false; botao.innerHTML = texto; } }
}

export const statusBadge = (status, expirada = false) => {
  const nomes = { solicitado: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado", recusado: "Recusado" };
  return `<span class="badge badge-${status}">${expirada ? "Pendente (expirada)" : nomes[status] || status}</span>`;
};

/* Ícones SVG simples (sem biblioteca externa) */
const I = (d, extra = "") => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icone = {
  inicio: I('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
  calendario: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  agendar: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>'),
  lista: I('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  foto: I('<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/>'),
  galeria: I('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'),
  usuario: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  usuarios: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .6 3.5 2.3 3.5 5.2"/>'),
  sino: I('<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 004 0"/>'),
  dinheiro: I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
  tesoura: I('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>'),
  imagem: I('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 16l5-5 5 5M13 14l3-3 5 5"/><circle cx="16" cy="8" r="1.5"/>'),
  engrenagem: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
  sair: I('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'),
  menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  whatsapp: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18s-.22-.17-.47-.29z"/></svg>`,
  mapa: I('<path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  estrela: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7.1L12 17.5 5.7 21.3l1.7-7.1L2 9.5l7.1-.6z"/></svg>`,
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  lixo: I('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>'),
  editar: I('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  seta: I('<path d="M9 18l6-6-6-6"/>'),
  voltar: I('<path d="M15 18l-6-6 6-6"/>'),
  check: I('<path d="M20 6L9 17l-5-5"/>'),
  presente: I('<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/>'),
  relogio: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
};
