/* =====================================================================
   FINANCEIRO — relatórios e lançamento de gastos
   ---------------------------------------------------------------------
   Receitas: entram SOZINHAS quando um atendimento é finalizado.
   Gastos: a dona lança (produtos, funcionária, aluguel…).

   Divisão do lucro (combinada com a dona):
     Lucro líquido = faturamento − gastos
     Disponível    = lucro − reserva para os produtos da próxima semana
     Retirada      = X% do disponível (para ela)
     Fica no salão = o restante (caixa / emergência)
   ===================================================================== */

import { montarPainel } from "../layout-painel.js";
import { resumoFinanceiro, listarGastos, salvarGasto, excluirGasto, obterConfig } from "../api.js";
import { $, $$, esc, moeda, porcento, icone, abrirModal, comCarregando, confirmar, toast, FALHA } from "../ui.js";
import { hojeISO, dataBR, somarDiasISO, lerData, MESES } from "../datas.js";
import { periodoDoFiltro, CATEGORIAS_GASTO } from "../regras.js";

await montarPainel("financeiro");
const config = await obterConfig();
let aba = "relatorios";
let filtro = "mes";
let [inicio, fim] = periodoDoFiltro("mes");

function cabecalho() {
  return `
    <div class="pagina-cabecalho">
      <div><h1>Financeiro</h1><p>${dataBR(inicio)}${inicio !== fim ? ` a ${dataBR(fim)}` : ""}</p></div>
      <button class="btn btn-preto" id="novo-gasto">${icone.mais} Lançar gasto</button>
    </div>
    <div class="abas">
      <button class="aba ${aba === "relatorios" ? "ativa" : ""}" data-aba="relatorios">Relatórios</button>
      <button class="aba ${aba === "gastos" ? "ativa" : ""}" data-aba="gastos">Gastos</button>
    </div>
    <div class="bloco" style="padding:.8rem 1rem">
      <div class="flex flex-wrap">
        <select class="select" style="width:auto" id="filtro" aria-label="Período">
          ${[["dia", "Hoje"], ["semana", "Esta semana"], ["mes", "Este mês"], ["dia-esp", "Dia específico"], ["mes-esp", "Mês específico"], ["ano", "Este ano"], ["periodo", "Período personalizado"]]
            .map(([v, t]) => `<option value="${v}" ${filtro === v ? "selected" : ""}>${t}</option>`).join("")}
        </select>
        ${filtro === "dia-esp" ? `<input class="input" style="width:auto" type="date" id="f-dia" value="${inicio}">` : ""}
        ${filtro === "mes-esp" ? `<input class="input" style="width:auto" type="month" id="f-mes" value="${inicio.slice(0, 7)}">` : ""}
        ${filtro === "periodo" ? `<input class="input" style="width:auto" type="date" id="f-ini" value="${inicio}" aria-label="De"> <span>até</span> <input class="input" style="width:auto" type="date" id="f-fim" value="${fim}" aria-label="Até">` : ""}
      </div>
    </div>`;
}

function barras(lista, rotulo, valor, formatar, classe = "") {
  const max = Math.max(...lista.map(valor), 1);
  const total = lista.reduce((s, x) => s + valor(x), 0) || 1;
  return lista.length ? `<div class="barras">${lista.map((x) => `
    <div class="barra-linha"><span>${esc(rotulo(x))}</span>
      <div class="trilho"><span class="${classe}" style="width:${(valor(x) / max) * 100}%"></span></div>
      <span class="negrito texto-p">${formatar(valor(x))} <span class="texto-suave">(${porcento(valor(x) / total * 100)})</span></span></div>`).join("")}</div>`
    : `<p class="texto-suave mb-0">Sem dados no período.</p>`;
}

function colunasFaturamento(porDia) {
  const dias = Math.round((lerData(fim) - lerData(inicio)) / 86400000) + 1;
  let pontos;
  if (dias <= 62) {
    pontos = Array.from({ length: dias }, (_, i) => { const d = somarDiasISO(inicio, i); return { rot: d.slice(8, 10), v: porDia[d] || 0, titulo: dataBR(d) }; });
  } else {
    const meses = {};
    Object.entries(porDia).forEach(([d, v]) => { meses[d.slice(0, 7)] = (meses[d.slice(0, 7)] || 0) + v; });
    pontos = Object.keys(meses).sort().map((m) => ({ rot: MESES[Number(m.slice(5)) - 1].slice(0, 3), v: meses[m], titulo: m }));
  }
  const max = Math.max(...pontos.map((p) => p.v), 1);
  return `<div class="colunas" role="img" aria-label="Faturamento no período">${pontos.map((p) => `
    <div class="col" title="${p.titulo}: ${moeda(p.v)}"><span class="b" style="height:${(p.v / max) * 100}%"></span><small>${p.rot}</small></div>`).join("")}</div>`;
}

