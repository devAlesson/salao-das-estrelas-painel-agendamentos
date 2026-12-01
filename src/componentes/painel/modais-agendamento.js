/* =====================================================================
   PAINEL-AGENDAMENTOS.JS — Janelas de ação sobre agendamentos
   ---------------------------------------------------------------------
   Usadas no Resumo, na Agenda, nas Solicitações e na Ficha da cliente:
   detalhes, confirmar, recusar, remarcar, cancelar, finalizar e
   criar um agendamento pelo painel (inclusive ENCAIXE).

   Depois de cada ação aparece o botão "Avisar no WhatsApp", que abre
   o WhatsApp pessoal da dona com a mensagem pronta (link wa.me).
   ===================================================================== */

import * as api from "../../servicos/api.js";
import { abrirModal, toast, confirmar, comCarregando, FALHA, $, $$ } from "../comum/dialogos.js";
import { icone } from "../comum/icones.js";
import { selo } from "../comum/selos.js";
import { linkWhatsApp } from "../comum/midia.js";
import { campoData } from "../comum/calendario.js";
import { preencherMensagem } from "../../regras/mensagens.js";
import { ROTULOS, FORMAS_PAGAMENTO } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, telefone } from "../../utils/formatacao.js";
import { dataExtenso, dataBR, duracaoTexto, hojeISO, paraMinutos, paraHora } from "../../utils/datas.js";

const statusBadge = selo;

let cacheConfig = null;
async function config() { return (cacheConfig ??= await api.obterConfig()); }

/** Monta o link do WhatsApp com o modelo de mensagem escolhido */
export async function linkMensagem(tipo, ag) {
  const cfg = await config();
  const texto = preencherMensagem(cfg.mensagens[tipo], {
    nome: ag.cliente?.nome.split(" ")[0] || "",
    servicos: ag.itens.map((i) => i.nome).join(" + "),
    data: dataBR(ag.data),
    hora: ag.inicio,
    desconto: cfg.descontoAniversario,
  });
  return linkWhatsApp(ag.cliente?.whatsapp, texto);
}

const nomesItens = (ag) => ag.itens.map((i) => esc(i.nome)).join(" + ");

/** Tela final de uma ação: mensagem de sucesso + botão do WhatsApp */
async function telaAviso(el, fechar, { titulo, tipoMensagem, ag, aoMudar }) {
  const link = await linkMensagem(tipoMensagem, ag);
  el.querySelector(".modal-corpo").innerHTML = `
    <div style="text-align:center">
      <div style="width:64px;height:64px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:var(--sucesso-suave);color:var(--sucesso)">${icone.check}</div>
      <h3 style="font-size:24px;margin-bottom:6px">${esc(titulo)}</h3>
      <p class="suave mb-2">${esc(ag.cliente?.nome)} · ${dataExtenso(ag.data)} às ${ag.inicio}</p>
      <a class="btn btn-whatsapp btn-bloco" href="${link}" target="_blank" rel="noopener" data-zap>${icone.whatsapp} Avisar no WhatsApp</a>
      <button class="btn btn-texto btn-bloco mt-1" data-fechar>Fechar</button>
    </div>`;
  el.querySelector("[data-fechar]").onclick = fechar;
  el.querySelector("[data-zap]").addEventListener("click", () => setTimeout(fechar, 300));
  aoMudar?.();
}

/* =====================================================================
   DETALHES + AÇÕES
   ===================================================================== */
