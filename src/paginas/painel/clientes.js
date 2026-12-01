/* =====================================================================
   CLIENTES — lista com busca e ordenação
   (avatar só com as iniciais: a foto do cabelo não é foto de perfil)
   ===================================================================== */
import { montarPainel } from "../../componentes/painel/layout.js";
import { listarClientes } from "../../servicos/api.js";
import { abrirFormCliente } from "../../componentes/painel/form-cliente.js";
import { $ } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { esc } from "../../utils/seguranca.js";
import { telefone, iniciais, moeda } from "../../utils/formatacao.js";
import { dataBR, diasParaAniversario } from "../../utils/datas.js";

await montarPainel("clientes");
let busca = "", ordem = "nome";

$("#pagina").innerHTML = `
  <div class="cabecalho">
    <div><p class="sobretitulo">Relacionamento</p><h1>Suas <em class="ouro-esc">clientes</em></h1><p class="sub" id="total"></p></div>
    <div class="acoes"><button class="btn btn-escuro" id="nova">${icone.mais} Nova cliente</button></div>
  </div>
  <div class="flex flex-wrap mb-2">
    <div class="busca">${icone.busca}<input class="input" id="busca" type="search" placeholder="Buscar por nome ou WhatsApp" aria-label="Buscar cliente"></div>
    <div class="segmentado" role="tablist" aria-label="Ordenar">
      <button role="tab" data-ordem="nome" aria-selected="true">A–Z</button>
      <button role="tab" data-ordem="gasto" aria-selected="false">Mais gastam</button>
      <button role="tab" data-ordem="visita" aria-selected="false">Recentes</button>
      <button role="tab" data-ordem="sumidas" aria-selected="false">Sumidas</button>
    </div>
  </div>
  <div class="lista-clientes" id="lista"></div>`;

async function render() {
  let lista = await listarClientes(busca);
  const ord = {
    gasto: (a, b) => b.estatisticas.totalGasto - a.estatisticas.totalGasto,
    visita: (a, b) => (b.estatisticas.ultimaVisita || "").localeCompare(a.estatisticas.ultimaVisita || ""),
    sumidas: (a, b) => (a.estatisticas.ultimaVisita || "0").localeCompare(b.estatisticas.ultimaVisita || "0"),
  }[ordem];
  if (ord) lista = [...lista].sort(ord);
  $("#total").textContent = `${lista.length} cliente${lista.length === 1 ? "" : "s"}`;
  $("#lista").innerHTML = lista.length ? lista.map((c) => {
    const e = c.estatisticas;
    return `<a class="item-cliente" href="cliente.html?id=${c.id}">
      <span class="avatar">${esc(iniciais(c.nome))}</span>
      <span class="info"><strong>${esc(c.nome)} ${diasParaAniversario(c.nascimento) <= 7 ? `<span class="selo selo-ouro" style="font-size:10px;padding:2px 8px">${icone.presente.replace('width="22" height="22"', 'width="12" height="12"')} aniversário</span>` : ""}</strong>
        <small>${telefone(c.whatsapp)} · ${e.atendimentos} atendimento${e.atendimentos === 1 ? "" : "s"}${e.ultimaVisita ? ` · última ${dataBR(e.ultimaVisita).slice(0, 5)}` : ""}</small></span>
      <span class="negrito" style="white-space:nowrap">${moeda(e.totalGasto)}</span>
    </a>`;
  }).join("") : `<div class="vazio">Nenhuma cliente encontrada.</div>`;
}

let espera;
$("#busca").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { busca = e.target.value; render(); }, 200); });
document.querySelectorAll("[data-ordem]").forEach((b) => b.addEventListener("click", () => {
  ordem = b.dataset.ordem;
  document.querySelectorAll("[data-ordem]").forEach((x) => x.setAttribute("aria-selected", x === b));
  render();
}));
$("#nova").onclick = () => abrirFormCliente(null, { aoSalvar: render });
render();