async function renderRelatorios(box) {
  const r = await resumoFinanceiro(inicio, fim);
  const pctSalao = 100 - r.percentualRetirada;
  box.innerHTML = `
    <div class="stats">
      <div class="stat"><small>Faturamento</small><strong>${moeda(r.faturamento)}</strong><span>${r.atendimentos} atendimento(s)</span></div>
      <div class="stat"><small>Gastos</small><strong>${moeda(r.totalGastos)}</strong><span>${r.faturamento ? porcento(r.totalGastos / r.faturamento * 100) + " do faturamento" : "—"}</span></div>
      <div class="stat destaque"><small>Lucro líquido</small><strong>${moeda(r.lucro)}</strong><span>margem de ${porcento(r.margem)}</span></div>
      <div class="stat"><small>Ticket médio</small><strong>${moeda(r.ticketMedio)}</strong><span>${r.clientesAtendidas} cliente(s) atendida(s)</span></div>
    </div>

    <div class="layout-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Quanto posso tirar?</h2></div>
        <div class="divisao">
          <div class="linha"><span>Lucro líquido do período</span><strong>${moeda(r.lucro)}</strong></div>
          <div class="linha"><span>− Reserva para produtos da próxima semana<br><small class="texto-suave">${config.financeiro.reservaModo === "media" ? "média semanal das últimas 4 semanas" : "valor fixo definido nas configurações"}</small></span><strong>−${moeda(r.reserva)}</strong></div>
          <div class="linha total"><span>Disponível para dividir</span><span>${moeda(r.disponivel)}</span></div>
        </div>
        <div class="pizza-barra" aria-hidden="true"><span style="width:${r.percentualRetirada}%"></span><span style="width:${pctSalao}%"></span></div>
        <div class="grid-2" style="gap:.75rem">
          <div class="cartao" style="box-shadow:none;background:var(--ouro-suave)"><small class="negrito">PARA VOCÊ (${r.percentualRetirada}%)</small><div style="font-family:var(--fonte-titulo);font-size:1.6rem">${moeda(r.retirada)}</div></div>
          <div class="cartao" style="box-shadow:none;background:var(--preto);color:#f3ead7"><small class="negrito" style="color:var(--ouro)">FICA NO SALÃO (${pctSalao}%)</small><div style="font-family:var(--fonte-titulo);font-size:1.6rem">${moeda(r.ficaNoSalao + r.reserva)}</div><small style="color:#b9af99">${moeda(r.reserva)} de reserva + ${moeda(r.ficaNoSalao)} de caixa</small></div>
        </div>
        ${r.lucro < r.reserva ? `<div class="aviso-box mt-2 mb-0">O lucro do período não cobre a reserva de produtos. Melhor não fazer retirada agora.</div>` : ""}
        <p class="texto-p texto-suave mt-2 mb-0">Percentuais e forma da reserva: <a href="configuracoes.html#financeiro">Configurações</a>.</p>
      </section>

      <section class="bloco">
        <div class="bloco-titulo"><h2>Gastos por categoria</h2></div>
        ${barras(r.porCategoria, (x) => x.categoria, (x) => x.valor, moeda, "vermelho")}
      </section>
    </div>

    <section class="bloco mt-3">
      <div class="bloco-titulo"><h2>Faturamento ${Math.round((lerData(fim) - lerData(inicio)) / 86400000) > 62 ? "por mês" : "por dia"}</h2></div>
      ${colunasFaturamento(r.porDia)}
    </section>

    <div class="grid-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Mais realizados</h2></div>
        ${barras(r.maisFeitos.slice(0, 8), (x) => x.nome, (x) => x.qtd, (v) => `${v}x`, "escuro")}
      </section>
      <section class="bloco">
        <div class="bloco-titulo"><h2>Mais faturam</h2></div>
        ${barras(r.maisFaturam.slice(0, 8), (x) => x.nome, (x) => x.faturamento, moeda)}
      </section>
    </div>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Formas de pagamento</h2></div>
      ${barras(r.formas, (x) => x.forma, (x) => x.valor, moeda, "escuro")}
    </section>`;
}

