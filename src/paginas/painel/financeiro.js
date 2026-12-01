/* =====================================================================
   FINANCEIRO — relatórios (Chart.js) e gastos
   ---------------------------------------------------------------------
   Receitas: entram sozinhas quando um atendimento é finalizado.
   Gastos: a dona lança (produtos, funcionária, aluguel…).
   Todo número vem comparado com o período anterior de mesmo tamanho.
   ===================================================================== */
import { montarPainel } from "../../componentes/painel/layout.js";
import { resumoFinanceiro, listarGastos, salvarGasto, excluirGasto, obterConfig } from "../../servicos/api.js";
import { $, $$, abrirModal, comCarregando, confirmar, toast, FALHA, contarAte } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { campoData } from "../../componentes/comum/calendario.js";
import { graficoLinha, miniLinha, graficoRosca, CORES_CATEGORIAS } from "../../componentes/comum/graficos.js";
import { periodoDoFiltro } from "../../regras/financeiro.js";
import { CATEGORIAS_GASTO } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, moedaCurta, porcento } from "../../utils/formatacao.js";
import { hojeISO, dataBR, somarDiasISO, lerData, MESES, DIAS_CURTOS } from "../../utils/datas.js";

await montarPainel("financeiro");
const config = await obterConfig();
let aba = "relatorios", tipo = "mes", ref = hojeISO();
let [inicio, fim] = periodoDoFiltro("mes", ref);
let rankingPor = "faturamento";

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
function tituloPeriodo() {
  const d = lerData(inicio);
  if (tipo === "mes") return `${cap(MESES[d.getMonth()])} <em class="ouro-esc">em números</em>`;
  if (tipo === "ano") return `${d.getFullYear()} <em class="ouro-esc">em números</em>`;
  if (tipo === "dia") return `${inicio === hojeISO() ? "Hoje" : dataBR(inicio)} <em class="ouro-esc">em números</em>`;
  if (tipo === "semana") return `Semana <em class="ouro-esc">em números</em>`;
  return `Período <em class="ouro-esc">em números</em>`;
}
function rotuloNavegador() {
  const d = lerData(inicio);
  if (tipo === "mes") return `${cap(MESES[d.getMonth()]).slice(0, 3)} ${d.getFullYear()}`;
  if (tipo === "ano") return String(d.getFullYear());
  if (tipo === "dia") return dataBR(inicio);
  return `${dataBR(inicio).slice(0, 5)} – ${dataBR(fim).slice(0, 5)}`;
}
const comparadoCom = { dia: "o dia anterior", semana: "a semana passada", mes: "o mês anterior", ano: "o ano anterior", periodo: "o período anterior" };

function variacao(atual, anterior, inverso = false) {
  if (!anterior) return `<span class="variacao neutra">sem base para comparar</span>`;
  const pct = (atual - anterior) / Math.abs(anterior) * 100;
  const bom = inverso ? pct <= 0 : pct >= 0;
  return `<span class="variacao ${bom ? "sobe" : "desce"}">${pct >= 0 ? "↑" : "↓"} ${porcento(Math.abs(pct))} vs ${comparadoCom[tipo]}</span>`;
}

function mover(direcao) {
  if (tipo === "dia") ref = somarDiasISO(ref, direcao);
  if (tipo === "semana") ref = somarDiasISO(ref, 7 * direcao);
  if (tipo === "mes") { const d = lerData(inicio); d.setMonth(d.getMonth() + direcao); ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; }
  if (tipo === "ano") ref = `${Number(inicio.slice(0, 4)) + direcao}-01-01`;
  [inicio, fim] = periodoDoFiltro(tipo, ref);
  render();
}

