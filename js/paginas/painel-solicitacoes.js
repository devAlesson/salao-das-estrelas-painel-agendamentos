/* =====================================================================
   SOLICITAÇÕES — pedidos das clientes aguardando resposta
   Confirmar → aparece o botão "Avisar no WhatsApp" com a mensagem pronta.
   Também mostra como ativar as notificações neste aparelho.
   ===================================================================== */

import { montarPainel, aoAtualizar, atualizarContador } from "../layout-painel.js";
import { pendentes, obterConfig } from "../api.js";
import { htmlItemAgendamento, ligarItensAgendamento } from "../painel-agendamentos.js";
import { $, toast } from "../ui.js";
import { duracaoTexto } from "../datas.js";

await montarPainel("solicitacoes");
const config = await obterConfig();

async function render() {
  const lista = await pendentes();
  const permissao = "Notification" in window ? Notification.permission : "indisponivel";
  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho">
      <div><h1>Solicitações</h1><p>${lista.length ? `${lista.length} aguardando sua resposta` : "Nenhum pedido pendente"}</p></div>
    </div>
    ${permissao !== "granted" && permissao !== "indisponivel" ? `
      <div class="info-box flex-entre flex-wrap">
        <span>🔔 Ative as notificações para ser avisada quando chegar um pedido novo.</span>
        <button class="btn btn-preto btn-p" id="ativar">Ativar</button>
      </div>` : ""}
    <div class="aviso-box">Uma solicitação segura o horário por <strong>${duracaoTexto(config.prazoPendenteHoras * 60)}</strong>. Depois disso o horário volta a ficar livre para outras clientes (ajuste em Configurações).</div>
    <section class="bloco" id="lista">
      ${lista.length ? lista.map((a) => htmlItemAgendamento(a, { mostrarData: true })).join("")
        : `<div class="vazio"><div class="icone">✨</div>Tudo em dia! Novos pedidos aparecem aqui.</div>`}
    </section>
    <p class="texto-p texto-suave">💡 Teste a notificação: abra o site das clientes em outra aba, faça um agendamento e volte aqui.</p>`;

  ligarItensAgendamento($("#lista"), lista, atualizar);
  $("#ativar")?.addEventListener("click", async () => {
    const r = await Notification.requestPermission();
    toast(r === "granted" ? "Notificações ativadas neste aparelho!" : "Permissão não concedida.", r === "granted" ? "sucesso" : "erro");
    render();
  });
}

async function atualizar() { await render(); atualizarContador(); }
aoAtualizar(render);
render();
