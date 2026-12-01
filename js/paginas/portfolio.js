/* =====================================================================
   PORTFÓLIO (cliente) — galeria de trabalhos, filtrável por serviço
   ===================================================================== */

import { montarLayout } from "../layout-cliente.js";
import { listarPortfolio } from "../api.js";
import { $, $$, esc, urlImagem, abrirModal } from "../ui.js";

await montarLayout("portfolio");
const itens = await listarPortfolio();
const servicos = [...new Set(itens.map((i) => i.servico).filter(Boolean))];
let filtro = "";

function render() {
  const visiveis = itens.filter((i) => !filtro || i.servico === filtro);
  $("#pagina").innerHTML = `
    <h1 style="color:var(--ouro);font-size:1.6rem;margin-top:1.25rem">Portfólio</h1>
    <p style="color:#a9a08c">Alguns dos trabalhos feitos com muito carinho. ✨</p>
    <div class="filtros-chips">
      <button class="chip ${!filtro ? "ativo" : ""}" data-f="">Todos</button>
      ${servicos.map((s) => `<button class="chip ${filtro === s ? "ativo" : ""}" data-f="${esc(s)}">${esc(s)}</button>`).join("")}
    </div>
    ${visiveis.length ? `<div class="grade-portfolio">
      ${visiveis.map((p) => `<button class="item-portfolio" data-id="${p.id}"><img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" loading="lazy"><span>${esc(p.titulo)}</span></button>`).join("")}
    </div>` : `<div class="estado-vazio">Em breve, novas fotos!</div>`}`;

  $$("[data-f]").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.f; render(); }));
  $$(".item-portfolio").forEach((b) => b.addEventListener("click", () => {
    const p = itens.find((i) => i.id === Number(b.dataset.id));
    abrirModal({
      titulo: p.titulo,
      html: `<img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" style="width:100%;border-radius:12px">
        ${p.servico ? `<a class="btn btn-ouro btn-bloco mt-2" href="agendar.html?servico=${p.servicoId}">Quero agendar ${esc(p.servico)}</a>` : ""}`,
    });
  }));
}
render();
