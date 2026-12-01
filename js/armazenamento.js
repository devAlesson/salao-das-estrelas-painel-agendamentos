/* =====================================================================
   ARMAZENAMENTO.JS — "Banco de dados" do protótipo (localStorage)
   ---------------------------------------------------------------------
   O localStorage é um espaço que o NAVEGADOR oferece para cada site
   guardar textos. Aqui guardamos o banco inteiro como um JSON.

   Isso serve SOMENTE para a demonstração:
   - cada celular/navegador tem o seu próprio "banco";
   - qualquer pessoa pode abrir o DevTools (F12) e alterar os dados;
   - o limite é de cerca de 5 MB.

   No sistema real, este arquivo é substituído pelo back-end
   (Node.js + MySQL). Nenhuma tela usa este arquivo diretamente:
   todas passam pelo api.js.
   ===================================================================== */

import { gerarDadosIniciais } from "./dados-ficticios.js";

const CHAVE = "salao-estrelas:banco:v1";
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
  } catch (e) {
    // QuotaExceededError: o navegador não tem mais espaço (fotos grandes)
    throw new Error("Sem espaço no navegador para salvar. No protótipo, use imagens menores ou restaure os dados de demonstração.");
  }
}

export function novoId() {
  const db = carregar();
  return db.proximoId++;
}

export function restaurarDemonstracao() {
  localStorage.removeItem(CHAVE);
  cache = null;
  carregar();
}

/* Quando OUTRA aba do mesmo navegador altera o banco, o navegador
   dispara o evento "storage". Usamos isso para o painel da dona
   "receber" solicitações feitas na área da cliente em tempo real
   durante a demonstração. */
export function aoMudarEmOutraAba(callback) {
  window.addEventListener("storage", (ev) => {
    if (ev.key !== CHAVE) return;
    const anterior = cache;
    cache = null;
    callback(carregar(), anterior);
  });
}

/* ---------- Sessões (quem está logado) ---------- */
const SESSAO_CLIENTE = "salao-estrelas:sessao-cliente";
const SESSAO_DONA = "salao-estrelas:sessao-dona";

export const sessao = {
  cliente: {
    obter: () => Number(localStorage.getItem(SESSAO_CLIENTE)) || null,
    definir: (id) => localStorage.setItem(SESSAO_CLIENTE, String(id)),
    sair: () => localStorage.removeItem(SESSAO_CLIENTE),
  },
  dona: {
    obter: () => localStorage.getItem(SESSAO_DONA) === "1",
    definir: () => localStorage.setItem(SESSAO_DONA, "1"),
    sair: () => localStorage.removeItem(SESSAO_DONA),
  },
};
