/* =====================================================================
   RESUMO DA SEMANA — o "bom dia" do painel
   Números da semana, agenda de hoje, lembretes de amanhã,
   aniversariantes e a semana inteira dia a dia.
   ===================================================================== */
import { montarPainel, aoAtualizar, atualizarContador } from "../../componentes/painel/layout.js";
import { resumoSemana, obterConfig, obterSalao } from "../../servicos/api.js";
import { abrirDetalhes, abrirNovoAgendamento, htmlItemAgendamento, ligarItensAgendamento, linkMensagem } from "../../componentes/painel/modais-agendamento.js";
import { $, $$, contarAte } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { linkWhatsApp } from "../../componentes/comum/midia.js";
import { preencherMensagem } from "../../regras/mensagens.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, primeiroNome } from "../../utils/formatacao.js";
import { hojeISO, somarDiasISO, dataCurta, lerData, DIAS_SEMANA, MESES, dataBR } from "../../utils/datas.js";

await montarPainel("resumo");
const [config, salao] = await Promise.all([obterConfig(), obterSalao()]);
let ref = hojeISO();
let primeiraVez = true;

async function render() {
  const r = await resumoSemana(ref);
  const hoje = hojeISO();
  const deHoje = r.agendamentos.filter((a) => a.data === hoje);
  const dias = Array.from({ length: 7 }, (_, i) => somarDiasISO(r.inicio, i));
  const h = new Date().getHours();
  const dh = lerData(hoje);

  $("#pagina").innerHTML = `
    <div class="cabecalho">
      <div>
        <p class="sobretitulo">${DIAS_SEMANA[dh.getDay()]}, ${dh.getDate()} de ${MESES[dh.getMonth()]}</p>
        <h1>${h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, <em class="ouro-esc">${esc(primeiroNome(salao.profissional))}</em></h1>
      </div>
      <div class="acoes"><button class="btn btn-escuro" id="novo">${icone.mais} Novo agendamento</button></div>
    </div>

    <div class="grade g4">
      <a class="kpi ${r.pendentes ? "alerta" : ""}" href="solicitacoes.html"><small>Pendentes</small><strong>${r.pendentes}</strong><span class="obs">${r.pendentes ? "Toque para responder →" : "Tudo respondido ✓"}</span></a>
      <div class="kpi"><small>Confirmados</small><strong>${r.confirmados}</strong><span class="obs">nesta semana</span></div>
      <div class="kpi"><small>Concluídos</small><strong>${r.concluidos}</strong><span class="obs">nesta semana</span></div>
      <a class="kpi escuro" href="financeiro.html"><small>Previsto na semana</small><strong class="ouro" id="previsto">${moeda(r.previsto)}</strong><span class="obs">realizado + agendado</span></a>
    </div>

    <div class="grade g3-1 mt-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Hoje</h2><a href="agenda.html">Ver agenda →</a></div>
        <div id="hoje">${deHoje.length ? deHoje.map((a) => htmlItemAgendamento(a)).join("") : `<div class="vazio"><div class="vazio-icone">${icone.relogio}</div>Nenhum atendimento hoje.</div>`}</div>
      </section>
      <div class="pilha">
        <section class="bloco">
          <div class="bloco-titulo"><h2>Lembretes de amanhã</h2></div>
          ${r.lembretesAmanha.length ? r.lembretesAmanha.map((a) => `
            <div class="flex-entre" style="padding:10px 0;border-bottom:1px solid var(--borda)">
              <div><strong>${a.inicio}</strong> ${esc(a.cliente?.nome)}<div class="texto-p suave">${esc(a.itens.map((i) => i.nome).join(" + "))}</div></div>
              <a class="btn btn-icone verde" data-lembrete="${a.id}" target="_blank" rel="noopener" href="#" aria-label="Enviar lembrete para ${esc(a.cliente?.nome)}">${icone.whatsapp}</a>
            </div>`).join("") : `<p class="suave">Nenhum atendimento amanhã.</p>`}
        </section>
        <section class="bloco">
          <div class="bloco-titulo"><h2>Aniversariantes</h2>${icone.presente}</div>
          ${r.aniversariantes.length ? r.aniversariantes.map((c) => `
            <div class="flex-entre" style="padding:10px 0;border-bottom:1px solid var(--borda)">
              <div><a href="cliente.html?id=${c.id}" style="font-weight:700;text-decoration:none">${esc(c.nome)}</a>
                <div class="texto-p suave">${c.dias === 0 ? "Hoje! 🎉" : c.dias === 1 ? "Amanhã" : `em ${c.dias} dias`} · ${dataBR(c.nascimento).slice(0, 5)}</div></div>
              <a class="btn btn-icone verde" target="_blank" rel="noopener" aria-label="Enviar parabéns para ${esc(c.nome)}"
                href="${linkWhatsApp(c.whatsapp, preencherMensagem(config.mensagens.aniversario, { nome: primeiroNome(c.nome), desconto: config.descontoAniversario }))}">${icone.whatsapp}</a>
            </div>`).join("") : `<p class="suave">Ninguém faz aniversário nos próximos 7 dias.</p>`}
        </section>
      </div>
    </div>

    <section class="bloco mt-2">
      <div class="bloco-titulo">
        <h2>Semana</h2>
        <div class="flex">
          <button class="btn btn-icone" id="ant" aria-label="Semana anterior">${icone.voltar}</button>
          <span class="texto-p negrito">${dataBR(r.inicio).slice(0, 5)} – ${dataBR(r.fim).slice(0, 5)}</span>
          <button class="btn btn-icone" id="prox" aria-label="Próxima semana">${icone.seta}</button>
        </div>
      </div>
      <div class="semana">
        ${dias.map((d) => {
          const lista = r.agendamentos.filter((a) => a.data === d);
          const aberto = r.expedientes[d];
          return `<div class="dia-col ${d === hoje ? "hoje" : ""} ${aberto ? "" : "fechado"}">
            <h3><span>${dataCurta(d)}</span><span>${lista.length || ""}</span></h3>
            ${lista.map((a) => `<button class="mini-ag ${a.status}" data-mini="${a.id}"><strong>${a.inicio} · ${esc(primeiroNome(a.cliente?.nome))}</strong>${esc(a.itens.map((i) => i.nome).join(" + "))}${a.encaixe ? " · encaixe" : ""}</button>`).join("")}
            ${!lista.length ? `<span class="livre">${aberto ? "Livre" : "Fechado"}</span>` : ""}
          </div>`;
        }).join("")}
      </div>
    </section>`;

  if (primeiraVez) { contarAte($("#previsto"), r.previsto, moeda); primeiraVez = false; }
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
