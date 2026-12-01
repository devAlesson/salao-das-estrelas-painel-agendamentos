/* =====================================================================
   CLIENTES — lista com busca por nome ou telefone
   ===================================================================== */

import { montarPainel } from "../layout-painel.js";
import { listarClientes } from "../api.js";
import { abrirFormCliente } from "../painel-form-cliente.js";
import { $, esc, icone, telefone, iniciais, urlImagem, moeda } from "../ui.js";
import { dataBR, diasParaAniversario } from "../datas.js";

await montarPainel("clientes");
let busca = "";
let ordem = "nome";

$("#pagina").innerHTML = `
  <div class="pagina-cabecalho">
    <div><h1>Clientes</h1><p id="total"></p></div>
    <button class="btn btn-preto" id="nova">${icone.mais} Nova cliente</button>
  </div>
  <div class="flex flex-wrap mb-2">
    <input class="input" style="flex:1;min-width:200px" id="busca" type="search" placeholder="Buscar por nome ou WhatsApp…" aria-label="Buscar cliente">
    <select class="select" style="width:auto" id="ordem" aria-label="Ordenar">
      <option value="nome">A–Z</option><option value="gasto">Quem mais gasta</option>
      <option value="visita">Última visita</option><option value="sumidas">Sumidas há mais tempo</option>
    </select>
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
  $("#total").textContent = `${lista.length} cliente(s)`;
  $("#lista").innerHTML = lista.length ? lista.map((c) => {
    const e = c.estatisticas;
    const niver = diasParaAniversario(c.nascimento) <= 7;
    return `<a class="item-cliente" href="cliente.html?id=${c.id}">
      <span class="avatar">${c.foto ? `<img src="${urlImagem(c.foto)}" alt="">` : iniciais(c.nome)}</span>
      <span class="info"><strong>${esc(c.nome)} ${niver ? `<span class="tag-niver">🎉 aniversário</span>` : ""}</strong>
        <small>${telefone(c.whatsapp)} · ${e.atendimentos} atendimento(s)${e.ultimaVisita ? ` · última: ${dataBR(e.ultimaVisita)}` : ""}</small></span>
      <span class="texto-p negrito" style="white-space:nowrap">${moeda(e.totalGasto)}</span>
    </a>`;
  }).join("") : `<div class="vazio">Nenhuma cliente encontrada.</div>`;
}

let espera;
$("#busca").addEventListener("input", (e) => { clearTimeout(espera); espera = setTimeout(() => { busca = e.target.value; render(); }, 200); });
$("#ordem").addEventListener("change", (e) => { ordem = e.target.value; render(); });
$("#nova").onclick = () => abrirFormCliente(null, { aoSalvar: render });
render();
