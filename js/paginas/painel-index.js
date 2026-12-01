/* =====================================================================
   RESUMO DA SEMANA — primeira tela do painel ("bom dia" da dona)
   Números da semana, agenda de hoje, visão da semana por dia,
   lembretes de amanhã e aniversariantes.
   ===================================================================== */

import { montarPainel, aoAtualizar, atualizarContador } from "../layout-painel.js";
import { resumoSemana, obterConfig, obterSalao } from "../api.js";
import { abrirDetalhes, abrirNovoAgendamento, htmlItemAgendamento, ligarItensAgendamento, linkMensagem } from "../painel-agendamentos.js";
import { $, $$, esc, moeda, icone, linkWhatsApp, preencherMensagem } from "../ui.js";
import { hojeISO, somarDiasISO, dataCurta, lerData, DIAS_SEMANA, dataBR } from "../datas.js";

await montarPainel("resumo");
const [config, salao] = await Promise.all([obterConfig(), obterSalao()]);
let ref = hojeISO();

async function render() {
  const r = await resumoSemana(ref);
  const hoje = hojeISO();
  const deHoje = r.agendamentos.filter((a) => a.data === hoje);
  const dias = Array.from({ length: 7 }, (_, i) => somarDiasISO(r.inicio, i));
  const h = new Date().getHours();

  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho">
      <div>
        <h1>${h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, ${esc(salao.profissional.split(" ")[0])}! ✨</h1>
        <p>${DIAS_SEMANA[lerData(hoje).getDay()]}, ${dataBR(hoje)}</p>
      </div>
      <button class="btn btn-preto" id="novo">${icone.mais} Novo agendamento</button>
    </div>

    <div class="stats">
      <a class="stat ${r.pendentes ? "alerta" : ""}" href="solicitacoes.html"><small>Pendentes</small><strong>${r.pendentes}</strong><span>${r.pendentes ? "Toque para responder" : "Tudo respondido"}</span></a>
      <div class="stat"><small>Confirmados</small><strong>${r.confirmados}</strong><span>nesta semana</span></div>
      <div class="stat"><small>Concluídos</small><strong>${r.concluidos}</strong><span>nesta semana</span></div>
      <a class="stat destaque" href="financeiro.html"><small>Faturamento previsto</small><strong>${moeda(r.previsto)}</strong><span>semana (realizado + agendado)</span></a>
    </div>

    <div class="layout-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Hoje</h2><a href="agenda.html">Ver agenda</a></div>
        <div id="hoje">${deHoje.length ? deHoje.map((a) => htmlItemAgendamento(a)).join("") : `<div class="vazio"><div class="icone">☕</div>Nenhum atendimento hoje.</div>`}</div>
      </section>

      <div style="display:grid;gap:1.25rem">
        <section class="bloco">
          <div class="bloco-titulo"><h2>Lembretes de amanhã</h2></div>
          ${r.lembretesAmanha.length ? r.lembretesAmanha.map((a) => `
            <div class="flex-entre" style="padding:.5rem 0;border-bottom:1px solid var(--cinza-1)">
              <div><strong>${a.inicio}</strong> ${esc(a.cliente?.nome)}<div class="texto-p texto-suave">${esc(a.itens.map((i) => i.nome).join(" + "))}</div></div>
              <a class="icone-btn zap" data-lembrete="${a.id}" target="_blank" rel="noopener" href="#" aria-label="Enviar lembrete">${icone.whatsapp}</a>
            </div>`).join("") : `<p class="texto-suave mb-0">Nenhum atendimento amanhã.</p>`}
        </section>
        <section class="bloco">
          <div class="bloco-titulo"><h2>🎉 Aniversariantes</h2></div>
          ${r.aniversariantes.length ? r.aniversariantes.map((c) => `
            <div class="flex-entre" style="padding:.5rem 0;border-bottom:1px solid var(--cinza-1)">
              <div><a href="cliente.html?id=${c.id}" style="color:inherit;font-weight:700">${esc(c.nome)}</a>
                <div class="texto-p texto-suave">${c.dias === 0 ? "Hoje!" : c.dias === 1 ? "Amanhã" : `em ${c.dias} dias`} · ${dataBR(c.nascimento).slice(0, 5)}</div></div>
              <a class="icone-btn zap" target="_blank" rel="noopener" aria-label="Enviar parabéns"
                href="${linkWhatsApp(c.whatsapp, preencherMensagem(config.mensagens.aniversario, { nome: c.nome.split(" ")[0], desconto: config.descontoAniversario }))}">${icone.whatsapp}</a>
            </div>`).join("") : `<p class="texto-suave mb-0">Ninguém faz aniversário nos próximos 7 dias.</p>`}
        </section>
      </div>
    </div>

    <section class="bloco mt-3">
      <div class="bloco-titulo">
        <h2>Semana</h2>
        <div class="flex">
          <button class="icone-btn" id="ant" aria-label="Semana anterior">${icone.voltar}</button>
          <span class="texto-p negrito">${dataBR(r.inicio).slice(0, 5)} – ${dataBR(r.fim).slice(0, 5)}</span>
          <button class="icone-btn" id="prox" aria-label="Próxima semana">${icone.seta}</button>
        </div>
      </div>
      <div class="semana">
        ${dias.map((d) => {
          const lista = r.agendamentos.filter((a) => a.data === d);
          const aberto = r.expedientes[d];
          return `<div class="dia-col ${d === hoje ? "hoje" : ""} ${aberto ? "" : "fechado"}">
            <h3><span>${dataCurta(d)}</span><span>${lista.length || ""}</span></h3>
            ${lista.map((a) => `<button class="mini-ag ${a.status}" data-mini="${a.id}"><strong>${a.inicio} ${esc(a.cliente?.nome.split(" ")[0])}</strong>${esc(a.itens.map((i) => i.nome).join(" + "))}${a.encaixe ? " · encaixe" : ""}</button>`).join("")}
            ${!lista.length ? `<span class="livre">${aberto ? "Livre" : "Fechado"}</span>` : ""}
          </div>`;
        }).join("")}
      </div>
    </section>`;

  ligarItensAgendamento($("#hoje"), deHoje, atualizar);
  $$("[data-mini]").forEach((b) => b.addEventListener("click", () => abrirDetalhes(r.agendamentos.find((a) => a.id === Number(b.dataset.mini)), { aoMudar: atualizar })));
  $$("[data-lembrete]").forEach(async (a) => { a.href = await linkMensagem("lembrete", r.lembretesAmanha.find((x) => x.id === Number(a.dataset.lembrete))); });
  $("#novo").onclick = () => abrirNovoAgendamento({ aoMudar: atualizar });
  $("#ant").onclick = () => { ref = somarDiasISO(ref, -7); render(); };
  $("#prox").onclick = () => { ref = somarDiasISO(ref, 7); render(); };
}

async function atualizar() { await render(); atualizarContador(); }
aoAtualizar(render);
render();
