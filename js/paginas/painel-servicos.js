/* =====================================================================
   SERVIÇOS, COMBOS E PROMOÇÕES
   ---------------------------------------------------------------------
   Serviço: nome, descrição, valor inicial, duração e a tabela de
   ADICIONAIS por característica (R$ e minutos a mais).
   Combo: 2+ serviços com preço fixo ou % de desconto, com validade.
   Promoção: % de desconto num serviço (sobre o valor inicial), com
   validade e limite de vagas opcional.
   ===================================================================== */

import { montarPainel } from "../layout-painel.js";
import * as api from "../api.js";
import { $, $$, esc, moeda, icone, abrirModal, comCarregando, confirmar, toast, FALHA } from "../ui.js";
import { duracaoTexto, dataBR, hojeISO } from "../datas.js";
import { ROTULOS, GRUPOS_ADICIONAIS, vigente } from "../regras.js";
import { adicionaisVazios } from "../dados-ficticios.js";

await montarPainel("servicos");
let aba = new URLSearchParams(location.search).get("aba") || "servicos";
let servicos = [];

const validade = (x) => x.inicio || x.fim ? `${x.inicio ? dataBR(x.inicio) : "…"} até ${x.fim ? dataBR(x.fim) : "sem fim"}` : "Sem prazo";
const statusVig = (x) => vigente(x) ? `<span class="badge badge-concluido">No ar</span>` : x.ativo ? `<span class="badge badge-neutro">Fora da validade</span>` : `<span class="badge badge-cancelado">Desativado</span>`;

