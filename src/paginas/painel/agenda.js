/* =====================================================================
   AGENDA — dia (linha do tempo) e semana (lista)
   Encaixes aparecem lado a lado. Aqui a dona também bloqueia horários.
   ===================================================================== */
import { montarPainel, aoAtualizar, atualizarContador } from "../../componentes/painel/layout.js";
import { listarAgendamentos, obterConfig, listarBloqueios, salvarBloqueio, excluirBloqueio } from "../../servicos/api.js";
import { abrirDetalhes, abrirNovoAgendamento, htmlItemAgendamento, ligarItensAgendamento } from "../../componentes/painel/modais-agendamento.js";
import { $, $$, abrirModal, comCarregando, confirmar, toast, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { campoData } from "../../componentes/comum/calendario.js";
import { esc } from "../../utils/seguranca.js";
import { hojeISO, somarDiasISO, dataExtenso, lerData, paraMinutos, paraHora, inicioSemana, dataCurta, duracaoTexto } from "../../utils/datas.js";

await montarPainel("agenda");
const config = await obterConfig();
let data = new URLSearchParams(location.search).get("data") || hojeISO();
let modo = "dia";
const PX_MIN = 72 / 60;
const HORAS = Array.from({ length: (22 - 6) * 4 + 1 }, (_, i) => paraHora(6 * 60 + i * 15));

async function render() {
  const bloqueios = await listarBloqueios();
  $("#pagina").innerHTML = `
    <div class="cabecalho">
      <div><p class="sobretitulo">Agenda</p><h1>${modo === "dia" ? dataExtenso(data).replace(/^(\w+)/, '<em class="ouro-esc">$1</em>') : `Semana de <em class="ouro-esc">${dataCurta(inicioSemana(data))}</em>`}</h1></div>
      <div class="acoes">
        <button class="btn btn-contorno" id="bloquear">${icone.cadeado} Bloquear horário</button>
        <button class="btn btn-escuro" id="novo">${icone.mais} Novo agendamento</button>
      </div>
    </div>
    <div class="flex-entre flex-wrap mb-2">
      <div class="segmentado" role="tablist">
        <button role="tab" data-modo="dia" aria-selected="${modo === "dia"}">Dia</button>
        <button role="tab" data-modo="semana" aria-selected="${modo === "semana"}">Semana</button>
      </div>
      <div class="flex" style="gap:6px">
        <button class="btn btn-icone" id="ant" aria-label="Anterior">${icone.voltar}</button>
        <button class="btn btn-contorno btn-p" id="hoje">Hoje</button>
        <div id="escolher-data" style="width:148px"></div>
        <button class="btn btn-icone" id="prox" aria-label="Próximo">${icone.seta}</button>
      </div>
    </div>
    <section class="bloco" id="conteudo"><div class="esqueleto"></div></section>
    ${bloqueios.length ? `<section class="bloco mt-2"><div class="bloco-titulo"><h2>Bloqueios futuros</h2></div>
      ${bloqueios.map((b) => `<div class="flex-entre" style="padding:10px 0;border-bottom:1px solid var(--borda)">
        <span><strong>${dataCurta(b.data)}</strong> · ${b.inicio ? `${b.inicio}–${b.fim}` : "dia todo"} ${b.motivo ? `· <span class="suave">${esc(b.motivo)}</span>` : ""}</span>
        <button class="btn btn-icone" data-del="${b.id}" aria-label="Remover bloqueio">${icone.lixo}</button></div>`).join("")}
    </section>` : ""}`;

  $$("[data-modo]").forEach((b) => b.addEventListener("click", () => { modo = b.dataset.modo; render(); }));
  const passo = modo === "dia" ? 1 : 7;
  $("#ant").onclick = () => { data = somarDiasISO(data, -passo); render(); };
  $("#prox").onclick = () => { data = somarDiasISO(data, passo); render(); };
  $("#hoje").onclick = () => { data = hojeISO(); render(); };
  campoData($("#escolher-data"), { valor: data, aoMudar: (iso) => { data = iso; render(); } });
  $("#novo").onclick = () => abrirNovoAgendamento({ data, aoMudar: atualizar });
  $("#bloquear").onclick = abrirBloqueio;
  $$("[data-del]").forEach((b) => b.addEventListener("click", async () => {
    if (await confirmar("Remover este bloqueio?")) { await excluirBloqueio(Number(b.dataset.del)); render(); }
  }));
  if (modo === "dia") renderDia(bloqueios); else renderSemana();
}

async function renderDia(bloqueios) {
  const lista = (await listarAgendamentos({ inicio: data, fim: data })).filter((a) => !["cancelado", "recusado"].includes(a.status));
  const exp = config.horarios[lerData(data).getDay()];
  const bloqDia = bloqueios.filter((b) => b.data === data);
  const diaTodo = bloqDia.some((b) => !b.inicio);
  const ini = Math.min(paraMinutos(exp.ativo ? exp.inicio : "08:00"), ...lista.map((a) => paraMinutos(a.inicio)));
  const fim = Math.max(paraMinutos(exp.ativo ? exp.fim : "18:00"), ...lista.map((a) => paraMinutos(a.inicio) + a.duracao));
  const h0 = Math.floor(ini / 60), h1 = Math.ceil(fim / 60);
  const topo = (min) => (min - h0 * 60) * PX_MIN;

  // Encaixes: quem se sobrepõe fica lado a lado
  const lado = {};
  lista.forEach((a, i) => lista.slice(0, i).forEach((b) => {
    const ai = paraMinutos(a.inicio), bi = paraMinutos(b.inicio);
    if (ai < bi + b.duracao && ai + a.duracao > bi) { lado[b.id] = "metade"; lado[a.id] = "metade2"; }
  }));

  $("#conteudo").innerHTML = `
    ${!exp.ativo || diaTodo ? `<div class="caixa-aviso mb-2">${diaTodo ? "Dia bloqueado." : "O salão não abre neste dia."} Você ainda pode encaixar alguém em "Novo agendamento".</div>` : ""}
    <div class="linha-tempo" style="height:${(h1 - h0) * 72}px">
      ${Array.from({ length: h1 - h0 }, (_, i) => `<div class="faixa-hora"><span>${String(h0 + i).padStart(2, "0")}:00</span><div></div></div>`).join("")}
      ${exp.ativo && exp.pausaInicio ? `<div class="bloco-pausa" style="top:${topo(paraMinutos(exp.pausaInicio))}px;height:${(paraMinutos(exp.pausaFim) - paraMinutos(exp.pausaInicio)) * PX_MIN}px">Intervalo</div>` : ""}
      ${bloqDia.filter((b) => b.inicio).map((b) => `<div class="bloco-pausa" style="top:${topo(paraMinutos(b.inicio))}px;height:${(paraMinutos(b.fim) - paraMinutos(b.inicio)) * PX_MIN}px">Bloqueado${b.motivo ? ` · ${esc(b.motivo)}` : ""}</div>`).join("")}
      ${lista.map((a) => `
        <button class="bloco-ag ${a.status} ${lado[a.id] || ""}" data-bloco="${a.id}" style="top:${topo(paraMinutos(a.inicio))}px;height:${Math.max(a.duracao * PX_MIN - 3, 34)}px">
          <strong>${a.inicio} · ${esc(a.cliente?.nome)}</strong>
          ${esc(a.itens.map((i) => i.nome).join(" + "))} · ${duracaoTexto(a.duracao)}${a.status === "solicitado" ? " · PENDENTE" : ""}${a.encaixe ? " · encaixe" : ""}
        </button>`).join("")}
    </div>
    ${!lista.length ? `<p class="suave mt-2" style="text-align:center">Nenhum atendimento neste dia.</p>` : ""}`;
  $$("[data-bloco]").forEach((b) => b.addEventListener("click", () => abrirDetalhes(lista.find((a) => a.id === Number(b.dataset.bloco)), { aoMudar: atualizar })));
}

async function renderSemana() {
  const ini = inicioSemana(data);
  const lista = (await listarAgendamentos({ inicio: ini, fim: somarDiasISO(ini, 6) })).filter((a) => !["cancelado", "recusado"].includes(a.status));
  const box = $("#conteudo");
  box.innerHTML = Array.from({ length: 7 }, (_, i) => somarDiasISO(ini, i)).map((d) => {
    const doDia = lista.filter((a) => a.data === d);
    return `<h3 style="font-size:19px;margin:18px 0 4px;${d === hojeISO() ? "color:var(--ouro-texto)" : ""}">${dataExtenso(d)}</h3>
      ${doDia.length ? doDia.map((a) => htmlItemAgendamento(a)).join("") : `<p class="livre">${config.horarios[lerData(d).getDay()].ativo ? "Livre" : "Fechado"}</p>`}`;
  }).join("");
  ligarItensAgendamento(box, lista, atualizar);
}

function abrirBloqueio() {
  const opcoes = `<option value="">Dia todo</option>${HORAS.map((h) => `<option>${h}</option>`).join("")}`;
  abrirModal({
    titulo: "Bloquear horário",
    html: `
      <p class="suave mb-2">As clientes não veem horários livres no período bloqueado.</p>
      <div class="campo"><span class="rotulo">Data</span><div id="b-data"></div></div>
      <div class="grade-campos">
        <div class="campo"><label for="b-ini">Das</label><select class="select" id="b-ini">${opcoes}</select></div>
        <div class="campo"><label for="b-fim">Até</label><select class="select" id="b-fim">${opcoes}</select></div>
      </div>
      <div class="campo"><label for="b-motivo">Motivo (só você vê)</label><input class="input" id="b-motivo" placeholder="Ex.: consulta médica, feriado"></div>
      <div class="modal-acoes"><button class="btn btn-escuro btn-bloco" data-ok>Bloquear</button></div>`,
    aoAbrir: (el, fechar) => {
      const campo = campoData($("#b-data", el), { valor: data < hojeISO() ? hojeISO() : data, min: hojeISO() });
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => salvarBloqueio({ data: campo.valor(), inicio: $("#b-ini", el).value, fim: $("#b-fim", el).value, motivo: $("#b-motivo", el).value.trim() }));
        if (r === FALHA) return;
        fechar(); toast("Horário bloqueado.", "sucesso"); render();
      });
    },
  });
}

async function atualizar() { await render(); atualizarContador(); }
aoAtualizar(render);
render();
