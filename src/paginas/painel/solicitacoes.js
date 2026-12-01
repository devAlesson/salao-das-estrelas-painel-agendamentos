/* =====================================================================
   SOLICITAÇÕES — tudo que espera uma resposta da dona
   1. Pedidos de agendamento (confirmar → "Avisar no WhatsApp")
   2. Pedidos de nova senha (gerar link → enviar pelo WhatsApp)
   ===================================================================== */
import { montarPainel, aoAtualizar, atualizarContador } from "../../componentes/painel/layout.js";
import { pendentes, listarPedidosSenha, obterConfig } from "../../servicos/api.js";
import { htmlItemAgendamento, ligarItensAgendamento } from "../../componentes/painel/modais-agendamento.js";
import { enviarLinkSenha } from "../../componentes/painel/form-cliente.js";
import { $, $$, toast } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { esc } from "../../utils/seguranca.js";
import { iniciais, telefone } from "../../utils/formatacao.js";
import { duracaoTexto } from "../../utils/datas.js";

await montarPainel("solicitacoes");
const config = await obterConfig();

const haQuanto = (t) => {
  const min = Math.round((Date.now() - t) / 60000);
  return min < 60 ? `há ${Math.max(1, min)} min` : min < 1440 ? `há ${Math.round(min / 60)} h` : `há ${Math.round(min / 1440)} dia(s)`;
};

async function render() {
  const [lista, senhas] = await Promise.all([pendentes(), listarPedidosSenha()]);
  const permissao = "Notification" in window ? Notification.permission : "indisponivel";
  $("#pagina").innerHTML = `
    <div class="cabecalho">
      <div><p class="sobretitulo">Caixa de entrada</p><h1>Solicitações</h1>
      <p class="sub">${lista.length + senhas.length ? `${lista.length + senhas.length} esperando sua resposta` : "Tudo respondido ✨"}</p></div>
    </div>
    ${permissao === "default" ? `
      <div class="caixa-info flex-entre flex-wrap mb-2">
        <span class="flex">${icone.sino} Ative as notificações para ser avisada quando chegar um pedido novo.</span>
        <button class="btn btn-escuro btn-p" id="ativar">Ativar</button>
      </div>` : ""}

    <section class="bloco">
      <div class="bloco-titulo"><h2>Agendamentos</h2><span class="selo selo-solicitado">${lista.length} pendente${lista.length === 1 ? "" : "s"}</span></div>
      <div id="lista">
        ${lista.length ? lista.map((a) => htmlItemAgendamento(a, { mostrarData: true })).join("")
          : `<div class="vazio"><div class="vazio-icone">${icone.check}</div>Nenhum pedido de horário esperando.</div>`}
      </div>
      <p class="texto-p suave mt-2">Um pedido segura o horário por ${duracaoTexto(config.prazoPendenteHoras * 60)}. Depois disso o horário volta a ficar livre (ajuste em Configurações).</p>
    </section>

    <section class="bloco mt-2">
      <div class="bloco-titulo"><h2>Pedidos de nova senha</h2>${icone.chave}</div>
      ${senhas.length ? senhas.map((p) => `
        <div class="flex-entre" style="padding:12px 0;border-bottom:1px solid var(--borda)">
          <div class="flex"><span class="avatar">${esc(iniciais(p.cliente?.nome))}</span>
            <div><strong>${esc(p.cliente?.nome)}</strong><div class="texto-p suave">${telefone(p.cliente?.whatsapp)} · pediu ${haQuanto(p.criadoEm)}</div></div></div>
          <button class="btn btn-whatsapp btn-p" data-link="${p.id}">${icone.whatsapp} Enviar link</button>
        </div>`).join("") : `<p class="suave">Nenhuma cliente pediu nova senha.</p>`}
    </section>
    <p class="texto-p suave mt-2">💡 Para testar o aviso: abra o site das clientes em outra aba, faça um agendamento e volte aqui.</p>`;

  ligarItensAgendamento($("#lista"), lista, atualizar);
  $$("[data-link]").forEach((b) => b.addEventListener("click", async () => {
    await enviarLinkSenha({ pedidoId: Number(b.dataset.link) });
    atualizar();
  }));
  $("#ativar")?.addEventListener("click", async () => {
    const r = await Notification.requestPermission();
    toast(r === "granted" ? "Notificações ativadas neste aparelho!" : "Permissão não concedida.", r === "granted" ? "sucesso" : "erro");
    render();
  });
}

async function atualizar() { await render(); atualizarContador(); }
aoAtualizar(render);
render();
