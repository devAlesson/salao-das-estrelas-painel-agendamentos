/* =====================================================================
   MEUS HORÁRIOS (cliente)
   Cancelar/remarcar: a cliente NÃO altera nada sozinha. Os botões
   abrem o WhatsApp DA DONA com a mensagem pronta, como combinado.
   ===================================================================== */

import { montarLayout, exigirLogin } from "../layout-cliente.js";
import { meusAgendamentos, sairCliente } from "../api.js";
import { $, $$, esc, moeda, statusBadge, linkWhatsApp, icone, urlImagem, telefone } from "../ui.js";
import { dataExtenso, dataBR, hojeISO } from "../datas.js";
import { ROTULOS, STATUS } from "../regras.js";

const { cliente, salao } = await montarLayout("meus");
if (exigirLogin(cliente, "meus-agendamentos.html")) iniciar();

async function iniciar() {
  const lista = await meusAgendamentos();
  const hoje = hojeISO();
  const proximos = lista.filter((a) => ["solicitado", "confirmado"].includes(a.status) && a.data >= hoje).reverse();
  const historico = lista.filter((a) => !proximos.includes(a));
  let aba = location.hash === "#dados" ? "dados" : "proximos";

  const nomesServicos = (a) => a.itens.map((i) => i.nome).join(" + ");
  const msg = (tipo, a) => `Olá, ${salao.profissional.split(" ")[0]}! Aqui é ${cliente.nome.split(" ")[0]}. Gostaria de ${tipo} meu horário de ${dataBR(a.data)} às ${a.inicio} (${nomesServicos(a)}).`;

  const card = (a, acoes) => `
    <article class="card-ag">
      <div class="flex-entre"><span class="quando">${dataExtenso(a.data)} · ${a.inicio}</span>${statusBadge(a.status)}</div>
      <div class="servicos">${esc(nomesServicos(a))}</div>
      <div class="flex-entre texto-p" style="color:#9d947f">
        <span>${a.status === "concluido" ? "Valor pago" : "Valor estimado"}</span>
        <strong style="color:var(--ouro)">${moeda(a.valorFinal ?? a.valorEstimado)}</strong>
      </div>
      ${a.status === "solicitado" ? `<p class="texto-p mb-0" style="color:#c9bfa8">⏳ ${STATUS.solicitado}. Você receberá a confirmação pelo WhatsApp.</p>` : ""}
      ${acoes ? `<div class="flex flex-wrap">
        <a class="btn btn-contorno btn-p" style="color:#d8cfba" target="_blank" rel="noopener" href="${linkWhatsApp(salao.whatsapp, msg("remarcar", a))}">Pedir remarcação</a>
        <a class="btn btn-contorno btn-p" style="color:#e79a8f" target="_blank" rel="noopener" href="${linkWhatsApp(salao.whatsapp, msg("cancelar", a))}">Pedir cancelamento</a>
      </div>` : ""}
    </article>`;

  function render() {
    const c = cliente.caracteristicas;
    $("#pagina").innerHTML = `
      <h1 style="color:var(--ouro);font-size:1.6rem;margin-top:1.25rem">Meus horários</h1>
      <div class="abas" role="tablist">
        <button class="chip ${aba === "proximos" ? "ativo" : ""}" data-aba="proximos" role="tab">Próximos (${proximos.length})</button>
        <button class="chip ${aba === "historico" ? "ativo" : ""}" data-aba="historico" role="tab">Histórico</button>
        <button class="chip ${aba === "dados" ? "ativo" : ""}" data-aba="dados" role="tab">Meus dados</button>
      </div>
      ${aba === "proximos" ? (proximos.length
        ? `<div class="lista-ag">${proximos.map((a) => card(a, true)).join("")}</div>
           <p class="texto-p mt-2" style="color:#9d947f">Para cancelar ou remarcar, toque no botão: a mensagem vai pronta para o WhatsApp da ${esc(salao.profissional.split(" ")[0])}.</p>`
        : `<div class="estado-vazio"><h3>Nenhum horário marcado</h3><p>Que tal se cuidar esta semana?</p><a class="btn btn-ouro" href="agendar.html">Agendar agora</a></div>`) : ""}
      ${aba === "historico" ? (historico.length
        ? `<div class="lista-ag">${historico.map((a) => card(a, false)).join("")}</div>`
        : `<div class="estado-vazio">Seu histórico aparece aqui depois do primeiro atendimento.</div>`) : ""}
      ${aba === "dados" ? `
        <div class="card-ag">
          <div class="quando">${esc(cliente.nome)}</div>
          <div class="servicos">${telefone(cliente.whatsapp)} · aniversário ${dataBR(cliente.nascimento).slice(0, 5)}</div>
          ${cliente.foto ? `<img class="foto-preview" src="${urlImagem(cliente.foto)}" alt="Foto do cabelo">` : ""}
          <div class="ficha-mini">
            <div><small>Tamanho</small>${ROTULOS.tamanho[c.tamanho]}</div>
            <div><small>Volume</small>${ROTULOS.volume[c.volume]}</div>
            <div><small>Tipo</small>${ROTULOS.tipo[c.tipo]}</div>
            <div><small>Química</small>${c.quimica.tem ? esc(c.quimica.qual) : "Não"}</div>
          </div>
          <p class="texto-p mb-0" style="color:#9d947f">Seu cabelo mudou? A ${esc(salao.profissional.split(" ")[0])} atualiza sua ficha no próximo atendimento.</p>
        </div>
        <button class="btn btn-contorno btn-bloco mt-2" style="color:#d8cfba" id="sair">${icone.sair} Sair da conta</button>` : ""}`;

    $$("[data-aba]").forEach((b) => b.addEventListener("click", () => { aba = b.dataset.aba; history.replaceState(null, "", aba === "dados" ? "#dados" : location.pathname); render(); }));
    $("#sair")?.addEventListener("click", async () => { await sairCliente(); location.href = "index.html"; });
  }
  render();
}
