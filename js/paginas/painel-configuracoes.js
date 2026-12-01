/* =====================================================================
   CONFIGURAÇÕES — tudo que a dona ajusta sem precisar do programador
   Dados do salão, horários, regras de agendamento, divisão do lucro,
   mensagens do WhatsApp, fotos dos tipos de cabelo e notificações.
   ===================================================================== */

import { montarPainel } from "../layout-painel.js";
import * as api from "../api.js";
import { $, $$, esc, icone, toast, comCarregando, confirmar, comprimirImagem, urlImagem, mascararTelefone, telefone, FALHA } from "../ui.js";
import { DIAS_SEMANA } from "../datas.js";
import { ROTULOS } from "../regras.js";
import { MENSAGENS_PADRAO } from "../dados-ficticios.js";

await montarPainel("configuracoes");
const ROTULO_MSG = {
  confirmacao: "Confirmação de agendamento", remarcacao: "Remarcação", cancelamento: "Cancelamento",
  recusa: "Recusa de solicitação", lembrete: "Lembrete do dia anterior", aniversario: "Parabéns de aniversário",
};
const PADRAO_CABELO = { liso: "img/cabelos/liso.svg", ondulado: "img/cabelos/ondulado.svg", cacheado: "img/cabelos/cacheado.svg", crespo: "img/cabelos/crespo.svg" };

