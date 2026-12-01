/* =====================================================================
   LAYOUT-PAINEL.JS — Menu, proteção de acesso e notificações do painel
   ---------------------------------------------------------------------
   montarPainel("agenda") faz 3 coisas:
   1. Se a dona não estiver logada, manda para o login.
      (No protótipo é só uma checagem no navegador. No sistema real,
      quem protege é o BACK-END, que recusa qualquer pedido sem sessão.)
   2. Desenha o menu lateral (computador) e a barra inferior (celular).
   3. Fica "ouvindo" novas solicitações para avisar a dona.
   ===================================================================== */

import { donaLogada, sairDona, pendentes, obterSalao } from "./api.js";
import { aoMudarEmOutraAba } from "./armazenamento.js";
import { icone, esc, urlImagem, toast, $, $$ } from "./ui.js";
import { registrarServiceWorker } from "./layout-cliente.js";

const ITENS = [
  { id: "resumo", href: "index.html", texto: "Resumo", icone: icone.inicio },
  { id: "agenda", href: "agenda.html", texto: "Agenda", icone: icone.calendario },
  { id: "solicitacoes", href: "solicitacoes.html", texto: "Solicitações", icone: icone.sino, contador: true },
  { id: "clientes", href: "clientes.html", texto: "Clientes", icone: icone.usuarios },
  { id: "financeiro", href: "financeiro.html", texto: "Financeiro", icone: icone.dinheiro },
  { id: "servicos", href: "servicos.html", texto: "Serviços e promoções", icone: icone.tesoura },
  { id: "carrossel", href: "carrossel.html", texto: "Carrossel", icone: icone.imagem },
  { id: "portfolio", href: "portfolio.html", texto: "Portfólio", icone: icone.galeria },
  { id: "configuracoes", href: "configuracoes.html", texto: "Configurações", icone: icone.engrenagem },
];
const NO_CELULAR = ["resumo", "agenda", "solicitacoes", "clientes"];

const ouvintes = [];
/** As páginas registram aqui o que fazer quando os dados mudarem em outra aba */
export function aoAtualizar(fn) { ouvintes.push(fn); }

export async function montarPainel(ativo) {
  if (!donaLogada()) {
    location.replace("entrar.html");
    await new Promise(() => {}); // interrompe a página
  }
  const salao = await obterSalao();
  const item = (i) => `<a class="menu-item ${i.id === ativo ? "ativo" : ""}" href="${i.href}">${i.icone}<span>${i.texto}</span>${i.contador ? `<span class="contador" data-contador></span>` : ""}</a>`;

  const lateral = document.createElement("aside");
  lateral.className = "menu-lateral";
  lateral.innerHTML = `
    <div class="marca-menu">
      <img src="${urlImagem("img/emblema.png")}" alt="">
      <strong>${esc(salao.nome)}</strong><em>${esc(salao.profissional)}</em>
    </div>
    <nav aria-label="Menu do painel">${ITENS.map(item).join("")}</nav>
    <div class="rodape-menu">
      <a class="menu-item" href="../index.html" target="_blank">${icone.inicio}<span>Ver site das clientes</span></a>
      <button class="menu-item" data-sair>${icone.sair}<span>Sair</span></button>
    </div>`;

  const topo = document.createElement("header");
  topo.innerHTML = `
    <div class="faixa-prototipo">Protótipo de demonstração — dados fictícios</div>
    <div class="painel-topo">
      <a class="marca-p" href="index.html"><img src="${urlImagem("img/emblema.png")}" alt=""><span>Painel</span></a>
      <a class="sino-btn" href="solicitacoes.html" aria-label="Solicitações">${icone.sino}<span class="contador" data-contador></span></a>
    </div>`;

  const nav = document.createElement("nav");
  nav.className = "painel-nav-inferior";
  nav.innerHTML = ITENS.filter((i) => NO_CELULAR.includes(i.id)).map((i) => `
    <a href="${i.href}" class="${i.id === ativo ? "ativo" : ""}">${i.icone}<span>${i.texto}</span>${i.contador ? `<span class="contador" data-contador></span>` : ""}</a>`).join("")
    + `<button data-menu class="${NO_CELULAR.includes(ativo) ? "" : "ativo"}">${icone.menu}<span>Menu</span></button>`;

  document.body.prepend(topo, lateral);
  document.body.append(nav);
  $$("[data-sair]").forEach((b) => b.addEventListener("click", sair));
  $("[data-menu]").addEventListener("click", () => abrirGaveta(item));

  await atualizarContador();
  registrarServiceWorker();
  escutarNovasSolicitacoes();
}

async function sair() {
  await sairDona();
  location.href = "entrar.html";
}

function abrirGaveta(item) {
  const fundo = document.createElement("div");
  fundo.className = "gaveta-fundo";
  const g = document.createElement("nav");
  g.className = "gaveta";
  g.innerHTML = ITENS.map(item).join("") + `<hr style="border-color:#2a2620;width:100%">
    <a class="menu-item" href="../index.html" target="_blank">${icone.inicio}<span>Ver site das clientes</span></a>
    <button class="menu-item" data-sair2>${icone.sair}<span>Sair</span></button>`;
  const fechar = () => { fundo.remove(); g.remove(); };
  fundo.onclick = fechar;
  document.body.append(fundo, g);
  g.querySelector("[data-sair2]").onclick = sair;
  atualizarContador();
}

let ultimoTotal = null;
export async function atualizarContador() {
  const lista = await pendentes();
  $$("[data-contador]").forEach((el) => { el.textContent = lista.length || ""; el.dataset.n = lista.length; });
  const novas = ultimoTotal !== null && lista.length > ultimoTotal;
  ultimoTotal = lista.length;
  return { lista, novas };
}

/* ---------------------------------------------------------------------
   Notificação de nova solicitação (DEMONSTRAÇÃO)
   Abra a área da cliente numa aba e o painel em outra: quando a
   cliente enviar uma solicitação, o painel toca um som e mostra o aviso.
   No sistema real o aviso chega por PUSH, mesmo com o app fechado.
   --------------------------------------------------------------------- */
function escutarNovasSolicitacoes() {
  aoMudarEmOutraAba(async () => {
    const { lista, novas } = await atualizarContador();
    if (novas) {
      const a = lista[0];
      const texto = `Nova solicitação: ${a.cliente?.nome || "cliente"} — ${a.itens.map((i) => i.nome).join(" + ")}`;
      toast(`🔔 ${texto}`, "sucesso");
      tocarSom();
      mostrarNotificacao(texto);
    }
    ouvintes.forEach((fn) => fn());
  });
}

function tocarSom() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.3);
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.3);
    });
  } catch { /* navegador sem áudio */ }
}

async function mostrarNotificacao(texto) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const opcoes = { body: texto, icon: urlImagem("img/icones/icone-192.png"), data: { url: "painel/solicitacoes.html" } };
  if (reg) reg.showNotification("Salão das Estrelas", opcoes);
  else new Notification("Salão das Estrelas", opcoes);
}