async function render() {
  $("#pagina").innerHTML = `
    <div class="cabecalho">
      <div><p class="sobretitulo">Financeiro</p><h1>${tituloPeriodo()}</h1></div>
      <div class="acoes"><button class="btn btn-escuro" id="novo-gasto">${icone.mais} Lançar gasto</button></div>
    </div>
    <div class="flex-entre flex-wrap mb-2">
      <div class="segmentado" role="tablist" aria-label="Período">
        ${[["dia", "Hoje"], ["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"], ["periodo", "Personalizado"]].map(([v, t]) => `<button role="tab" data-tipo="${v}" aria-selected="${tipo === v}">${t}</button>`).join("")}
      </div>
      ${tipo === "periodo"
        ? `<div class="flex flex-wrap"><div id="f-ini" style="width:160px"></div><span class="suave">até</span><div id="f-fim" style="width:160px"></div></div>`
        : `<div class="segmentado" style="align-items:center">
            <button data-mover="-1" aria-label="Período anterior" style="padding:8px 12px">${icone.voltar}</button>
            <span class="negrito texto-p" style="padding:0 6px;white-space:nowrap">${rotuloNavegador()}</span>
            <button data-mover="1" aria-label="Próximo período" style="padding:8px 12px">${icone.seta}</button></div>`}
    </div>
    <div class="segmentado mb-2" role="tablist">
      <button role="tab" data-aba="relatorios" aria-selected="${aba === "relatorios"}">${icone.grafico} Relatórios</button>
      <button role="tab" data-aba="gastos" aria-selected="${aba === "gastos"}">${icone.dinheiro} Gastos</button>
    </div>
    <div id="conteudo"><div class="esqueleto" style="min-height:300px"></div></div>`;

  $$("[data-tipo]").forEach((b) => b.onclick = () => {
    tipo = b.dataset.tipo;
    if (tipo !== "periodo") { ref = hojeISO(); [inicio, fim] = periodoDoFiltro(tipo, ref); }
    render();
  });
  $$("[data-mover]").forEach((b) => b.onclick = () => mover(Number(b.dataset.mover)));
  $$("[data-aba]").forEach((b) => b.onclick = () => { aba = b.dataset.aba; render(); });
  $("#novo-gasto").onclick = () => abrirGasto();
  if (tipo === "periodo") {
    campoData($("#f-ini"), { valor: inicio, rotulo: "De", aoMudar: (iso) => { inicio = iso; if (fim < inicio) fim = inicio; render(); } });
    campoData($("#f-fim"), { valor: fim, rotulo: "Até", aoMudar: (iso) => { fim = iso; if (fim < inicio) inicio = fim; render(); } });
  }
  if (aba === "relatorios") await renderRelatorios(); else await renderGastos();
}