export function abrirDetalhes(ag, { aoMudar } = {}) {
  abrirModal({
    titulo: "Agendamento",
    html: `
      <div class="flex-entre mb-1">
        <a href="cliente.html?id=${ag.clienteId}" class="negrito" style="font-size:1.15rem;color:inherit">${esc(ag.cliente?.nome)}</a>
        ${statusBadge(ag.status, ag.expirada)}
      </div>
      <p class="mb-1">${icone.calendario} <strong>${dataExtenso(ag.data)}</strong> às <strong>${ag.inicio}</strong> · ${duracaoTexto(ag.duracao)}
        ${ag.encaixe ? `<span class="tag-encaixe">encaixe</span>` : ""}</p>
      <p class="mb-1">${nomesItens(ag)}</p>
      <p class="mb-1">${ag.status === "concluido"
        ? `Valor final: <strong>${moeda(ag.valorFinal)}</strong> (${esc(ag.formaPagamento || "—")})`
        : `Valor estimado: <strong>${moeda(ag.valorEstimado)}</strong>`}</p>
      ${ag.observacao ? `<p class="suave">📝 ${esc(ag.observacao)}</p>` : ""}
      ${ag.expirada ? `<div class="caixa-aviso mb-2">Esta solicitação passou do prazo de resposta e não está mais segurando o horário. Você ainda pode confirmar se o horário estiver livre.</div>` : ""}
      <div class="modal-acoes" style="justify-content:flex-start">
        ${ag.status === "solicitado" ? `
          <button class="btn btn-escuro" data-acao="confirmar">${icone.check} Confirmar</button>
          <button class="btn btn-contorno" data-acao="remarcar">Outro horário</button>
          <button class="btn btn-texto" style="color:var(--erro)" data-acao="recusar">Recusar</button>` : ""}
        ${ag.status === "confirmado" ? `
          <button class="btn btn-ouro" data-acao="finalizar">Finalizar atendimento</button>
          <button class="btn btn-contorno" data-acao="remarcar">Remarcar</button>
          <button class="btn btn-texto" style="color:var(--erro)" data-acao="cancelar">Cancelar</button>` : ""}
        <a class="btn btn-whatsapp btn-p" target="_blank" rel="noopener" href="${linkWhatsApp(ag.cliente?.whatsapp)}">${icone.whatsapp} ${telefone(ag.cliente?.whatsapp)}</a>
      </div>`,
    aoAbrir: (el, fechar) => {
      $$("[data-acao]", el).forEach((b) => b.addEventListener("click", async () => {
        const acao = b.dataset.acao;
        if (acao === "confirmar") {
          const r = await comCarregando(b, () => api.confirmarAgendamento(ag.id));
          if (r !== FALHA) telaAviso(el, fechar, { titulo: "Agendamento confirmado!", tipoMensagem: "confirmacao", ag: r, aoMudar });
        }
        if (acao === "recusar") {
          fechar();
          if (!(await confirmar(`Recusar a solicitação de ${ag.cliente?.nome}?`, { botao: "Recusar", perigo: true }))) return;
          const r = await api.recusarAgendamento(ag.id);
          abrirModal({ titulo: "Solicitação recusada", html: "", aoAbrir: (e2, f2) => telaAviso(e2, f2, { titulo: "Solicitação recusada", tipoMensagem: "recusa", ag: r, aoMudar }) });
        }
        if (acao === "cancelar") {
          fechar();
          if (!(await confirmar(`Cancelar o horário de ${ag.cliente?.nome} (${dataBR(ag.data)} às ${ag.inicio})?`, { botao: "Cancelar horário", perigo: true }))) return;
          const r = await api.cancelarAgendamento(ag.id);
          abrirModal({ titulo: "Horário cancelado", html: "", aoAbrir: (e2, f2) => telaAviso(e2, f2, { titulo: "Horário cancelado", tipoMensagem: "cancelamento", ag: r, aoMudar }) });
        }
        if (acao === "remarcar") { fechar(); abrirRemarcar(ag, { aoMudar }); }
        if (acao === "finalizar") { fechar(); abrirFinalizar(ag, { aoMudar }); }
      }));
    },
  });
}

/* =====================================================================
   ESCOLHER HORÁRIO (usado em remarcar e novo agendamento)
   Mostra os horários livres; também permite digitar um horário
   manual, que pode virar ENCAIXE se já houver alguém.
   ===================================================================== */
const OPCOES_HORA = Array.from({ length: (21 - 6) * 4 + 1 }, (_, i) => paraHora(6 * 60 + i * 15));

function htmlSeletorHorario() {
  return `
    <div class="campo"><span class="rotulo">Data</span><div id="h-data"></div></div>
    <div class="rotulo mb-1">Horários livres</div>
    <div class="horarios-p" id="h-livres"></div>
    <div class="campo mt-2"><label for="h-manual">Ou escolha outro horário (encaixe)</label>
      <select class="select" id="h-manual"><option value="">—</option>${OPCOES_HORA.map((h) => `<option>${h}</option>`).join("")}</select></div>`;
}

