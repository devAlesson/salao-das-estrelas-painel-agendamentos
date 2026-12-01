/* =====================================================================
   LAYOUT-CLIENTE.JS — Cabeçalho, barra inferior e rodapé da área
   da cliente. Cada página chama montarLayout("nome-da-pagina").
   Assim o menu fica em UM lugar só: mudou aqui, muda em todas.
   ===================================================================== */

import { clienteAtual, obterSalao } from "./api.js";
import { icone, esc, urlImagem } from "./ui.js";

const LINKS = [
  { id: "inicio", href: "index.html", texto: "Início", icone: icone.inicio },
  { id: "agendar", href: "agendar.html", texto: "Agendar", icone: icone.agendar, destaque: true },
  { id: "meus", href: "meus-agendamentos.html", texto: "Meus horários", icone: icone.calendario },
  { id: "portfolio", href: "portfolio.html", texto: "Portfólio", icone: icone.galeria },
];

export async function montarLayout(ativo) {
  const [cliente, salao] = await Promise.all([clienteAtual(), obterSalao()]);
  const primeiroNome = cliente ? cliente.nome.split(" ")[0] : "";

  const topo = document.createElement("header");
  topo.innerHTML = `
    <div class="faixa-prototipo">Protótipo de demonstração — dados fictícios</div>
    <div class="topo">
      <div class="conteudo">
        <a class="marca" href="index.html" aria-label="${esc(salao.nome)} — início">
          <img src="${urlImagem("img/emblema.png")}" alt="" width="34" height="40">
          <span><span class="nome">${esc(salao.nome)}</span><span class="assinatura">${esc(salao.profissional)}</span></span>
        </a>
        <nav class="topo-links" aria-label="Menu principal">
          ${LINKS.map((l) => `<a href="${l.href}" class="${l.id === ativo ? "ativo" : ""}">${l.texto}</a>`).join("")}
        </nav>
        ${cliente
          ? `<a class="topo-conta" href="meus-agendamentos.html#dados">${icone.usuario}<span>${esc(primeiroNome)}</span></a>`
          : `<a class="topo-conta" href="entrar.html">${icone.usuario}<span>Entrar</span></a>`}
      </div>
    </div>`;
  document.body.prepend(topo);

  const nav = document.createElement("nav");
  nav.className = "nav-inferior";
  nav.setAttribute("aria-label", "Menu");
  nav.innerHTML = LINKS.map((l) => `
    <a href="${l.href}" class="${l.id === ativo ? "ativo" : ""} ${l.destaque ? "destaque" : ""}">
      ${l.destaque ? `<span class="circulo">${l.icone}</span>` : l.icone}
      <span>${l.texto}</span>
    </a>`).join("");
  document.body.append(nav);

  const rodape = document.createElement("footer");
  rodape.className = "rodape";
  rodape.innerHTML = `
    <img src="${urlImagem("img/emblema.png")}" alt="">
    <span class="assinatura">${esc(salao.profissional)}</span>
    <div>${esc(salao.subtitulo)} · ${esc(salao.cidade)}</div>
    <div class="mt-1"><a href="painel/entrar.html" style="color:#6f6858">Área da administração</a></div>`;
  document.querySelector("main")?.after(rodape);

  registrarServiceWorker();
  return { cliente, salao };
}

export function registrarServiceWorker() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register(urlImagem("service-worker.js")).catch(() => {});
  }
}

/** Redireciona para o login se não houver cliente logada */
export function exigirLogin(cliente, voltarPara) {
  if (!cliente) {
    location.href = `entrar.html?voltar=${encodeURIComponent(voltarPara)}`;
    return false;
  }
  return true;
}