/* ---------------- Relatórios ---------------- */
async function renderRelatorios() {
  const { atual: r, anterior: a } = await resumoFinanceiro(tipo, inicio, fim);
  const ranking = rankingPor === "faturamento" ? r.maisFaturam : r.maisFeitos;
  const maxRank = Math.max(1, ...ranking.map((x) => (rankingPor === "faturamento" ? x.faturamento : x.qtd)));
  const totalFormas = r.formas.reduce((t, f) => t + f.valor, 0) || 1;
  const pctReserva = r.lucro > 0 ? Math.min(100, (r.reserva / r.lucro) * 100) : 0;
  const pctVoce = r.lucro > 0 ? (r.retirada / r.lucro) * 100 : 0;
  const pctCaixa = r.lucro > 0 ? (r.caixa / r.lucro) * 100 : 0;

  $("#conteudo").innerHTML = `
    <div class="grade g4">
      <section class="kpi escuro kpi-heroi">
        <div style="display:flex;flex-direction:column;gap:8px">
          <small>Lucro líquido</small>
          <strong class="ouro" id="n-lucro">${moeda(r.lucro)}</strong>
          ${variacao(r.lucro, a.lucro)}
          <span class="obs">Margem de ${porcento(r.margem)}: de cada R$ 1 que entrou, sobraram R$ ${(r.margem / 100).toFixed(2).replace(".", ",")}</span>
        </div>
        <div class="mini-grafico"><canvas id="g-mini" aria-hidden="true"></canvas></div>
      </section>
      <section class="kpi"><small>Faturamento</small><strong id="n-fat">${moeda(r.faturamento)}</strong>${variacao(r.faturamento, a.faturamento)}<span class="obs">${r.atendimentos} atendimento${r.atendimentos === 1 ? "" : "s"} · ticket médio ${moedaCurta(r.ticketMedio)}</span></section>
      <section class="kpi"><small>Gastos</small><strong id="n-gas">${moeda(r.totalGastos)}</strong>${variacao(r.totalGastos, a.totalGastos, true)}<span class="obs">${r.faturamento ? `${porcento(r.totalGastos / r.faturamento * 100)} do que entrou` : "—"}</span></section>
    </div>

    <div class="grade g3-1 mt-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Faturamento ${r.serie.tipo === "dia" ? "por dia" : "por mês"}</h2>
          <span class="texto-p suave">${r.serie.tipo === "dia" ? `média de <strong style="color:var(--texto)">${moedaCurta(r.faturamento / Math.max(1, r.serie.pontos.filter((p) => p.valor > 0).length))}</strong> por dia trabalhado` : ""}</span></div>
        <div class="grafico linha"><canvas id="g-linha" role="img" aria-label="Gráfico do faturamento no período"></canvas></div>
      </section>
      <section class="bloco">
        <div class="bloco-titulo"><h2>Para onde foi o dinheiro</h2></div>
        ${r.porCategoria.length ? `
          <div class="grafico rosca"><canvas id="g-rosca" role="img" aria-label="Gastos por categoria"></canvas>
            <div class="rosca-centro"><div><small>Gastos</small><strong>${moedaCurta(r.totalGastos)}</strong></div></div></div>
          <div class="legenda">${r.porCategoria.map((c, i) => `<div><i style="background:${CORES_CATEGORIAS[i % CORES_CATEGORIAS.length]}"></i><span>${esc(c.nome)}</span><em>${porcento(c.valor / r.totalGastos * 100)}</em><b>${moedaCurta(c.valor)}</b></div>`).join("")}</div>`
          : `<div class="vazio">Nenhum gasto no período.</div>`}
      </section>
    </div>

    <div class="grade g1-1 mt-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Quanto posso <em class="ouro-esc">tirar?</em></h2></div>
        <p class="suave texto-p">Lucro de <strong style="color:var(--texto)">${moedaCurta(r.lucro)}</strong> − <strong style="color:var(--texto)">${moedaCurta(r.reserva)}</strong> guardados para os produtos da próxima semana = <strong style="color:var(--texto)">${moedaCurta(r.disponivel)} para dividir</strong></p>
        <div class="barra-divisao" aria-hidden="true">
          <span style="width:0;background:#d9cfb9" data-largura="${pctReserva}"></span>
          <span style="width:0;background:linear-gradient(90deg,#b8913c,#f0d084)" data-largura="${pctVoce}"></span>
          <span style="width:0;background:#0d0b08" data-largura="${pctCaixa}"></span>
        </div>
        <div class="cofres">
          <div class="cofre reserva"><small>RESERVA PRODUTOS</small><strong>${moedaCurta(r.reserva)}</strong><span>${config.financeiro.reservaModo === "media" ? "média semanal" : "valor fixo"}</span></div>
          <div class="cofre voce"><small>PARA VOCÊ · ${r.percentualRetirada}%</small><strong>${moedaCurta(r.retirada)}</strong><span>pode retirar</span></div>
          <div class="cofre caixa"><small>CAIXA · ${100 - r.percentualRetirada}%</small><strong>${moedaCurta(r.caixa)}</strong><span>fica no salão</span></div>
        </div>
        ${r.lucro < r.reserva ? `<div class="caixa-aviso mt-2">O lucro do período ainda não cobre a reserva de produtos. Melhor não fazer retirada agora.</div>` : ""}
        <p class="texto-p suave mt-2">Ajuste os percentuais em <a href="configuracoes.html#financeiro" style="color:var(--ouro-texto);font-weight:700">Configurações</a>.</p>
      </section>

      <section class="bloco">
        <div class="bloco-titulo"><h2>Serviços campeões</h2>
          <div class="segmentado" role="tablist" style="padding:3px">
            <button role="tab" data-rank="faturamento" aria-selected="${rankingPor === "faturamento"}" style="padding:6px 12px">Faturamento</button>
            <button role="tab" data-rank="qtd" aria-selected="${rankingPor === "qtd"}" style="padding:6px 12px">Quantidade</button>
          </div></div>
        ${ranking.length ? `<div class="ranking">${ranking.slice(0, 6).map((x, i) => {
          const v = rankingPor === "faturamento" ? x.faturamento : x.qtd;
          return `<div class="ranking-item"><span class="medalha ${i < 3 ? `m${i + 1}` : ""}">${i + 1}º</span>
            <div class="corpo"><div class="linha"><strong>${esc(x.nome)}</strong><span>${rankingPor === "faturamento" ? moedaCurta(x.faturamento) : `${x.qtd}x`} <span class="suave texto-p">· ${rankingPor === "faturamento" ? `${x.qtd}x` : moedaCurta(x.faturamento)}</span></span></div>
            <div class="trilho-barra"><div class="${i === 0 ? "ouro-barra" : ""}" style="width:0" data-largura="${(v / maxRank) * 100}"></div></div></div></div>`;
        }).join("")}</div>` : `<div class="vazio">Nenhum atendimento no período.</div>`}
      </section>
    </div>

    <section class="bloco mt-2">
      <div class="bloco-titulo"><h2>Formas de pagamento</h2></div>
      ${r.formas.length ? `<div class="ranking">${r.formas.map((f) => `
        <div class="ranking-item"><div class="corpo"><div class="linha"><strong>${esc(f.nome)}</strong><span>${moedaCurta(f.valor)} <span class="suave texto-p">· ${porcento(f.valor / totalFormas * 100)}</span></span></div>
        <div class="trilho-barra"><div style="width:0;background:#0d0b08" data-largura="${f.valor / totalFormas * 100}"></div></div></div></div>`).join("")}</div>`
        : `<p class="suave">Sem atendimentos no período.</p>`}
    </section>`;

  // Números contando e barras crescendo
  contarAte($("#n-lucro"), r.lucro, moeda);
  contarAte($("#n-fat"), r.faturamento, moeda);
  contarAte($("#n-gas"), r.totalGastos, moeda);
  requestAnimationFrame(() => $$("[data-largura]").forEach((el) => { el.style.width = `${el.dataset.largura}%`; }));

  // Gráficos
  const pts = r.serie.pontos;
  const rotulos = pts.map((p) => (r.serie.tipo === "dia" ? p.chave.slice(8, 10) : cap(MESES[Number(p.chave.slice(5)) - 1]).slice(0, 3)));
  const titulos = pts.map((p) => (r.serie.tipo === "dia" ? `${DIAS_CURTOS[lerData(p.chave).getDay()]}, ${dataBR(p.chave).slice(0, 5)}` : cap(MESES[Number(p.chave.slice(5)) - 1])));
  graficoLinha($("#g-linha"), rotulos, pts.map((p) => p.valor), { titulos });
  // mini gráfico: lucro acumulado ao longo do período
  let acc = 0;
  miniLinha($("#g-mini"), pts.map((p) => (acc += p.valor)));
  if ($("#g-rosca")) graficoRosca($("#g-rosca"), r.porCategoria.map((c) => c.nome), r.porCategoria.map((c) => c.valor));

  $$("[data-rank]").forEach((b) => b.onclick = () => { rankingPor = b.dataset.rank; renderRelatorios(); });
}