function ligarSeletorHorario(el, obterDuracao, ignorarId = null, dataInicial = hojeISO()) {
  const estado = { hora: null };
  const campo = campoData($("#h-data", el), { valor: dataInicial, aoMudar: () => { estado.hora = null; carregar(); } });
  async function carregar() {
    const dur = await obterDuracao();
    const box = $("#h-livres", el);
    if (!dur) { box.innerHTML = `<span class="suave texto-p">Escolha o serviço primeiro.</span>`; return; }
    const livres = await api.horariosLivres(campo.valor(), dur, { paraCliente: false, ignorarId });
    box.innerHTML = livres.length
      ? livres.map((h) => `<button type="button" class="${h === estado.hora ? "sel" : ""}" data-h="${h}">${h}</button>`).join("")
      : `<span class="suave texto-p">Sem horários livres (dia fechado ou lotado). Escolha um horário abaixo para encaixar.</span>`;
    $$("[data-h]", box).forEach((b) => b.addEventListener("click", () => {
      estado.hora = b.dataset.h; $("#h-manual", el).value = "";
      $$("[data-h]", box).forEach((x) => x.classList.toggle("sel", x === b));
    }));
  }
  $("#h-manual", el).addEventListener("change", (e) => { estado.hora = e.target.value || null; $$("[data-h]", el).forEach((x) => x.classList.remove("sel")); });
  carregar();
  return { estado, recarregar: carregar, data: () => campo.valor() };
}

/** Pergunta se a dona quer encaixar quando o horário já está ocupado */
async function confirmarEncaixe(data, hora, duracao, ignorarId) {
  const choques = await api.verificarConflitos(data, hora, duracao, ignorarId);
  const nomes = choques.map((c) => `${c.cliente?.nome} (${c.inicio})`).join(", ");
  return confirmar(`Esse horário já tem atendimento: ${nomes}. Deseja encaixar mesmo assim?`, { titulo: "Encaixe", botao: "Encaixar" });
}

/* =====================================================================
   REMARCAR
   ===================================================================== */
export function abrirRemarcar(ag, { aoMudar } = {}) {
  abrirModal({
    titulo: ag.status === "solicitado" ? "Sugerir outro horário" : "Remarcar",
    html: `<p class="suave mb-2">${esc(ag.cliente?.nome)} · ${nomesItens(ag)} · ${duracaoTexto(ag.duracao)}</p>
      ${htmlSeletorHorario()}
      <div class="modal-acoes"><button class="btn btn-escuro" data-salvar>Salvar novo horário</button></div>`,
    aoAbrir: (el, fechar) => {
      const sel = ligarSeletorHorario(el, async () => ag.duracao, ag.id, ag.data >= hojeISO() ? ag.data : hojeISO());
      $("[data-salvar]", el).addEventListener("click", async (ev) => {
        const data = sel.data(), hora = sel.estado.hora;
        if (!data || !hora) return toast("Escolha data e horário.", "erro");
        let r = await comCarregando(ev.currentTarget, () => api.remarcarAgendamento(ag.id, data, hora).catch((e) => { if (e.message === "CONFLITO") return "CONFLITO"; throw e; }));
        if (r === FALHA) return;
        if (r === "CONFLITO") {
          if (!(await confirmarEncaixe(data, hora, ag.duracao, ag.id))) return;
          r = await api.remarcarAgendamento(ag.id, data, hora, true);
        }
        telaAviso(el, fechar, { titulo: "Horário remarcado!", tipoMensagem: "remarcacao", ag: r, aoMudar });
      });
    },
  });
}

/* =====================================================================
   FINALIZAR ATENDIMENTO
   Confirma o valor final (pode ser diferente do estimado), a forma de
   pagamento, observações e, se o cabelo mudou, atualiza a ficha.
   O atendimento vai para o histórico e entra no faturamento.
   ===================================================================== */
