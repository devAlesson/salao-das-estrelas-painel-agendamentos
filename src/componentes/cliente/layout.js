/* =====================================================================
   LAYOUT DA CLIENTE — cabeçalho, menu flutuante e rodapé
   Cada página chama montarLayout("nome-da-pagina"). O menu fica num
   lugar só: mudou aqui, muda em todas as páginas.
   ===================================================================== */
import "../../estilos/base.css";
import "../../estilos/cliente.css";
import { clienteAtual, obterSalao } from "../../servicos/api.js";
import { icone } from "../comum/icones.js";
import { esc } from "../../utils/seguranca.js";
import { iniciais } from "../../utils/formatacao.js";
import { rota, urlImagem } from "../../utils/caminhos.js";

const LINKS = [
  { id: "inicio", href: "inicio.html", texto: "Início", icone: icone.inicio },
  { id: "agendar", href: "agendar.html", texto: "Agendar", icone: icone.agendar },
  { id: "meus", href: "meus-horarios.html", texto: "Horários", icone: icone.relogio },
  { id: "conta", href: "meus-horarios.html#perfil", texto: "Perfil", icone: icone.usuario },
];

export async function montarLayout(ativo) {
  document.body.classList.add("cliente");
  const [cliente, salao] = await Promise.all([clienteAtual(), obterSalao()]);

  const topo = document.createElement("header");
  topo.innerHTML = `
    <div class="faixa-prototipo">Protótipo · dados fictícios</div>
    <div class="topo"><div class="conteudo">
      <a class="marca" href="inicio.html" aria-label="${esc(salao.nome)}, início">
        <img src="${urlImagem("img/emblema.png")}" alt="">
        <span><span class="nome">${esc(salao.nome.toUpperCase())}</span><span class="assinatura">${esc(salao.profissional)}</span></span>
      </a>
      <nav class="topo-links" aria-label="Menu principal">
        <a href="inicio.html" class="${ativo === "inicio" ? "ativo" : ""}">Início</a>
        <a href="agendar.html" class="${ativo === "agendar" ? "ativo" : ""}">Agendar</a>
        <a href="meus-horarios.html" class="${ativo === "meus" ? "ativo" : ""}">Meus horários</a>
        <a href="portfolio.html" class="${ativo === "portfolio" ? "ativo" : ""}">Portfólio</a>
      </nav>
      ${cliente
        ? `<a class="avatar-conta" href="meus-horarios.html#perfil" aria-label="Minha conta">${esc(iniciais(cliente.nome))}</a>`
        : `<a class="btn-entrar" href="entrar.html">Entrar</a>`}
    </div></div>`;
  document.body.prepend(topo);

  const nav = document.createElement("nav");
  nav.className = "nav-flutuante";
  nav.setAttribute("aria-label", "Menu");
  const ativoNav = ativo === "meus" && location.hash === "#perfil" ? "conta" : ativo;
  nav.innerHTML = LINKS.map((l) => `<a href="${l.href}" class="${l.id === ativoNav ? "ativo" : ""}">${l.icone}<span>${l.texto}</span></a>`).join("");
  document.body.append(nav);

  const rodape = document.createElement("footer");
  rodape.className = "rodape-site";
  rodape.innerHTML = `
    <img src="${urlImagem("img/emblema.png")}" alt="">
    <span class="assinatura">${esc(salao.profissional)}</span>
    <div>${esc(salao.subtitulo)} · ${esc(salao.cidade)}</div>
    <div class="mt-1"><a href="${rota("painel/entrar.html")}">Área da administração</a></div>`;
  document.querySelector("main")?.after(rodape);

  registrarServiceWorker();
  return { cliente, salao };
}

export function registrarServiceWorker() {
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register(rota("service-worker.js")).catch(() => {});
  }
}

/** Manda para o login se não houver cliente logada */
export function exigirLogin(cliente, voltarPara) {
  if (!cliente) { location.href = `entrar.html?voltar=${encodeURIComponent(voltarPara)}`; return false; }
  return true;
}