async function render() {
  servicos = await api.listarServicos();
  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho">
      <div><h1>Serviços e promoções</h1><p>O que aparece para as clientes na hora de agendar</p></div>
      <button class="btn btn-preto" id="novo">${icone.mais} ${{ servicos: "Novo serviço", combos: "Novo combo", promocoes: "Nova promoção" }[aba]}</button>
    </div>
    <div class="abas">
      <button class="aba ${aba === "servicos" ? "ativa" : ""}" data-aba="servicos">Serviços</button>
      <button class="aba ${aba === "combos" ? "ativa" : ""}" data-aba="combos">Combos</button>
      <button class="aba ${aba === "promocoes" ? "ativa" : ""}" data-aba="promocoes">Promoções</button>
    </div>
    <div id="conteudo" class="grade-cards"></div>`;
  $$("[data-aba]").forEach((b) => b.onclick = () => { aba = b.dataset.aba; history.replaceState(null, "", `?aba=${aba}`); render(); });
  $("#novo").onclick = () => ({ servicos: formServico, combos: formCombo, promocoes: formPromocao })[aba]();
  await ({ servicos: listaServicos, combos: listaCombos, promocoes: listaPromocoes })[aba]();
}

/* ---------------- Serviços ---------------- */
async function listaServicos() {
  $("#conteudo").innerHTML = servicos.map((s) => {
    const qtdAd = GRUPOS_ADICIONAIS.reduce((n, g) => n + Object.values(s.adicionais[g.chave]).filter((a) => a.valor || a.minutos).length, 0);
    return `<article class="card-p ${s.ativo ? "" : "inativo"}">
      <div class="flex-entre"><h3>${esc(s.nome)}</h3>${s.ativo ? "" : `<span class="badge badge-cancelado">Desativado</span>`}</div>
      <p class="texto-p texto-suave mb-0">${esc(s.descricao)}</p>
      <div><strong class="texto-ouro" style="font-size:1.2rem">${moeda(s.valorInicial)}</strong> <span class="texto-suave texto-p">· ${duracaoTexto(s.duracao)} · ${qtdAd} adicional(is)</span></div>
      <div class="rodape-card">
        <button class="icone-btn" data-excluir="${s.id}" aria-label="Excluir">${icone.lixo}</button>
        <button class="btn btn-contorno btn-p" data-editar="${s.id}">${icone.editar} Editar</button>
      </div>
    </article>`;
  }).join("");
  $$("[data-editar]").forEach((b) => b.onclick = () => formServico(servicos.find((s) => s.id === Number(b.dataset.editar))));
  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir este serviço? Se ele já foi usado em atendimentos, será apenas desativado para manter o histórico.", { botao: "Excluir", perigo: true }))) return;
    const r = await api.excluirServico(Number(b.dataset.excluir));
    toast(r === "desativado" ? "Serviço desativado (tem histórico)." : "Serviço excluído.", "sucesso"); render();
  });
}

function formServico(s = null) {
  const ad = structuredClone(s?.adicionais || adicionaisVazios());
  abrirModal({
    titulo: s ? "Editar serviço" : "Novo serviço",
    largo: true,
    html: `
      <div class="campo"><label for="s-nome">Nome</label><input class="input" id="s-nome" value="${esc(s?.nome)}"></div>
      <div class="campo"><label for="s-desc">Descrição (aparece para a cliente)</label><textarea class="textarea" id="s-desc">${esc(s?.descricao)}</textarea></div>
      <div class="linha-campos">
        <div class="campo"><label for="s-valor">Valor inicial (R$)</label><input class="input" type="number" min="0" step="0.01" id="s-valor" value="${s?.valorInicial ?? ""}"></div>
        <div class="campo"><label for="s-dur">Duração base (min)</label><input class="input" type="number" min="5" step="5" id="s-dur" value="${s?.duracao ?? 60}"></div>
      </div>
      <div class="rotulo">Adicionais por característica</div>
      <p class="texto-p texto-suave">Quanto soma ao valor e ao tempo para cada característica. Deixe 0 quando não muda nada.</p>
      <table class="tabela-adicionais">
        <thead><tr><th>Característica</th><th>+ R$</th><th>+ min</th></tr></thead>
        <tbody>${GRUPOS_ADICIONAIS.map((g) => `
          <tr class="grupo"><td colspan="3">${g.titulo}</td></tr>
          ${Object.keys(ad[g.chave]).map((op) => `<tr>
            <td>${ROTULOS[g.chave][op]}</td>
            <td><input class="input" type="number" min="0" step="1" data-ad="${g.chave}.${op}.valor" value="${ad[g.chave][op].valor}" aria-label="Adicional em reais: ${ROTULOS[g.chave][op]}"></td>
            <td><input class="input" type="number" min="0" step="5" data-ad="${g.chave}.${op}.minutos" value="${ad[g.chave][op].minutos}" aria-label="Minutos a mais: ${ROTULOS[g.chave][op]}"></td>
          </tr>`).join("")}`).join("")}
        </tbody>
      </table>
      <label class="switch mt-2"><input type="checkbox" id="s-ativo" ${s?.ativo !== false ? "checked" : ""}><span class="trilho"></span>Disponível para agendamento</label>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Salvar serviço</button></div>`,
    aoAbrir: (el, fechar) => {
      $("[data-ok]", el).addEventListener("click", async (e) => {
        $$("[data-ad]", el).forEach((i) => { const [g, op, campo] = i.dataset.ad.split("."); ad[g][op][campo] = Math.max(0, Number(i.value) || 0); });
        const r = await comCarregando(e.currentTarget, () => api.salvarServico({
          ...(s ? { id: s.id } : {}),
          nome: $("#s-nome", el).value.trim(), descricao: $("#s-desc", el).value.trim(),
          valorInicial: parseFloat($("#s-valor", el).value), duracao: parseInt($("#s-dur", el).value, 10),
          adicionais: ad, ativo: $("#s-ativo", el).checked,
        }));
        if (r === FALHA) return;
        fechar(); toast("Serviço salvo.", "sucesso"); render();
      });
    },
  });
}

/* ---------------- Combos ---------------- */
async function listaCombos() {
  const combos = await api.listarCombos();
  $("#conteudo").innerHTML = combos.length ? combos.map((c) => `
    <article class="card-p ${vigente(c) ? "" : "inativo"}">
      <div class="flex-entre"><h3>⭐ ${esc(c.nome)}</h3>${statusVig(c)}</div>
      <p class="texto-p mb-0">${c.servicos.map((id) => esc(servicos.find((s) => s.id === id)?.nome || "?")).join(" + ")}</p>
      <div><s class="texto-suave">${moeda(c.preco.de)}</s> <strong class="texto-ouro" style="font-size:1.2rem">${moeda(c.preco.por)}</strong>
        <span class="texto-p texto-suave">${c.tipo === "percentual" ? `(${c.valor}% off)` : "(preço fixo)"} + adicionais</span></div>
      <small class="texto-suave">${validade(c)}</small>
      <div class="rodape-card">
        <button class="icone-btn" data-excluir="${c.id}" aria-label="Excluir">${icone.lixo}</button>
        <button class="btn btn-contorno btn-p" data-editar="${c.id}">${icone.editar} Editar</button>
      </div>
    </article>`).join("") : `<div class="vazio">Nenhum combo. Crie um para atrair as clientes!</div>`;
  $$("[data-editar]").forEach((b) => b.onclick = () => formCombo(combos.find((c) => c.id === Number(b.dataset.editar))));
  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir este combo?", { botao: "Excluir", perigo: true }))) return;
    await api.excluirCombo(Number(b.dataset.excluir)); render();
  });
}

function formCombo(c = null) {
  abrirModal({
    titulo: c ? "Editar combo" : "Novo combo",
    html: `
      <div class="campo"><label for="c-nome">Nome do combo</label><input class="input" id="c-nome" value="${esc(c?.nome)}" placeholder="Ex.: Combo Rainha"></div>
      <div class="campo"><label for="c-desc">Descrição</label><input class="input" id="c-desc" value="${esc(c?.descricao)}"></div>
      <div class="rotulo mb-1">Serviços do combo</div>
      <div class="lista-checks mb-2">${servicos.filter((s) => s.ativo).map((s) => `<label class="check-linha"><input type="checkbox" value="${s.id}" ${c?.servicos.includes(s.id) ? "checked" : ""}> ${esc(s.nome)} <span class="texto-suave texto-p">(${moeda(s.valorInicial)})</span></label>`).join("")}</div>
      <div class="info-box" id="c-soma"></div>
      <div class="linha-campos">
        <div class="campo"><label for="c-tipo">Tipo de desconto</label><select class="select" id="c-tipo">
          <option value="fixo" ${c?.tipo === "fixo" ? "selected" : ""}>Preço fixo (R$)</option>
          <option value="percentual" ${c?.tipo === "percentual" ? "selected" : ""}>Percentual (%)</option></select></div>
        <div class="campo"><label for="c-valor">Valor</label><input class="input" type="number" min="0" step="0.01" id="c-valor" value="${c?.valor ?? ""}"></div>
      </div>
      <div class="linha-campos">
        <div class="campo"><label for="c-ini">Válido de</label><input class="input" type="date" id="c-ini" value="${c?.inicio || hojeISO()}"></div>
        <div class="campo"><label for="c-fim">Até (opcional)</label><input class="input" type="date" id="c-fim" value="${c?.fim || ""}"></div>
      </div>
      <label class="switch"><input type="checkbox" id="c-ativo" ${c?.ativo !== false ? "checked" : ""}><span class="trilho"></span>Ativo</label>
      <p class="texto-p texto-suave mt-1">Os adicionais de cada serviço (tamanho, volume, tipo) continuam valendo no combo.</p>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Salvar combo</button></div>`,
    aoAbrir: (el, fechar) => {
      const marcados = () => $$(".lista-checks input:checked", el).map((i) => Number(i.value));
      const atualizarSoma = () => {
        const soma = marcados().reduce((t, id) => t + (servicos.find((s) => s.id === id)?.valorInicial || 0), 0);
        const v = parseFloat($("#c-valor", el).value) || 0;
        const por = $("#c-tipo", el).value === "fixo" ? v : soma * (1 - v / 100);
        $("#c-soma", el).innerHTML = `Separados: <strong>${moeda(soma)}</strong> · No combo: <strong>${moeda(por)}</strong>${soma && v ? ` · economia de ${moeda(soma - por)}` : ""}`;
      };
      el.addEventListener("input", atualizarSoma); el.addEventListener("change", atualizarSoma); atualizarSoma();
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => api.salvarCombo({
          ...(c ? { id: c.id } : {}),
          nome: $("#c-nome", el).value.trim(), descricao: $("#c-desc", el).value.trim(), servicos: marcados(),
          tipo: $("#c-tipo", el).value, valor: parseFloat($("#c-valor", el).value),
          inicio: $("#c-ini", el).value, fim: $("#c-fim", el).value, ativo: $("#c-ativo", el).checked,
        }));
        if (r === FALHA) return;
        fechar(); toast("Combo salvo.", "sucesso"); render();
      });
    },
  });
}

/* ---------------- Promoções ---------------- */
async function listaPromocoes() {
  const promos = await api.listarPromocoes();
  $("#conteudo").innerHTML = promos.length ? promos.map((p) => {
    const s = servicos.find((x) => x.id === p.servicoId);
    return `<article class="card-p ${vigente(p) ? "" : "inativo"}">
      <div class="flex-entre"><h3>${esc(s?.nome || "?")} <span class="badge badge-ouro">-${p.percentual}%</span></h3>${statusVig(p)}</div>
      <div>${moeda(s?.valorInicial)} → <strong class="texto-ouro">${moeda((s?.valorInicial || 0) * (1 - p.percentual / 100))}</strong> <span class="texto-p texto-suave">+ adicionais</span></div>
      <small class="texto-suave">${validade(p)}${p.vagas ? ` · vagas: ${p.usadas}/${p.vagas} usadas` : " · vagas ilimitadas"}</small>
      <div class="rodape-card">
        <button class="icone-btn" data-excluir="${p.id}" aria-label="Excluir">${icone.lixo}</button>
        <button class="btn btn-contorno btn-p" data-editar="${p.id}">${icone.editar} Editar</button>
      </div>
    </article>`;
  }).join("") : `<div class="vazio">Nenhuma promoção cadastrada.</div>`;
  $$("[data-editar]").forEach((b) => b.onclick = () => formPromocao(promos.find((p) => p.id === Number(b.dataset.editar))));
  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir esta promoção?", { botao: "Excluir", perigo: true }))) return;
    await api.excluirPromocao(Number(b.dataset.excluir)); render();
  });
}

function formPromocao(p = null) {
  abrirModal({
    titulo: p ? "Editar promoção" : "Nova promoção",
    html: `
      <div class="campo"><label for="p-serv">Serviço</label><select class="select" id="p-serv">
        ${servicos.filter((s) => s.ativo).map((s) => `<option value="${s.id}" ${p?.servicoId === s.id ? "selected" : ""}>${esc(s.nome)} (${moeda(s.valorInicial)})</option>`).join("")}</select></div>
      <div class="linha-campos">
        <div class="campo"><label for="p-pct">Desconto (%)</label><input class="input" type="number" min="1" max="99" id="p-pct" value="${p?.percentual ?? 10}"></div>
        <div class="campo"><label for="p-vagas">Limite de vagas</label><input class="input" type="number" min="0" id="p-vagas" value="${p?.vagas ?? ""}" placeholder="Sem limite"></div>
      </div>
      <div class="linha-campos">
        <div class="campo"><label for="p-ini">De</label><input class="input" type="date" id="p-ini" value="${p?.inicio || hojeISO()}"></div>
        <div class="campo"><label for="p-fim">Até</label><input class="input" type="date" id="p-fim" value="${p?.fim || ""}"></div>
      </div>
      <label class="switch"><input type="checkbox" id="p-ativo" ${p?.ativo !== false ? "checked" : ""}><span class="trilho"></span>Ativa</label>
      <p class="texto-p texto-suave mt-1">O desconto vale sobre o valor inicial. O desconto de aniversário pode se somar a ele.</p>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Salvar promoção</button></div>`,
    aoAbrir: (el, fechar) => {
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const r = await comCarregando(e.currentTarget, () => api.salvarPromocao({
          ...(p ? { id: p.id } : {}),
          servicoId: Number($("#p-serv", el).value), percentual: parseFloat($("#p-pct", el).value),
          vagas: parseInt($("#p-vagas", el).value, 10) || null,
          inicio: $("#p-ini", el).value, fim: $("#p-fim", el).value, ativo: $("#p-ativo", el).checked,
        }));
        if (r === FALHA) return;
        fechar(); toast("Promoção salva.", "sucesso"); render();
      });
    },
  });
}

render();