async function render() {
  const [salao, cfg] = await Promise.all([api.obterSalao(), api.obterConfig()]);
  const f = cfg.financeiro;
  const campo = (id, rotulo, valor, extra = "") => `<div class="campo"><label for="${id}">${rotulo}</label><input class="input" id="${id}" value="${esc(valor)}" ${extra}></div>`;

  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho"><div><h1>Configurações</h1><p>Personalize o sistema do seu jeito</p></div></div>

    <section class="bloco" id="salao">
      <div class="bloco-titulo"><h2>Dados do salão</h2></div>
      <div class="linha-campos">${campo("s-nome", "Nome do salão", salao.nome)}${campo("s-prof", "Seu nome (assinatura)", salao.profissional)}</div>
      ${campo("s-sub", "Subtítulo", salao.subtitulo)}
      <div class="linha-campos">${campo("s-whats", "WhatsApp do salão", telefone(salao.whatsapp), 'type="tel"')}${campo("s-insta", "Instagram", salao.instagram)}</div>
      ${campo("s-end", "Endereço", salao.endereco)}
      <div class="linha-campos">${campo("s-cid", "Cidade", salao.cidade)}${campo("s-ref", "Ponto de referência", salao.referencia)}</div>
      ${campo("s-mapa", "Link do Google Maps (opcional)", salao.mapaUrl, 'type="url" placeholder="https://maps.app.goo.gl/…"')}
      <button class="btn btn-preto" data-salvar="salao">Salvar dados</button>
    </section>

    <section class="bloco" id="horarios">
      <div class="bloco-titulo"><h2>Horário de funcionamento</h2></div>
      <div class="tabela-wrap"><table class="tabela">
        <thead><tr><th>Dia</th><th>Abre</th><th>Fecha</th><th>Intervalo</th></tr></thead>
        <tbody>${[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const h = cfg.horarios[d];
          return `<tr data-dia="${d}">
            <td><label class="switch"><input type="checkbox" data-c="ativo" ${h.ativo ? "checked" : ""}><span class="trilho"></span>${DIAS_SEMANA[d]}</label></td>
            <td><input class="input" type="time" data-c="inicio" value="${h.inicio}" aria-label="Abre ${DIAS_SEMANA[d]}"></td>
            <td><input class="input" type="time" data-c="fim" value="${h.fim}" aria-label="Fecha ${DIAS_SEMANA[d]}"></td>
            <td><div class="flex"><input class="input" type="time" data-c="pausaInicio" value="${h.pausaInicio}" aria-label="Início do intervalo"> – <input class="input" type="time" data-c="pausaFim" value="${h.pausaFim}" aria-label="Fim do intervalo"></div></td>
          </tr>`;
        }).join("")}</tbody></table></div>
      <p class="texto-p texto-suave">Folgas e compromissos em dias específicos: use "Bloquear horário" na Agenda.</p>
      <button class="btn btn-preto" data-salvar="horarios">Salvar horários</button>
    </section>

    <section class="bloco" id="regras">
      <div class="bloco-titulo"><h2>Regras de agendamento</h2></div>
      <div class="linha-campos">
        <div class="campo"><label for="r-int">Horários a cada</label><select class="select" id="r-int">${[15, 30, 60].map((m) => `<option value="${m}" ${cfg.intervaloSlots === m ? "selected" : ""}>${m} minutos</option>`).join("")}</select></div>
        <div class="campo"><label for="r-ant">Antecedência mínima (horas)</label><input class="input" type="number" min="0" id="r-ant" value="${cfg.antecedenciaHoras}"></div>
        <div class="campo"><label for="r-dias">Agendar até (dias à frente)</label><input class="input" type="number" min="1" max="120" id="r-dias" value="${cfg.diasMaximos}"></div>
        <div class="campo"><label for="r-prazo">Pedido pendente segura o horário por (horas)</label><input class="input" type="number" min="1" id="r-prazo" value="${cfg.prazoPendenteHoras}"></div>
        <div class="campo"><label for="r-niver">Desconto de aniversário (%)</label><input class="input" type="number" min="0" max="99" id="r-niver" value="${cfg.descontoAniversario}"></div>
      </div>
      <button class="btn btn-preto" data-salvar="regras">Salvar regras</button>
    </section>

    <section class="bloco" id="financeiro">
      <div class="bloco-titulo"><h2>Divisão do lucro</h2></div>
      <div class="rotulo mb-1">Reserva para comprar produtos da próxima semana</div>
      <label class="check-linha"><input type="radio" name="reserva" value="media" ${f.reservaModo === "media" ? "checked" : ""}> Automática: média do que gastei com produtos nas últimas 4 semanas</label>
      <label class="check-linha"><input type="radio" name="reserva" value="fixo" ${f.reservaModo === "fixo" ? "checked" : ""}> Valor fixo:
        <input class="input" style="width:130px" type="number" min="0" id="f-fixa" value="${f.reservaFixa}" aria-label="Valor fixo da reserva"></label>
      <div class="campo mt-2"><label for="f-pct">Do que sobrar, quanto é para mim: <strong id="f-pct-txt">${f.percentualRetirada}%</strong> (o resto fica no caixa do salão)</label>
        <input type="range" min="0" max="100" step="5" id="f-pct" value="${f.percentualRetirada}" style="accent-color:var(--ouro-escuro)"></div>
      <button class="btn btn-preto" data-salvar="financeiro">Salvar divisão</button>
    </section>

    <section class="bloco" id="mensagens">
      <div class="bloco-titulo"><h2>Mensagens do WhatsApp</h2></div>
      <p class="texto-p texto-suave">Use <code>{nome}</code>, <code>{servicos}</code>, <code>{data}</code>, <code>{hora}</code> e <code>{desconto}</code>: o sistema troca pelos dados de cada cliente.</p>
      ${Object.keys(ROTULO_MSG).map((k) => `<div class="campo"><label for="m-${k}">${ROTULO_MSG[k]}</label><textarea class="textarea" id="m-${k}" data-msg="${k}">${esc(cfg.mensagens[k])}</textarea></div>`).join("")}
      <div class="flex flex-wrap"><button class="btn btn-preto" data-salvar="mensagens">Salvar mensagens</button><button class="btn btn-texto" id="msg-padrao">Restaurar textos padrão</button></div>
    </section>

    <section class="bloco" id="cabelos">
      <div class="bloco-titulo"><h2>Fotos dos tipos de cabelo</h2></div>
      <p class="texto-p texto-suave">Aparecem no cadastro para a cliente escolher. Troque pelas suas fotos reais.</p>
      <div class="miniaturas">${Object.keys(ROTULOS.tipo).map((k) => `
        <div><div class="miniatura"><img src="${urlImagem(cfg.tiposCabelo[k])}" alt=""><span class="legenda">${ROTULOS.tipo[k]}</span></div>
          <label class="btn btn-contorno btn-p btn-bloco mt-1" for="cab-${k}">Trocar</label>
          <input type="file" accept="image/*" id="cab-${k}" class="sr-only" data-cabelo="${k}"></div>`).join("")}</div>
      <button class="btn btn-texto mt-1" id="cab-padrao">Voltar às ilustrações padrão</button>
    </section>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Notificações neste aparelho</h2></div>
      <p class="texto-p">Status: <strong>${"Notification" in window ? { granted: "ativadas ✅", denied: "bloqueadas no navegador", default: "ainda não ativadas" }[Notification.permission] : "não suportadas neste navegador"}</strong></p>
      <p class="texto-p texto-suave">No celular Android, instale o painel na tela inicial (menu do Chrome → "Instalar app") para receber os avisos como um aplicativo.</p>
      <button class="btn btn-contorno" id="notif">${icone.sino} Ativar notificações</button>
    </section>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Demonstração</h2></div>
      <p class="texto-p texto-suave">Apaga tudo o que foi feito neste navegador e volta aos dados fictícios iniciais.</p>
      <button class="btn btn-perigo" id="restaurar">Restaurar dados de demonstração</button>
    </section>`;

  mascararTelefone($("#s-whats"));
  $("#f-pct").oninput = (e) => ($("#f-pct-txt").textContent = `${e.target.value}%`);

  const salvadores = {
    salao: () => api.salvarSalao({
      nome: $("#s-nome").value.trim(), profissional: $("#s-prof").value.trim(), subtitulo: $("#s-sub").value.trim(),
      whatsapp: $("#s-whats").value, instagram: $("#s-insta").value.trim(), endereco: $("#s-end").value.trim(),
      cidade: $("#s-cid").value.trim(), referencia: $("#s-ref").value.trim(), mapaUrl: $("#s-mapa").value.trim(),
    }),
    horarios: () => {
      const horarios = {};
      $$("[data-dia]").forEach((tr) => {
        const v = (c) => $(`[data-c="${c}"]`, tr);
        horarios[tr.dataset.dia] = { ativo: v("ativo").checked, inicio: v("inicio").value, fim: v("fim").value, pausaInicio: v("pausaInicio").value, pausaFim: v("pausaFim").value };
        if (horarios[tr.dataset.dia].ativo && horarios[tr.dataset.dia].fim <= horarios[tr.dataset.dia].inicio) throw new Error(`${DIAS_SEMANA[tr.dataset.dia]}: o horário de fechar precisa ser depois do de abrir.`);
      });
      return api.salvarConfig({ horarios });
    },
    regras: () => api.salvarConfig({
      intervaloSlots: Number($("#r-int").value), antecedenciaHoras: Math.max(0, Number($("#r-ant").value) || 0),
      diasMaximos: Math.max(1, Number($("#r-dias").value) || 30), prazoPendenteHoras: Math.max(1, Number($("#r-prazo").value) || 24),
      descontoAniversario: Math.min(99, Math.max(0, Number($("#r-niver").value) || 0)),
    }),
    financeiro: () => api.salvarConfig({ financeiro: {
      reservaModo: $('[name="reserva"]:checked').value, reservaFixa: Number($("#f-fixa").value) || 0, percentualRetirada: Number($("#f-pct").value),
    } }),
    mensagens: () => {
      const mensagens = {};
      $$("[data-msg]").forEach((t) => (mensagens[t.dataset.msg] = t.value.trim()));
      return api.salvarConfig({ mensagens });
    },
  };
  $$("[data-salvar]").forEach((b) => b.onclick = async () => {
    const r = await comCarregando(b, async () => salvadores[b.dataset.salvar]());
    if (r !== FALHA) toast("Salvo!", "sucesso");
  });
  $("#msg-padrao").onclick = () => $$("[data-msg]").forEach((t) => (t.value = MENSAGENS_PADRAO[t.dataset.msg]));

  $$("[data-cabelo]").forEach((inp) => inp.addEventListener("change", async (e) => {
    if (!e.target.files[0]) return;
    try {
      const img = await comprimirImagem(e.target.files[0], 500, 0.8);
      await api.salvarConfig({ tiposCabelo: { ...cfg.tiposCabelo, [inp.dataset.cabelo]: img } });
      toast("Foto atualizada.", "sucesso"); render();
    } catch (err) { toast(err.message, "erro"); }
  }));
  $("#cab-padrao").onclick = async () => { await api.salvarConfig({ tiposCabelo: { ...PADRAO_CABELO } }); render(); };

  $("#notif").onclick = async () => {
    if (!("Notification" in window)) return toast("Este navegador não suporta notificações.", "erro");
    const r = await Notification.requestPermission();
    toast(r === "granted" ? "Notificações ativadas!" : "Permissão não concedida.", r === "granted" ? "sucesso" : "erro");
    render();
  };
  $("#restaurar").onclick = async () => {
    if (!(await confirmar("Apagar todas as alterações feitas neste navegador e voltar aos dados de demonstração?", { botao: "Restaurar", perigo: true }))) return;
    await api.restaurarDados();
    toast("Dados restaurados.", "sucesso");
    setTimeout(() => location.reload(), 600);
  };

  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}
render();
