/* =====================================================================
   FICHA DA CLIENTE — tudo sobre uma cliente num lugar só
   Dados, características do cabelo, foto, observações, números
   e o HISTÓRICO completo (o que foi feito, quando, quanto, como o
   cabelo estava naquele dia).
   ===================================================================== */

import { montarPainel, atualizarContador } from "../layout-painel.js";
import { obterFichaCliente, gerarSenhaTemporaria, obterAgendamento } from "../api.js";
import { abrirFormCliente } from "../painel-form-cliente.js";
import { abrirNovoAgendamento, abrirDetalhes } from "../painel-agendamentos.js";
import { $, $$, esc, moeda, icone, telefone, iniciais, urlImagem, linkWhatsApp, statusBadge, abrirModal, confirmar } from "../ui.js";
import { dataBR, idade, diasParaAniversario, dataExtenso } from "../datas.js";
import { ROTULOS } from "../regras.js";

await montarPainel("clientes");
const id = Number(new URLSearchParams(location.search).get("id"));

async function render() {
  let f;
  try { f = await obterFichaCliente(id); }
  catch { $("#pagina").innerHTML = `<div class="vazio">Cliente não encontrada. <a href="clientes.html">Voltar</a></div>`; return; }
  const { cliente: c, estatisticas: e, historico, outros } = f;
  const car = c.caracteristicas;
  const dn = diasParaAniversario(c.nascimento);
  const resumoCaract = (x) => x ? `${ROTULOS.tamanho[x.tamanho]} · ${ROTULOS.volume[x.volume]} · ${ROTULOS.tipo[x.tipo]}${x.quimica?.tem ? ` · química: ${esc(x.quimica.qual)}` : ""}` : "";

  $("#pagina").innerHTML = `
    <a href="clientes.html" class="btn btn-texto btn-p" style="padding-left:0">${icone.voltar} Clientes</a>
    <div class="bloco">
      <div class="ficha-topo">
        <span class="avatar grande">${c.foto ? `<img src="${urlImagem(c.foto)}" alt="">` : iniciais(c.nome)}</span>
        <div style="flex:1;min-width:200px">
          <h1>${esc(c.nome)}</h1>
          <div class="texto-suave">${telefone(c.whatsapp)} · ${idade(c.nascimento)} anos · aniversário ${dataBR(c.nascimento).slice(0, 5)}
            ${dn <= 7 ? `<span class="tag-niver">🎉 ${dn === 0 ? "hoje!" : `em ${dn} dia(s)`}</span>` : ""}</div>
          <div class="texto-p texto-suave">Cliente desde ${dataBR(c.criadoEm)}</div>
        </div>
        <div class="flex flex-wrap">
          <a class="btn btn-whatsapp btn-p" href="${linkWhatsApp(c.whatsapp)}" target="_blank" rel="noopener">${icone.whatsapp} WhatsApp</a>
          <button class="btn btn-preto btn-p" id="agendar">${icone.mais} Agendar</button>
          <button class="btn btn-contorno btn-p" id="editar">${icone.editar} Editar ficha</button>
        </div>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><small>Atendimentos</small><strong>${e.atendimentos}</strong></div>
      <div class="stat destaque"><small>Total gasto</small><strong>${moeda(e.totalGasto)}</strong></div>
      <div class="stat"><small>Ticket médio</small><strong>${moeda(e.atendimentos ? e.totalGasto / e.atendimentos : 0)}</strong></div>
      <div class="stat"><small>Última visita</small><strong style="font-size:1.2rem">${e.ultimaVisita ? dataBR(e.ultimaVisita) : "—"}</strong></div>
    </div>

    <div class="layout-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Histórico de atendimentos</h2></div>
        ${historico.length ? historico.map((a) => `
          <div class="historico-item">
            <div class="cab"><span>${dataBR(a.data)} · ${esc(a.itens.map((i) => i.nome).join(" + "))}</span><span>${moeda(a.valorFinal)}</span></div>
            <small>${esc(a.formaPagamento || "")}${a.caracteristicasNoDia ? ` · cabelo: ${resumoCaract(a.caracteristicasNoDia)}` : ""}</small>
            ${a.observacao ? `<div class="texto-p">📝 ${esc(a.observacao)}</div>` : ""}
          </div>`).join("") : `<p class="texto-suave">Ainda sem atendimentos concluídos.</p>`}
        ${outros.length ? `<h3 style="font-size:1rem;margin-top:1rem">Agendamentos e solicitações</h3>
          ${outros.map((a) => `<div class="flex-entre" style="padding:.45rem 0;border-bottom:1px solid var(--cinza-1)">
            <span>${dataBR(a.data)} ${a.inicio} · ${esc(a.itens.map((i) => i.nome).join(" + "))}</span>
            <span class="flex">${statusBadge(a.status)}${["solicitado", "confirmado"].includes(a.status) ? `<button class="icone-btn" data-ag="${a.id}" aria-label="Abrir">${icone.seta}</button>` : ""}</span>
          </div>`).join("")}` : ""}
      </section>

      <div style="display:grid;gap:1.25rem">
        <section class="bloco">
          <div class="bloco-titulo"><h2>Cabelo</h2></div>
          <div class="caracts">
            <div class="caract"><small>Tamanho</small>${ROTULOS.tamanho[car.tamanho]}</div>
            <div class="caract"><small>Volume</small>${ROTULOS.volume[car.volume]}</div>
            <div class="caract"><small>Tipo</small>${ROTULOS.tipo[car.tipo]}</div>
            <div class="caract"><small>Química</small>${car.quimica.tem ? esc(car.quimica.qual) : "Não"}</div>
          </div>
          ${c.foto ? `<img class="foto-cliente mt-2" src="${urlImagem(c.foto)}" alt="Foto do cabelo">` : `<p class="texto-suave texto-p mt-2 mb-0">Sem foto do cabelo.</p>`}
        </section>
        <section class="bloco">
          <div class="bloco-titulo"><h2>Observações</h2></div>
          <p class="mb-0">${c.observacoes ? esc(c.observacoes) : `<span class="texto-suave">Nenhuma observação.</span>`}</p>
        </section>
        ${e.proximo ? `<section class="bloco"><div class="bloco-titulo"><h2>Próximo horário</h2></div>
          <p class="mb-0"><strong>${dataExtenso(e.proximo.data)} às ${e.proximo.inicio}</strong><br>${esc(e.proximo.itens.map((i) => i.nome).join(" + "))} ${statusBadge(e.proximo.status)}</p></section>` : ""}
        <section class="bloco">
          <div class="bloco-titulo"><h2>Acesso ao site</h2></div>
          <p class="texto-p texto-suave">Se ela esqueceu a senha, gere uma temporária e envie pelo WhatsApp.</p>
          <button class="btn btn-contorno btn-p" id="senha">Gerar senha temporária</button>
        </section>
      </div>
    </div>`;

  $("#editar").onclick = () => abrirFormCliente(c, { aoSalvar: render });
  $("#agendar").onclick = () => abrirNovoAgendamento({ clienteId: c.id, aoMudar: render });
  $$("[data-ag]").forEach((b) => b.addEventListener("click", async () => abrirDetalhes(await obterAgendamento(Number(b.dataset.ag)), { aoMudar: () => { render(); atualizarContador(); } })));
  $("#senha").onclick = async () => {
    if (!(await confirmar(`Gerar uma nova senha para ${c.nome}? A senha antiga deixa de funcionar.`, { botao: "Gerar senha" }))) return;
    const s = await gerarSenhaTemporaria(c.id);
    const texto = `Olá, ${c.nome.split(" ")[0]}! Sua nova senha do site do Salão das Estrelas é: ${s}\nEntre com seu WhatsApp e essa senha.`;
    abrirModal({
      titulo: "Nova senha",
      html: `<p style="font-size:1.6rem;font-weight:700;letter-spacing:.15em;text-align:center">${esc(s)}</p>
        <a class="btn btn-whatsapp btn-bloco" target="_blank" rel="noopener" href="${linkWhatsApp(c.whatsapp, texto)}">${icone.whatsapp} Enviar para ela</a>`,
    });
  };
}
render();
