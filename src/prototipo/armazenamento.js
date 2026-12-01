/* =====================================================================
   ARMAZENAMENTO.JS — "banco de dados" do protótipo (localStorage)
   ---------------------------------------------------------------------
   ⚠️ Esta pasta (prototipo/) SOME quando o back-end estiver pronto.

   O localStorage é um espaço que o navegador oferece para cada site
   guardar textos. Aqui guardamos o banco inteiro como JSON. Serve só
   para demonstração: cada aparelho tem o seu "banco" e qualquer pessoa
   pode alterar os dados pelo DevTools (F12).
   ===================================================================== */
import { gerarDadosIniciais } from "./dados-ficticios.js";

const CHAVE = "salao-estrelas:banco:v2";
let cache = null;

export function carregar() {
  if (cache) return cache;
  try {
    const texto = localStorage.getItem(CHAVE);
    if (texto) cache = JSON.parse(texto);
  } catch (e) {
    console.warn("Não foi possível ler o banco local, recriando.", e);
  }
  if (!cache) {
    cache = gerarDadosIniciais();
    salvar();
  }
  return cache;
}

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(cache));
  } catch {
    throw new Error("Sem espaço no navegador para salvar. No protótipo, use imagens menores ou restaure os dados de demonstração.");
  }
}

export function novoId() {
  return carregar().proximoId++;
}

export function restaurarDemonstracao() {
  localStorage.removeItem(CHAVE);
  cache = null;
  carregar();
}

/* Quando OUTRA aba altera o banco, o navegador dispara "storage".
   Usado para o painel "receber" pedidos em tempo real na demonstração. */
export function aoMudarEmOutraAba(callback) {
  window.addEventListener("storage", (ev) => {
    if (ev.key !== CHAVE) return;
    cache = null;
    callback(carregar());
  });
}

/* ---------- Sessões (quem está logado) ----------
   "Manter conectada" = localStorage (continua depois de fechar o navegador).
   Sem marcar        = sessionStorage (some ao fechar).
   No sistema real: cookie HttpOnly com validade longa (ex.: 90 dias). */
const SESSAO_CLIENTE = "salao-estrelas:sessao-cliente";
const SESSAO_DONA = "salao-estrelas:sessao-dona";

export const sessao = {
  cliente: {
    obter: () => Number(localStorage.getItem(SESSAO_CLIENTE) || sessionStorage.getItem(SESSAO_CLIENTE)) || null,
    definir: (id, manter = true) => {
      sessao.cliente.sair();
      (manter ? localStorage : sessionStorage).setItem(SESSAO_CLIENTE, String(id));
    },
    sair: () => { localStorage.removeItem(SESSAO_CLIENTE); sessionStorage.removeItem(SESSAO_CLIENTE); },
  },
  dona: {
    obter: () => localStorage.getItem(SESSAO_DONA) === "1",
    definir: () => localStorage.setItem(SESSAO_DONA, "1"),
    sair: () => localStorage.removeItem(SESSAO_DONA),
  },
};
