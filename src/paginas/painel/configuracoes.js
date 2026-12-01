/* =====================================================================
   CONFIGURAÇÕES — o que a dona ajusta sem precisar do programador
   Dados do salão, horários, regras de agendamento, divisão do lucro,
   fotos dos tipos de cabelo, notificações e dados de demonstração.
   (As mensagens do WhatsApp têm uma página própria.)
   ===================================================================== */
import { montarPainel } from "../../componentes/painel/layout.js";
import * as api from "../../servicos/api.js";
import { $, $$, toast, comCarregando, confirmar, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { comprimirImagem } from "../../componentes/comum/midia.js";
import { ROTULOS } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { mascararTelefone, telefone } from "../../utils/formatacao.js";
import { DIAS_SEMANA, paraHora } from "../../utils/datas.js";
import { urlImagem } from "../../utils/caminhos.js";

await montarPainel("configuracoes");
const PADRAO_CABELO = { liso: "img/cabelos/liso.svg", ondulado: "img/cabelos/ondulado.svg", cacheado: "img/cabelos/cacheado.svg", crespo: "img/cabelos/crespo.svg" };
const HORAS = Array.from({ length: (22 - 5) * 2 + 1 }, (_, i) => paraHora(5 * 60 + i * 30));
const selHora = (valor, dado, vazio = false) => `<select class="select" data-c="${dado}" aria-label="${dado}">${vazio ? `<option value="">—</option>` : ""}${HORAS.map((h) => `<option ${h === valor ? "selected" : ""}>${h}</option>`).join("")}</select>`;

async function render() {
  const [salao, cfg] = await Promise.all([api.obterSalao(), api.obterConfig()]);
  const f = cfg.financeiro;
  const campo = (id, rotulo, valor, extra = "") => `<div class="campo"><label for="${id}">${rotulo}</label><input class="input" id="${id}" value="${esc(valor)}" ${extra}></div>`;
  const permissao = "Notification" in window ? Notification.permission : "indisponivel";

  $("#pagina").innerHTML = `
    <div class="cabecalho"><div><p class="sobretitulo">Ajustes</p><h1>Configurações</h1><p class="sub">Personalize o sistema do seu jeito</p></div></div>
    <div class="pilha">

    <section class="bloco" id="salao">
      <div class="bloco-titulo"><h2>Dados do salão</h2></div>
      <div class="grade-campos">${campo("s-nome", "Nome do salão", salao.nome)}${campo("s-prof", "Seu nome (assinatura)", salao.profissional)}</div>
      ${campo("s-sub", "Subtítulo", salao.subtitulo)}
      <div class="grade-campos">${campo("s-whats", "WhatsApp do salão", telefone(salao.whatsapp), 'type="tel" inputmode="numeric"')}${campo("s-insta", "Instagram", salao.instagram)}</div>
      ${campo("s-end", "Endereço", salao.endereco)}
      <div class="grade-campos">${campo("s-cid", "Cidade", salao.cidade)}${campo("s-ref", "Ponto de referência", salao.referencia)}</div>
      ${campo("s-mapa", "Link do Google Maps (opcional)", salao.mapaUrl, 'type="url" placeholder="https://maps.app.goo.gl/…"')}
      <button class="btn btn-escuro" data-salvar="salao">Salvar dados</button>
    </section>

    <section class="bloco" id="horarios">
      <div class="bloco-titulo"><h2>Horário de funcionamento</h2></div>
      ${[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = cfg.horarios[d];
        return `<div class="linha-config" data-dia="${d}">
          <label class="switch"><input type="checkbox" data-c="ativo" ${h.ativo ? "checked" : ""}><span class="trilho"></span>${DIAS_SEMANA[d]}</label>
          <div class="horario-dia ${h.ativo ? "" : "oculto"}" data-horas>
            <span class="texto-p suave">Das</span>${selHora(h.inicio, "inicio")}<span class="texto-p suave">às</span>${selHora(h.fim, "fim")}
            <span class="texto-p suave" style="margin-left:6px">Intervalo</span>${selHora(h.pausaInicio, "pausaInicio", true)}<span class="texto-p suave">às</span>${selHora(h.pausaFim, "pausaFim", true)}
          </div>
        </div>`;
      }).join("")}
      <p class="texto-p suave mt-2">Folgas e compromissos em dias específicos: use "Bloquear horário" na Agenda.</p>
      <button class="btn btn-escuro mt-2" data-salvar="horarios">Salvar horários</button>
    </section>

    <section class="bloco" id="regras">
      <div class="bloco-titulo"><h2>Regras de agendamento</h2></div>
      <div class="grade-campos">
        <div class="campo"><label for="r-int">Horários de quanto em quanto tempo</label><select class="select" id="r-int">${[15, 30, 60].map((m) => `<option value="${m}" ${cfg.intervaloSlots === m ? "selected" : ""}>A cada ${m} minutos</option>`).join("")}</select></div>
        <div class="campo"><label for="r-ant">Antecedência mínima</label><select class="select" id="r-ant">${[0, 1, 2, 3, 6, 12, 24].map((h) => `<option value="${h}" ${cfg.antecedenciaHoras === h ? "selected" : ""}>${h ? `${h} hora${h > 1 ? "s" : ""} antes` : "Sem mínimo"}</option>`).join("")}</select></div>
        <div class="campo"><label for="r-dias">Agendar com até</label><select class="select" id="r-dias">${[7, 15, 30, 45, 60, 90].map((d) => `<option value="${d}" ${cfg.diasMaximos === d ? "selected" : ""}>${d} dias de antecedência</option>`).join("")}</select></div>
        <div class="campo"><label for="r-prazo">Pedido pendente segura o horário por</label><select class="select" id="r-prazo">${[6, 12, 24, 48].map((h) => `<option value="${h}" ${cfg.prazoPendenteHoras === h ? "selected" : ""}>${h} horas</option>`).join("")}</select></div>
        <div class="campo"><label for="r-niver">Desconto de aniversário</label><select class="select" id="r-niver">${[0, 5, 10, 15, 20, 25, 30].map((p) => `<option value="${p}" ${cfg.descontoAniversario === p ? "selected" : ""}>${p ? `${p}% no valor inicial` : "Sem desconto"}</option>`).join("")}</select></div>
      </div>
      <button class="btn btn-escuro" data-salvar="regras">Salvar regras</button>
    </section>

    <section class="bloco" id="financeiro">
      <div class="bloco-titulo"><h2>Divisão do lucro</h2></div>
      <p class="rotulo mb-1">Reserva para comprar os produtos da próxima semana</p>
      <div class="segmentado mb-2" role="radiogroup">
        <button role="radio" data-reserva="media" aria-selected="${f.reservaModo === "media"}">Automática (média das últimas 4 semanas)</button>
        <button role="radio" data-reserva="fixo" aria-selected="${f.reservaModo === "fixo"}">Valor fixo</button>
      </div>
      <div class="campo ${f.reservaModo === "fixo" ? "" : "oculto"}" id="campo-fixo" style="max-width:240px"><label for="f-fixa">Valor fixo por semana (R$)</label><input class="input" type="number" min="0" id="f-fixa" value="${f.reservaFixa}"></div>
      <div class="campo mt-2"><label for="f-pct">Do que sobrar, quanto é para você</label>
        <div class="flex"><input type="range" min="0" max="100" step="5" id="f-pct" value="${f.percentualRetirada}" style="flex:1;accent-color:#b8913c">
        <strong id="f-pct-txt" style="font-family:var(--f-titulo);font-size:24px;font-weight:400;min-width:150px;text-align:right">${f.percentualRetirada}% / ${100 - f.percentualRetirada}%</strong></div>
        <small>Para você / fica no caixa do salão</small></div>
      <button class="btn btn-escuro" data-salvar="financeiro">Salvar divisão</button>
    </section>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Mensagens do WhatsApp</h2>${icone.mensagem}</div>
      <p class="suave mb-2">Os textos de confirmação, lembrete, aniversário e os outros ficam numa página própria, com prévia.</p>
      <a class="btn btn-contorno" href="mensagens.html">Editar mensagens ${icone.setaDir}</a>
    </section>

    <section class="bloco" id="cabelos">
      <div class="bloco-titulo"><h2>Fotos dos tipos de cabelo</h2></div>
      <p class="texto-p suave mb-2">Aparecem no cadastro para a cliente escolher. Troque pelas suas fotos reais.</p>
      <div class="miniaturas">${Object.keys(ROTULOS.tipo).map((k) => `
        <div><div class="miniatura"><img src="${urlImagem(cfg.tiposCabelo[k])}" alt=""><span class="legenda-foto">${ROTULOS.tipo[k]}</span></div>
          <label class="btn btn-contorno btn-p btn-bloco mt-1" for="cab-${k}">Trocar</label>
          <input type="file" accept="image/*" id="cab-${k}" class="sr-only" data-cabelo="${k}"></div>`).join("")}</div>
      <button class="btn btn-texto mt-1" id="cab-padrao">Voltar às ilustrações padrão</button>
    </section>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Notificações neste aparelho</h2>${icone.sino}</div>
      <p class="mb-1">Status: <strong>${{ granted: "ativadas ✓", denied: "bloqueadas no navegador", default: "ainda não ativadas", indisponivel: "não suportadas neste navegador" }[permissao]}</strong></p>
      <p class="texto-p suave mb-2">No Android, instale o painel na tela inicial (menu do Chrome → "Instalar app") para receber os avisos como um aplicativo.</p>
      <button class="btn btn-contorno" id="notif">${icone.sino} Ativar notificações</button>
    </section>

    <section class="bloco">
      <div class="bloco-titulo"><h2>Demonstração</h2></div>
      <p class="texto-p suave mb-2">Apaga tudo o que foi feito neste navegador e volta aos dados fictícios iniciais.</p>
      <button class="btn btn-perigo" id="restaurar">Restaurar dados de demonstração</button>
    </section>
    </div>`;

  mascararTelefone($("#s-whats"));
  $$("[data-dia] [data-c='ativo']").forEach((cb) => cb.addEventListener("change", () => cb.closest("[data-dia]").querySelector("[data-horas]").classList.toggle("oculto", !cb.checked)));
  let reservaModo = f.reservaModo;
  $$("[data-reserva]").forEach((b) => b.onclick = () => {
    reservaModo = b.dataset.reserva;
    $$("[data-reserva]").forEach((x) => x.setAttribute("aria-selected", x === b));
    $("#campo-fixo").classList.toggle("oculto", reservaModo !== "fixo");
  });
  $("#f-pct").oninput = (e) => ($("#f-pct-txt").textContent = `${e.target.value}% / ${100 - e.target.value}%`);

  const salvadores = {
    salao: () => api.salvarSalao({
      nome: $("#s-nome").value.trim(), profissional: $("#s-prof").value.trim(), subtitulo: $("#s-sub").value.trim(),
      whatsapp: $("#s-whats").value, instagram: $("#s-insta").value.trim(), endereco: $("#s-end").value.trim(),
      cidade: $("#s-cid").value.trim(), referencia: $("#s-ref").value.trim(), mapaUrl: $("#s-mapa").value.trim(),
    }),
    horarios: () => {
      const horarios = {};
      $$("[data-dia]").forEach((linha) => {
        const v = (c) => $(`[data-c="${c}"]`, linha);
        const h = { ativo: v("ativo").checked, inicio: v("inicio").value, fim: v("fim").value, pausaInicio: v("pausaInicio").value, pausaFim: v("pausaFim").value };
        if (h.ativo && h.fim <= h.inicio) throw new Error(`${DIAS_SEMANA[linha.dataset.dia]}: o horário de fechar precisa ser depois do de abrir.`);
        if (h.pausaInicio && h.pausaFim && h.pausaFim <= h.pausaInicio) throw new Error(`${DIAS_SEMANA[linha.dataset.dia]}: confira o intervalo.`);
        horarios[linha.dataset.dia] = h;
      });
      return api.salvarConfig({ horarios });
    },
    regras: () => api.salvarConfig({
      intervaloSlots: Number($("#r-int").value), antecedenciaHoras: Number($("#r-ant").value),
      diasMaximos: Number($("#r-dias").value), prazoPendenteHoras: Number($("#r-prazo").value), descontoAniversario: Number($("#r-niver").value),
    }),
    financeiro: () => api.salvarConfig({ financeiro: { reservaModo, reservaFixa: Number($("#f-fixa").value) || 0, percentualRetirada: Number($("#f-pct").value) } }),
  };
  $$("[data-salvar]").forEach((b) => b.onclick = async () => {
    const r = await comCarregando(b, async () => salvadores[b.dataset.salvar]());
    if (r !== FALHA) toast("Salvo!", "sucesso");
  });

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