/* ---------------- Gastos ---------------- */
async function renderGastos() {
  const lista = await listarGastos({ inicio, fim });
  const total = lista.reduce((s, g) => s + g.valor, 0);
  $("#conteudo").innerHTML = `
    <section class="bloco">
      <div class="bloco-titulo"><h2>${lista.length} gasto${lista.length === 1 ? "" : "s"}</h2><strong style="font-family:var(--f-titulo);font-size:24px;font-weight:400">${moeda(total)}</strong></div>
      ${lista.length ? `<table class="tabela">
        <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th><th class="num"></th></tr></thead>
        <tbody>${lista.map((g) => `<tr>
          <td class="suave">${dataBR(g.data)}</td>
          <td><span class="selo selo-neutro">${esc(g.categoria)}</span></td>
          <td class="suave">${esc(g.descricao)}</td>
          <td class="num"><strong>${moeda(g.valor)}</strong></td>
          <td class="num acoes-cel"><div class="flex" style="justify-content:flex-end">
            <button class="btn btn-texto btn-p" data-repetir="${g.id}" title="Lançar de novo com a data de hoje">Repetir</button>
            <button class="btn btn-icone" data-editar="${g.id}" aria-label="Editar">${icone.editar}</button>
            <button class="btn btn-icone" data-excluir="${g.id}" aria-label="Excluir">${icone.lixo}</button></div></td>
        </tr>`).join("")}</tbody></table>` : `<div class="vazio"><div class="vazio-icone">${icone.dinheiro}</div>Nenhum gasto no período.</div>`}
    </section>`;
  $$("[data-editar]").forEach((b) => b.onclick = () => abrirGasto(lista.find((g) => g.id === Number(b.dataset.editar))));
  $$("[data-repetir]").forEach((b) => b.onclick = () => { const g = lista.find((x) => x.id === Number(b.dataset.repetir)); abrirGasto({ ...g, id: null, data: hojeISO() }); });
  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir este gasto?", { botao: "Excluir", perigo: true }))) return;
    await excluirGasto(Number(b.dataset.excluir)); render();
  });
}

