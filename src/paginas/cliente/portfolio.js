/* =====================================================================
   PORTFÓLIO (cliente) — galeria filtrável por serviço
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { listarPortfolio } from "../../servicos/api.js";
import { $, $$, abrirModal, revelar } from "../../componentes/comum/dialogos.js";
import { esc } from "../../utils/seguranca.js";
import { urlImagem } from "../../utils/caminhos.js";

await montarLayout("portfolio");
const itens = await listarPortfolio();
const servicos = [...new Set(itens.map((i) => i.servico).filter(Boolean))];
let filtro = "";

function render() {
  const visiveis = itens.filter((i) => !filtro || i.servico === filtro);
  $("#pagina").innerHTML = `
    <section class="titulo-etapa"><p class="sobretitulo">Galeria</p><h1>Nosso <em class="ouro">portfólio</em></h1>
      <p>Alguns dos trabalhos feitos com muito carinho.</p></section>
    <div class="chips mt-3">
      <button class="chip ${!filtro ? "ativo" : ""}" data-f="">Todos</button>
      ${servicos.map((s) => `<button class="chip ${filtro === s ? "ativo" : ""}" data-f="${esc(s)}">${esc(s)}</button>`).join("")}
    </div>
    ${visiveis.length ? `<div class="grade-portfolio">
      ${visiveis.map((p) => `<button class="item-portfolio revelar" data-id="${p.id}"><img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" loading="lazy"><span>${esc(p.titulo)}</span></button>`).join("")}
    </div>` : `<div class="vazio">Em breve, novas fotos!</div>`}`;

  $$("[data-f]").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.f; render(); }));
  $$(".item-portfolio").forEach((b) => b.addEventListener("click", () => {
    const p = itens.find((i) => i.id === Number(b.dataset.id));
    abrirModal({
      titulo: p.titulo,
      html: `<img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" style="width:100%;border-radius:18px">
        ${p.servico ? `<a class="btn btn-ouro btn-bloco mt-2" href="agendar.html?servico=${p.servicoId}">Quero agendar ${esc(p.servico)}</a>` : ""}`,
    });
  }));
  revelar();
}
render();