export async function abrirFinalizar(ag, { aoMudar } = {}) {
  const ficha = await api.obterFichaCliente(ag.clienteId);
  const c = structuredClone(ficha.cliente.caracteristicas);
  const grupo = (chave, titulo) => `
    <div class="mb-1"><div class="rotulo mb-1">${titulo}</div><div class="grupo-opcoes">
      ${Object.entries(ROTULOS[chave]).map(([k, v]) => `<button type="button" class="op ${c[chave] === k ? "sel" : ""}" data-g="${chave}" data-v="${k}">${v}</button>`).join("")}
    </div></div>`;
  abrirModal({
    titulo: "Finalizar atendimento",
    html: `
      <p class="suave">${esc(ag.cliente?.nome)} · ${nomesItens(ag)}</p>
      <div class="grade-campos">
        <div class="campo"><label for="f-valor">Valor final (R$)</label>
          <input class="input" id="f-valor" type="number" min="0" step="0.01" inputmode="decimal" value="${ag.valorEstimado}">
          <small>Estimado: ${moeda(ag.valorEstimado)}</small></div>
        <div class="campo"><label for="f-forma">Forma de pagamento</label>
          <select class="select" id="f-forma">${FORMAS_PAGAMENTO.map((f) => `<option>${f}</option>`).join("")}</select></div>
      </div>
      <div class="campo"><label for="f-obs">Observação (opcional)</label>
        <textarea class="textarea" id="f-obs" placeholder="Ex.: usou máscara X, pediu franja mais curta…"></textarea></div>
      <details class="mb-1">
        <summary class="negrito" style="cursor:pointer">O cabelo mudou? Atualizar ficha</summary>
        <div class="mt-2">
          ${grupo("tamanho", "Tamanho")}${grupo("volume", "Volume")}${grupo("tipo", "Tipo")}
          <div class="rotulo mb-1">Química</div>
          <div class="flex"><label class="switch"><input type="checkbox" id="f-quim" ${c.quimica.tem ? "checked" : ""}><span class="trilho"></span>Tem química</label></div>
          <input class="input mt-1" id="f-quim-qual" placeholder="Qual?" value="${esc(c.quimica.qual)}">
        </div>
      </details>
      <div class="modal-acoes"><button class="btn btn-ouro btn-bloco" data-ok>${icone.check} Finalizar e lançar no faturamento</button></div>`,
    aoAbrir: (el, fechar) => {
      $$("[data-g]", el).forEach((b) => b.addEventListener("click", () => {
        c[b.dataset.g] = b.dataset.v;
        $$(`[data-g="${b.dataset.g}"]`, el).forEach((x) => x.classList.toggle("sel", x === b));
      }));
      $("[data-ok]", el).addEventListener("click", async (ev) => {
        c.quimica = { tem: $("#f-quim", el).checked, qual: $("#f-quim", el).checked ? $("#f-quim-qual", el).value.trim() : "" };
        const r = await comCarregando(ev.currentTarget, () => api.finalizarAgendamento(ag.id, {
          valorFinal: parseFloat($("#f-valor", el).value),
          formaPagamento: $("#f-forma", el).value,
          observacao: $("#f-obs", el).value.trim(),
          caracteristicas: c,
        }));
        if (r === FALHA) return;
        fechar();
        toast(`Atendimento finalizado: ${moeda(r.valorFinal)} entrou no faturamento.`, "sucesso");
        aoMudar?.();
      });
    },
  });
}

/* =====================================================================
   NOVO AGENDAMENTO PELO PAINEL (cliente ligou, chegou no salão…)
   ===================================================================== */