async function renderGastos(box) {
  const lista = await listarGastos({ inicio, fim });
  const total = lista.reduce((s, g) => s + g.valor, 0);
  box.innerHTML = `
    <section class="bloco">
      <div class="bloco-titulo"><h2>${lista.length} gasto(s)</h2><strong>${moeda(total)}</strong></div>
      ${lista.length ? `<div class="tabela-wrap"><table class="tabela">
        <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th><th></th></tr></thead>
        <tbody>${lista.map((g) => `<tr>
          <td>${dataBR(g.data)}</td><td><span class="badge badge-neutro">${esc(g.categoria)}</span></td><td>${esc(g.descricao)}</td>
          <td class="num negrito">${moeda(g.valor)}</td>
          <td class="num"><div class="flex" style="justify-content:flex-end">
            <button class="btn btn-texto btn-p" data-repetir="${g.id}" title="Lançar de novo com a data de hoje">Repetir</button>
            <button class="icone-btn" data-editar="${g.id}" aria-label="Editar">${icone.editar}</button>
            <button class="icone-btn" data-excluir="${g.id}" aria-label="Excluir">${icone.lixo}</button></div></td>
        </tr>`).join("")}</tbody></table></div>` : `<div class="vazio">Nenhum gasto no período.</div>`}
    </section>`;
  $$("[data-editar]", box).forEach((b) => b.onclick = () => abrirGasto(lista.find((g) => g.id === Number(b.dataset.editar))));
  $$("[data-repetir]", box).forEach((b) => b.onclick = () => { const g = lista.find((x) => x.id === Number(b.dataset.repetir)); abrirGasto({ ...g, id: null, data: hojeISO() }); });
  $$("[data-excluir]", box).forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir este gasto?", { botao: "Excluir", perigo: true }))) return;
    await excluirGasto(Number(b.dataset.excluir)); render();
  });
}

function abrirGasto(g = null) {
  abrirModal({
    titulo: g?.id ? "Editar gasto" : "Lançar gasto",
    html: `
      <div class="linha-campos">
        <div class="campo"><label for="g-data">Data</label><input class="input" type="date" id="g-data" value="${g?.data || hojeISO()}"></div>
        <div class="campo"><label for="g-valor">Valor (R$)</label><input class="input" type="number" min="0" step="0.01" inputmode="decimal" id="g-valor" value="${g?.valor ?? ""}"></div>
      </div>
      <div class="campo"><label for="g-cat">Categoria</label><select class="select" id="g-cat">
        ${CATEGORIAS_GASTO.map((c) => `<option ${g?.categoria === c ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div class="campo"><label for="g-desc">Descrição</label><input class="input" id="g-desc" value="${esc(g?.descricao)}" placeholder="Ex.: reposição de máscara e shampoo"></div>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Salvar</button></div>`,
    aoAbrir: (el, fechar) => {
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => salvarGasto({
          ...(g?.id ? { id: g.id } : {}),
          data: $("#g-data", el).value, valor: parseFloat($("#g-valor", el).value),
          categoria: $("#g-cat", el).value, descricao: $("#g-desc", el).value.trim(),
        }));
        if (r === FALHA) return;
        fechar(); toast("Gasto salvo.", "sucesso"); render();
      });
    },
  });
}

async function render() {
  $("#pagina").innerHTML = cabecalho() + `<div id="conteudo"><div class="vazio">Calculando…</div></div>`;
  $$("[data-aba]").forEach((b) => b.onclick = () => { aba = b.dataset.aba; render(); });
  $("#novo-gasto").onclick = () => abrirGasto();
  $("#filtro").onchange = (e) => {
    filtro = e.target.value;
    if (["dia", "semana", "mes", "ano"].includes(filtro)) [inicio, fim] = periodoDoFiltro(filtro);
    if (filtro === "dia-esp") fim = inicio;
    if (filtro === "mes-esp") [inicio, fim] = periodoDoFiltro("mes", inicio);
    render();
  };
  $("#f-dia")?.addEventListener("change", (e) => { if (e.target.value) { inicio = fim = e.target.value; render(); } });
  $("#f-mes")?.addEventListener("change", (e) => { if (e.target.value) { [inicio, fim] = periodoDoFiltro("mes", `${e.target.value}-01`); render(); } });
  $("#f-ini")?.addEventListener("change", (e) => { if (e.target.value) { inicio = e.target.value; if (fim < inicio) fim = inicio; render(); } });
  $("#f-fim")?.addEventListener("change", (e) => { if (e.target.value) { fim = e.target.value; if (fim < inicio) inicio = fim; render(); } });
  const box = $("#conteudo");
  if (aba === "relatorios") await renderRelatorios(box); else await renderGastos(box);
}
render();