function abrirGasto(g = null) {
  abrirModal({
    titulo: g?.id ? "Editar gasto" : "Lançar gasto",
    html: `
      <div class="campo"><label for="g-valor">Valor (R$)</label><input class="input" type="number" min="0" step="0.01" inputmode="decimal" id="g-valor" value="${g?.valor ?? ""}" placeholder="0,00" style="font-size:22px;font-weight:700"></div>
      <div class="campo"><span class="rotulo">Categoria</span><div class="grupo-opcoes" id="g-cat">
        ${CATEGORIAS_GASTO.map((c) => `<button type="button" class="op ${(g?.categoria || "Produtos") === c ? "sel" : ""}" data-cat="${c}">${c}</button>`).join("")}</div></div>
      <div class="grade-campos">
        <div class="campo"><span class="rotulo">Data</span><div id="g-data"></div></div>
        <div class="campo"><label for="g-desc">Descrição</label><input class="input" id="g-desc" value="${esc(g?.descricao)}" placeholder="Ex.: reposição de máscara"></div>
      </div>
      <div class="modal-acoes"><button class="btn btn-escuro btn-bloco" data-ok>Salvar gasto</button></div>`,
    aoAbrir: (el, fechar) => {
      let categoria = g?.categoria || "Produtos";
      const data = campoData($("#g-data", el), { valor: g?.data || hojeISO() });
      $$("[data-cat]", el).forEach((b) => b.onclick = () => { categoria = b.dataset.cat; $$("[data-cat]", el).forEach((x) => x.classList.toggle("sel", x === b)); });
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => salvarGasto({
          ...(g?.id ? { id: g.id } : {}), data: data.valor(), valor: parseFloat($("#g-valor", el).value), categoria, descricao: $("#g-desc", el).value.trim(),
        }));
        if (r === FALHA) return;
        fechar(); toast("Gasto salvo.", "sucesso"); render();
      });
    },
  });
}

render();