export async function abrirNovoAgendamento({ data = hojeISO(), clienteId = null, aoMudar } = {}) {
  const [clientes, servicos, combos] = await Promise.all([api.listarClientes(), api.listarServicos({ somenteAtivos: true }), api.listarCombos()]);
  const selecao = [];
  let pedido = null;
  abrirModal({
    titulo: "Novo agendamento",
    largo: true,
    html: `
      <div class="campo"><label for="n-cliente">Cliente</label>
        <select class="select" id="n-cliente"><option value="">Escolha…</option>
          ${clientes.map((c) => `<option value="${c.id}" ${c.id === clienteId ? "selected" : ""}>${esc(c.nome)} — ${telefone(c.whatsapp)}</option>`).join("")}
        </select>
        <small>Cliente nova? Cadastre primeiro em <a href="clientes.html">Clientes</a>.</small></div>
      <div class="rotulo mb-1">Serviços</div>
      <div class="lista-checks mb-2">
        ${combos.filter((c) => c.ativo).map((c) => `<label class="check-linha"><input type="checkbox" data-tipo="combo" value="${c.id}"> ⭐ ${esc(c.nome)}</label>`).join("")}
        ${servicos.map((s) => `<label class="check-linha"><input type="checkbox" data-tipo="servico" value="${s.id}"> ${esc(s.nome)}</label>`).join("")}
      </div>
      <div class="caixa-info mb-2" id="n-resumo">Escolha a cliente e os serviços para calcular valor e duração.</div>
      ${htmlSeletorHorario()}
      <div class="modal-acoes"><button class="btn btn-escuro btn-bloco" data-criar>Agendar (já confirmado)</button></div>`,
    aoAbrir: (el, fechar) => {
      const sel = ligarSeletorHorario(el, async () => pedido?.duracao || 0, null, data);
      async function recalcular() {
        const cid = Number($("#n-cliente", el).value) || null;
        pedido = selecao.length && cid ? await api.calcularPedido(selecao, cid, sel.data()) : null;
        $("#n-resumo", el).innerHTML = pedido
          ? `Estimado para esta cliente: <strong>${moeda(pedido.total)}</strong> · ${duracaoTexto(pedido.duracao)}${pedido.aniversario ? " · 🎉 desconto de aniversário aplicado" : ""}`
          : "Escolha a cliente e os serviços para calcular valor e duração.";
        sel.recarregar();
      }
      $("#n-cliente", el).addEventListener("change", recalcular);
      $$("[data-tipo]", el).forEach((cb) => cb.addEventListener("change", () => {
        const item = { tipo: cb.dataset.tipo, id: Number(cb.value) };
        if (cb.checked) selecao.push(item);
        else selecao.splice(selecao.findIndex((s) => s.tipo === item.tipo && s.id === item.id), 1);
        recalcular();
      }));
      $("[data-criar]", el).addEventListener("click", async (ev) => {
        const clienteId = Number($("#n-cliente", el).value);
        const data = sel.data(), hora = sel.estado.hora;
        if (!clienteId || !selecao.length) return toast("Escolha a cliente e pelo menos um serviço.", "erro");
        if (!hora) return toast("Escolha o horário.", "erro");
        const dados = { clienteId, selecao, data, inicio: hora };
        let r = await comCarregando(ev.currentTarget, () => api.criarAgendamentoDona(dados).catch((e) => { if (e.message === "CONFLITO") return "CONFLITO"; throw e; }));
        if (r === FALHA) return;
        if (r === "CONFLITO") {
          if (!(await confirmarEncaixe(data, hora, pedido.duracao))) return;
          r = await api.criarAgendamentoDona({ ...dados, permitirEncaixe: true });
        }
        telaAviso(el, fechar, { titulo: r.encaixe ? "Encaixe agendado!" : "Agendamento criado!", tipoMensagem: "confirmacao", ag: r, aoMudar });
      });
      recalcular();
    },
  });
}

/** Linha de agendamento usada em várias telas do painel */
export function htmlItemAgendamento(a, { mostrarData = false } = {}) {
  const fim = paraMinutos(a.inicio) + a.duracao;
  return `
    <div class="item-ag" data-ag="${a.id}">
      <div class="hora">${a.inicio}<small>${mostrarData ? dataBR(a.data).slice(0, 5) : `até ${String(Math.floor(fim / 60)).padStart(2, "0")}:${String(fim % 60).padStart(2, "0")}`}</small></div>
      <div>
        <div class="nome"><a href="cliente.html?id=${a.clienteId}">${esc(a.cliente?.nome)}</a> ${statusBadge(a.status, a.expirada)} ${a.encaixe ? `<span class="tag-encaixe">encaixe</span>` : ""}</div>
        <div class="det">${nomesItens(a)} · ${moeda(a.valorFinal ?? a.valorEstimado)}</div>
      </div>
      <div class="acoes">
        ${a.status === "solicitado" ? `<button class="btn btn-escuro btn-p" data-rapido="confirmar">Confirmar</button>` : ""}
        ${a.status === "confirmado" && a.data <= hojeISO() ? `<button class="btn btn-ouro btn-p" data-rapido="finalizar">Finalizar</button>` : ""}
        <button class="btn-icone" data-rapido="detalhes" aria-label="Detalhes">${icone.seta}</button>
      </div>
    </div>`;
}

/** Liga os botões das linhas criadas por htmlItemAgendamento */
export function ligarItensAgendamento(raiz, lista, aoMudar) {
  $$("[data-ag]", raiz).forEach((linha) => {
    const ag = lista.find((a) => a.id === Number(linha.dataset.ag));
    $$("[data-rapido]", linha).forEach((b) => b.addEventListener("click", async (e) => {
      e.stopPropagation();
      const acao = b.dataset.rapido;
      if (acao === "detalhes") abrirDetalhes(ag, { aoMudar });
      if (acao === "finalizar") abrirFinalizar(ag, { aoMudar });
      if (acao === "confirmar") {
        const r = await comCarregando(b, () => api.confirmarAgendamento(ag.id));
        if (r === FALHA) return;
        abrirModal({ titulo: "Confirmado", html: "", aoAbrir: (el, f) => telaAviso(el, f, { titulo: "Agendamento confirmado!", tipoMensagem: "confirmacao", ag: r, aoMudar }) });
      }
    }));
  });
}
