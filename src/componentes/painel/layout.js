/* =====================================================================
   LAYOUT DO PAINEL — menu, proteção de acesso e avisos
   ---------------------------------------------------------------------
   montarPainel("agenda"):
   1. Sem login da dona → manda para o login. (No protótipo é só uma
      checagem no navegador. No sistema real quem protege é o BACK-END,
      que recusa qualquer pedido sem sessão válida.)
   2. Desenha o menu lateral (computador) e a barra inferior (celular).
   3. Fica "ouvindo" pedidos novos para avisar a dona.
   ===================================================================== */
import "../../estilos/base.css";
import "../../estilos/painel.css";
import { donaLogada, sairDona, avisosPendentes, obterSalao } from "../../servicos/api.js";
import { aoMudarEmOutraAba } from "../../prototipo/armazenamento.js";
import { icone } from "../comum/icones.js";
import { toast, $, $$ } from "../comum/dialogos.js";
import { esc } from "../../utils/seguranca.js";
import { rota, urlImagem } from "../../utils/caminhos.js";
import { registrarServiceWorker } from "../cliente/layout.js";

const GRUPOS = [
  { titulo: "Dia a dia", itens: [
    { id: "resumo", href: "resumo.html", texto: "Resumo", icone: icone.inicio },
    { id: "agenda", href: "agenda.html", texto: "Agenda", icone: icone.calendario },
    { id: "solicitacoes", href: "solicitacoes.html", texto: "Solicitações", icone: icone.sino, contador: true },
    { id: "clientes", href: "clientes.html", texto: "Clientes", icone: icone.usuarios },
    { id: "financeiro", href: "financeiro.html", texto: "Financeiro", icone: icone.grafico },
  ] },
  { titulo: "Vitrine", itens: [
    { id: "servicos", href: "servicos.html", texto: "Serviços e promoções", icone: icone.tesoura },
    { id: "carrossel", href: "carrossel.html", texto: "Carrossel", icone: icone.imagem },
    { id: "portfolio", href: "portfolio.html", texto: "Portfólio", icone: icone.galeria },
  ] },
  { titulo: "Ajustes", itens: [
    { id: "mensagens", href: "mensagens.html", texto: "Mensagens do WhatsApp", icone: icone.mensagem },
    { id: "configuracoes", href: "configuracoes.html", texto: "Configurações", icone: icone.engrenagem },
  ] },
];
const TODOS = GRUPOS.flatMap((g) => g.itens);
const NO_CELULAR = ["resumo", "agenda", "solicitacoes", "clientes"];

const ouvintes = [];
/** Páginas registram aqui o que fazer quando chega algo novo de outra aba */
export function aoAtualizar(fn) { ouvintes.push(fn); }

export async function montarPainel(ativo) {
  document.body.classList.add("painel");
  if (!donaLogada()) { location.replace("entrar.html"); await new Promise(() => {}); }
  const salao = await obterSalao();
  const item = (i) => `<a class="menu-item ${i.id === ativo ? "ativo" : ""}" href="${i.href}">${i.icone}<span>${i.texto}</span>${i.contador ? `<span class="contador" data-contador data-n="0"></span>` : ""}</a>`;
  const menuCompleto = GRUPOS.map((g) => `<div class="menu-grupo">${g.titulo.toUpperCase()}</div>${g.itens.map(item).join("")}`).join("");
  const rodapeMenu = `<div class="menu-rodape">
      <a class="menu-item" href="${rota("cliente/inicio.html")}" target="_blank">${icone.inicio}<span>Ver site das clientes</span></a>
      <button class="menu-item" data-sair>${icone.sair}<span>Sair</span></button></div>`;

  const lateral = document.createElement("aside");
  lateral.className = "menu-lateral";
  lateral.innerHTML = `<div class="marca-menu"><img src="${urlImagem("img/emblema.png")}" alt=""><strong>${esc(salao.nome.toUpperCase())}</strong><em>${esc(salao.profissional)}</em></div>
    <nav aria-label="Menu do painel">${menuCompleto}</nav>${rodapeMenu}`;

  const topo = document.createElement("header");
  topo.innerHTML = `
    <div class="faixa-prototipo">Protótipo · dados fictícios</div>
    <div class="painel-topo">
      <a class="marca-p" href="resumo.html"><img src="${urlImagem("img/emblema.png")}" alt=""><span>PAINEL</span></a>
      <a class="sino" href="solicitacoes.html" aria-label="Solicitações">${icone.sino}<span class="contador" data-contador data-n="0"></span></a>
    </div>`;

  const nav = document.createElement("nav");
  nav.className = "painel-nav";
  nav.setAttribute("aria-label", "Menu");
  nav.innerHTML = TODOS.filter((i) => NO_CELULAR.includes(i.id)).map((i) => `
    <a href="${i.href}" class="${i.id === ativo ? "ativo" : ""}">${i.icone}<span>${i.texto}</span>${i.contador ? `<span class="contador" data-contador data-n="0"></span>` : ""}</a>`).join("")
    + `<button data-menu class="${NO_CELULAR.includes(ativo) ? "" : "ativo"}">${icone.menu}<span>Menu</span></button>`;

  document.body.prepend(topo, lateral);
  document.body.append(nav);
  $$("[data-sair]").forEach((b) => b.addEventListener("click", sair));
  $("[data-menu]").addEventListener("click", () => {
    const fundo = document.createElement("div"); fundo.className = "gaveta-fundo";
    const g = document.createElement("nav"); g.className = "gaveta"; g.setAttribute("aria-label", "Menu completo");
    g.innerHTML = menuCompleto + rodapeMenu;
    fundo.onclick = () => { fundo.remove(); g.remove(); };
    document.body.append(fundo, g);
    $("[data-sair]", g).onclick = sair;
    atualizarContador();
  });

  await atualizarContador();
  registrarServiceWorker();
  escutarNovidades();
}

async function sair() { await sairDona(); location.href = "entrar.html"; }

let ultimo = null;
export async function atualizarContador() {
  const avisos = await avisosPendentes();
  $$("[data-contador]").forEach((el) => { el.textContent = avisos.total || ""; el.dataset.n = avisos.total; });
  const novidade = ultimo !== null && avisos.maisRecente > ultimo;
  ultimo = avisos.maisRecente;
  return { avisos, novidade };
}

/* ---------------------------------------------------------------------
   Aviso de pedido novo (DEMONSTRAÇÃO)
   Abra o site da cliente numa aba e o painel em outra: quando chegar
   uma solicitação, o painel toca um som e mostra o aviso.
   No sistema real o aviso chega por PUSH, mesmo com o app fechado.
   --------------------------------------------------------------------- */
function escutarNovidades() {
  aoMudarEmOutraAba(async () => {
    const { avisos, novidade } = await atualizarContador();
    if (novidade) {
      const a = avisos.agendamentos[0];
      const texto = a && a.criadoEm === avisos.maisRecente
        ? `Nova solicitação: ${a.cliente?.nome || "cliente"} · ${a.itens.map((i) => i.nome).join(" + ")}`
        : "Uma cliente pediu uma nova senha";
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
  } catch { /* sem áudio */ }
}

async function mostrarNotificacao(texto) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const op = { body: texto, icon: urlImagem("img/icones/icone-192.png") };
  if (reg) reg.showNotification("Salão das Estrelas", op); else new Notification("Salão das Estrelas", op);
}
