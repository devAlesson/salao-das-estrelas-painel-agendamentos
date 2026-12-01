/* =====================================================================
   FICHA DA CLIENTE — tudo sobre uma cliente num lugar só
   Dados, perfil capilar, foto do cabelo (pequena, amplia ao tocar),
   observações, números e o HISTÓRICO completo.
   ===================================================================== */
import { montarPainel, atualizarContador } from "../../componentes/painel/layout.js";
import { obterFichaCliente, obterAgendamento } from "../../servicos/api.js";
import { abrirFormCliente, enviarLinkSenha } from "../../componentes/painel/form-cliente.js";
import { abrirNovoAgendamento, abrirDetalhes } from "../../componentes/painel/modais-agendamento.js";
import { $, $$, abrirModal, confirmar } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { selo } from "../../componentes/comum/selos.js";
import { linkWhatsApp } from "../../componentes/comum/midia.js";
import { ROTULOS } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, telefone, iniciais, primeiroNome } from "../../utils/formatacao.js";
import { dataBR, idade, diasParaAniversario, dataExtenso } from "../../utils/datas.js";
import { urlImagem } from "../../utils/caminhos.js";

await montarPainel("clientes");
const id = Number(new URLSearchParams(location.search).get("id"));

async function render() {
  let f;
  try { f = await obterFichaCliente(id); }
  catch { $("#pagina").innerHTML = `<div class="vazio">Cliente não encontrada. <a href="clientes.html">Voltar</a></div>`; return; }
  const { cliente: c, estatisticas: e, historico, outros } = f;
  const car = c.caracteristicas;
  const dn = diasParaAniversario(c.nascimento);
  const resumoCaract = (x) => x ? `${ROTULOS.tamanho[x.tamanho]} · ${ROTULOS.volumeCurto[x.volume]} vol. · ${ROTULOS.tipo[x.tipo]}${x.quimica?.tem ? ` · ${esc(x.quimica.qual)}` : ""}` : "";

  $("#pagina").innerHTML = `
    <a href="clientes.html" class="btn btn-texto btn-p" style="padding-left:0;margin-bottom:8px">${icone.voltar} Clientes</a>
    <section class="bloco">
      <div class="flex flex-wrap" style="gap:18px;align-items:center">
        <span class="avatar grande">${esc(iniciais(c.nome))}</span>
        <div style="flex:1;min-width:220px">
          <h1 style="font-size:clamp(26px,5vw,36px)">${esc(c.nome)}</h1>
          <p class="suave mt-1">${telefone(c.whatsapp)} · ${idade(c.nascimento)} anos · aniversário ${dataBR(c.nascimento).slice(0, 5)}
            ${dn <= 7 ? `<span class="selo selo-ouro">${dn === 0 ? "hoje! 🎉" : `em ${dn} dia${dn > 1 ? "s" : ""}`}</span>` : ""}</p>
          <p class="texto-p suave">Cliente desde ${dataBR(c.criadoEm)}${c.temSenha ? "" : " · ainda sem senha no site"}</p>
        </div>
        <div class="flex flex-wrap">
          <a class="btn btn-whatsapp btn-p" href="${linkWhatsApp(c.whatsapp)}" target="_blank" rel="noopener">${icone.whatsapp} WhatsApp</a>
          <button class="btn btn-escuro btn-p" id="agendar">${icone.mais} Agendar</button>
          <button class="btn btn-contorno btn-p" id="editar">${icone.editar} Editar</button>
        </div>
      </div>
    </section>

    <div class="grade g4 mt-2">
      <div class="kpi"><small>Atendimentos</small><strong>${e.atendimentos}</strong></div>
      <div class="kpi escuro"><small>Total gasto</small><strong class="ouro">${moeda(e.totalGasto)}</strong></div>
      <div class="kpi"><small>Ticket médio</small><strong>${moeda(e.atendimentos ? e.totalGasto / e.atendimentos : 0)}</strong></div>
      <div class="kpi"><small>Última visita</small><strong style="font-size:24px">${e.ultimaVisita ? dataBR(e.ultimaVisita) : "—"}</strong></div>
    </div>

    <div class="grade g3-1 mt-2">
      <section class="bloco">
        <div class="bloco-titulo"><h2>Histórico</h2><span class="suave texto-p">${historico.length} atendimento${historico.length === 1 ? "" : "s"}</span></div>
        ${historico.length ? `<div class="historico">${historico.map((a) => `
          <div class="historico-item">
            <div class="cab"><span>${dataBR(a.data)} · ${esc(a.itens.map((i) => i.nome).join(" + "))}</span><span>${moeda(a.valorFinal)}</span></div>
            <small>${esc(a.formaPagamento || "")}${a.caracteristicasNoDia ? ` · cabelo: ${resumoCaract(a.caracteristicasNoDia)}` : ""}</small>
            ${a.observacao ? `<div class="texto-p mt-1">📝 ${esc(a.observacao)}</div>` : ""}
          </div>`).join("")}</div>` : `<p class="suave">Ainda sem atendimentos concluídos.</p>`}
        ${outros.length ? `<h3 style="font-size:19px;margin:20px 0 6px">Agendamentos e pedidos</h3>
          ${outros.map((a) => `<div class="flex-entre" style="padding:10px 0;border-bottom:1px solid var(--borda)">
            <span class="texto-p">${dataBR(a.data)} ${a.inicio} · ${esc(a.itens.map((i) => i.nome).join(" + "))}</span>
            <span class="flex">${selo(a.status)}${["solicitado", "confirmado"].includes(a.status) ? `<button class="btn btn-icone" data-ag="${a.id}" aria-label="Abrir agendamento">${icone.seta}</button>` : ""}</span>
          </div>`).join("")}` : ""}
      </section>

      <div class="pilha">
        <section class="bloco">
          <div class="bloco-titulo"><h2>Perfil capilar</h2></div>
          <div class="grade-caract">
            <div class="caract-p"><small>TAMANHO</small><strong>${ROTULOS.tamanho[car.tamanho]}</strong></div>
            <div class="caract-p"><small>VOLUME</small><strong>${ROTULOS.volumeCurto[car.volume]}</strong></div>
            <div class="caract-p"><small>TIPO</small><strong>${ROTULOS.tipo[car.tipo]}</strong></div>
            <div class="caract-p"><small>QUÍMICA</small><strong>${car.quimica.tem ? esc(car.quimica.qual) : "Nenhuma"}</strong></div>
          </div>
          ${c.foto ? `<button class="foto-cabelo mt-2" id="ver-foto"><img src="${urlImagem(c.foto)}" alt=""><span style="flex:1"><strong>Foto do cabelo</strong><br><small class="suave">Toque para ampliar</small></span>${icone.seta}</button>` : `<p class="texto-p suave mt-2">Sem foto do cabelo.</p>`}
        </section>
        <section class="bloco">
          <div class="bloco-titulo"><h2>Observações</h2></div>
          <p>${c.observacoes ? esc(c.observacoes) : `<span class="suave">Nenhuma observação.</span>`}</p>
        </section>
        ${e.proximo ? `<section class="bloco"><div class="bloco-titulo"><h2>Próximo horário</h2></div>
          <p><strong>${dataExtenso(e.proximo.data)} às ${e.proximo.inicio}</strong></p><p class="suave texto-p mt-1">${esc(e.proximo.itens.map((i) => i.nome).join(" + "))}</p><div class="mt-1">${selo(e.proximo.status)}</div></section>` : ""}
        <section class="bloco">
          <div class="bloco-titulo"><h2>Acesso ao site</h2>${icone.chave}</div>
          <p class="texto-p suave mb-2">${c.temSenha ? "Se ela esqueceu a senha, envie um link para ela criar uma nova." : "Ela ainda não criou a senha."}</p>
          <button class="btn btn-contorno btn-p" id="link-senha">${icone.whatsapp} Enviar link de senha</button>
        </section>
      </div>
    </div>`;

  $("#editar").onclick = () => abrirFormCliente(c, { aoSalvar: render });
  $("#agendar").onclick = () => abrirNovoAgendamento({ clienteId: c.id, aoMudar: render });
  $("#ver-foto")?.addEventListener("click", () => abrirModal({ titulo: `Cabelo de ${primeiroNome(c.nome)}`, html: `<img src="${urlImagem(c.foto)}" alt="" style="width:100%;border-radius:18px">` }));
  $$("[data-ag]").forEach((b) => b.addEventListener("click", async () => abrirDetalhes(await obterAgendamento(Number(b.dataset.ag)), { aoMudar: () => { render(); atualizarContador(); } })));
  $("#link-senha").onclick = async () => {
    if (c.temSenha && !(await confirmar(`Gerar um link para ${primeiroNome(c.nome)} criar uma nova senha?`, { botao: "Gerar link" }))) return;
    enviarLinkSenha({ clienteId: c.id });
  };
}
render();
