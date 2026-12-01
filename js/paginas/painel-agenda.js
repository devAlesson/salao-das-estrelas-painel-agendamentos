/* =====================================================================
   AGENDA — visão do dia (linha do tempo) e da semana (lista)
   Também é aqui que a dona bloqueia horários (folga, compromisso).
   Encaixes aparecem lado a lado na linha do tempo.
   ===================================================================== */

import { montarPainel, aoAtualizar, atualizarContador } from "../layout-painel.js";
import { listarAgendamentos, obterConfig, listarBloqueios, salvarBloqueio, excluirBloqueio } from "../api.js";
import { abrirDetalhes, abrirNovoAgendamento, htmlItemAgendamento, ligarItensAgendamento } from "../painel-agendamentos.js";
import { $, $$, esc, icone, abrirModal, comCarregando, confirmar, toast, FALHA } from "../ui.js";
import { hojeISO, somarDiasISO, dataExtenso, lerData, paraMinutos, inicioSemana, dataCurta, duracaoTexto } from "../datas.js";

await montarPainel("agenda");
const config = await obterConfig();
const params = new URLSearchParams(location.search);
let data = params.get("data") || hojeISO();
let modo = "dia";
const PX_MIN = 64 / 60; // 64px por hora

async function render() {
  const [bloqueios] = await Promise.all([listarBloqueios()]);
  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho">
      <div><h1>Agenda</h1><p>${modo === "dia" ? dataExtenso(data) : `Semana de ${dataCurta(inicioSemana(data))}`}</p></div>
      <div class="flex flex-wrap">
        <button class="btn btn-contorno btn-p" id="bloquear">Bloquear horário</button>
        <button class="btn btn-preto btn-p" id="novo">${icone.mais} Novo agendamento</button>
      </div>
    </div>
    <div class="flex-entre flex-wrap mb-2">
      <div class="abas mb-0">
        <button class="aba ${modo === "dia" ? "ativa" : ""}" data-modo="dia">Dia</button>
        <button class="aba ${modo === "semana" ? "ativa" : ""}" data-modo="semana">Semana</button>
      </div>
      <div class="navegador-data">
        <button class="icone-btn" id="ant" aria-label="Anterior">${icone.voltar}</button>
        <button class="btn btn-texto btn-p" id="hoje">Hoje</button>
        <input class="input" type="date" id="data" value="${data}">
        <button class="icone-btn" id="prox" aria-label="Próximo">${icone.seta}</button>
      </div>
    </div>
    <section class="bloco" id="conteudo"><div class="vazio">Carregando…</div></section>
    ${bloqueios.length ? `<section class="bloco"><div class="bloco-titulo"><h2>Bloqueios futuros</h2></div>
      ${bloqueios.map((b) => `<div class="flex-entre" style="padding:.45rem 0;border-bottom:1px solid var(--cinza-1)">
        <span><strong>${dataCurta(b.data)}</strong> · ${b.inicio ? `${b.inicio}–${b.fim}` : "dia todo"} ${b.motivo ? `· ${esc(b.motivo)}` : ""}</span>
        <button class="icone-btn" data-del-bloq="${b.id}" aria-label="Remover bloqueio">${icone.lixo}</button></div>`).join("")}
    </section>` : ""}`;

  $$("[data-modo]").forEach((b) => b.addEventListener("click", () => { modo = b.dataset.modo; render(); }));
  const passo = modo === "dia" ? 1 : 7;
  $("#ant").onclick = () => { data = somarDiasISO(data, -passo); render(); };
  $("#prox").onclick = () => { data = somarDiasISO(data, passo); render(); };
  $("#hoje").onclick = () => { data = hojeISO(); render(); };
  $("#data").onchange = (e) => { if (e.target.value) { data = e.target.value; render(); } };
  $("#novo").onclick = () => abrirNovoAgendamento({ data, aoMudar: atualizar });
  $("#bloquear").onclick = abrirBloqueio;
  $$("[data-del-bloq]").forEach((b) => b.addEventListener("click", async () => {
    if (await confirmar("Remover este bloqueio?")) { await excluirBloqueio(Number(b.dataset.delBloq)); render(); }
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

  const box = $("#conteudo");
  box.innerHTML = `
    ${!exp.ativo || diaTodo ? `<div class="aviso-box">${diaTodo ? "Dia bloqueado." : "O salão não abre neste dia."} Você ainda pode encaixar alguém manualmente.</div>` : ""}
    <div class="linha-tempo" style="height:${(h1 - h0) * 64}px">
      ${Array.from({ length: h1 - h0 }, (_, i) => `<div class="faixa-hora"><span>${String(h0 + i).padStart(2, "0")}:00</span><div></div></div>`).join("")}
      ${exp.ativo && exp.pausaInicio ? `<div class="bloco-pausa" style="top:${topo(paraMinutos(exp.pausaInicio))}px;height:${(paraMinutos(exp.pausaFim) - paraMinutos(exp.pausaInicio)) * PX_MIN}px">Intervalo</div>` : ""}
      ${bloqDia.filter((b) => b.inicio).map((b) => `<div class="bloco-pausa" style="top:${topo(paraMinutos(b.inicio))}px;height:${(paraMinutos(b.fim) - paraMinutos(b.inicio)) * PX_MIN}px">Bloqueado ${b.motivo ? `· ${esc(b.motivo)}` : ""}</div>`).join("")}
      ${lista.map((a) => `
        <button class="bloco-ag ${a.status} ${lado[a.id] || ""}" data-ag-bloco="${a.id}" style="top:${topo(paraMinutos(a.inicio))}px;height:${Math.max(a.duracao * PX_MIN - 2, 30)}px">
          <strong>${a.inicio} · ${esc(a.cliente?.nome)}</strong>
          ${esc(a.itens.map((i) => i.nome).join(" + "))} · ${duracaoTexto(a.duracao)}${a.status === "solicitado" ? " · PENDENTE" : ""}${a.encaixe ? " · encaixe" : ""}
        </button>`).join("")}
    </div>
    ${!lista.length ? `<p class="texto-suave mt-2 mb-0" style="text-align:center">Nenhum atendimento neste dia.</p>` : ""}`;
  $$("[data-ag-bloco]").forEach((b) => b.addEventListener("click", () => abrirDetalhes(lista.find((a) => a.id === Number(b.dataset.agBloco)), { aoMudar: atualizar })));
}

async function renderSemana() {
  const ini = inicioSemana(data);
  const lista = (await listarAgendamentos({ inicio: ini, fim: somarDiasISO(ini, 6) })).filter((a) => !["cancelado", "recusado"].includes(a.status));
  const box = $("#conteudo");
  box.innerHTML = Array.from({ length: 7 }, (_, i) => somarDiasISO(ini, i)).map((d) => {
    const doDia = lista.filter((a) => a.data === d);
    return `<h3 style="font-size:1rem;margin:1rem 0 .3rem;${d === hojeISO() ? "color:var(--ouro-escuro)" : ""}">${dataExtenso(d)}</h3>
      ${doDia.length ? doDia.map((a) => htmlItemAgendamento(a)).join("") : `<p class="livre mb-0">${config.horarios[lerData(d).getDay()].ativo ? "Livre" : "Fechado"}</p>`}`;
  }).join("");
  ligarItensAgendamento(box, lista, atualizar);
}

function abrirBloqueio() {
  abrirModal({
    titulo: "Bloquear horário",
    html: `
      <p class="texto-suave">As clientes não verão horários livres no período bloqueado.</p>
      <div class="campo"><label for="b-data">Data</label><input class="input" type="date" id="b-data" value="${data}" min="${hojeISO()}"></div>
      <div class="linha-campos">
        <div class="campo"><label for="b-ini">Início</label><input class="input" type="time" id="b-ini"></div>
        <div class="campo"><label for="b-fim">Fim</label><input class="input" type="time" id="b-fim"></div>
      </div>
      <small class="texto-suave">Deixe início e fim vazios para bloquear o dia inteiro.</small>
      <div class="campo mt-2"><label for="b-motivo">Motivo (só você vê)</label><input class="input" id="b-motivo" placeholder="Ex.: consulta médica, feriado"></div>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Bloquear</button></div>`,
    aoAbrir: (el, fechar) => {
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => salvarBloqueio({ data: $("#b-data", el).value, inicio: $("#b-ini", el).value, fim: $("#b-fim", el).value, motivo: $("#b-motivo", el).value.trim() }));
        if (r === FALHA) return;
        fechar(); toast("Horário bloqueado.", "sucesso"); render();
      });
    },
  });
}

async function atualizar() { await render(); atualizarContador(); }
aoAtualizar(render);
render();
