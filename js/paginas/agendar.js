/* =====================================================================
   AGENDAR (cliente) — 3 passos
   1. Escolher serviços e/ou combos (pode mais de um)
   2. Escolher dia e horário livre
   3. Revisar e enviar a SOLICITAÇÃO (a dona confirma depois)

   Os horários mostrados já consideram a duração REAL para o cabelo
   desta cliente (duração base + minutos adicionais das características).
   ===================================================================== */

import { montarLayout } from "../layout-cliente.js";
import { obterVitrine, calcularPedido, proximosDias, horariosLivres, solicitarAgendamento } from "../api.js";
import { $, $$, esc, moeda, icone, comCarregando, toast, FALHA } from "../ui.js";
import { duracaoTexto, lerData, DIAS_CURTOS, MESES, dataExtenso } from "../datas.js";

const { cliente, salao } = await montarLayout("agendar");
const pagina = $("#pagina");
const params = new URLSearchParams(location.search);

if (!cliente) {
  const voltar = `agendar.html${location.search}`;
  pagina.innerHTML = `
    <div class="painel-form" style="text-align:center">
      <h1>Agende seu horário</h1>
      <p class="sub">Para ver os valores para o seu cabelo e os horários livres, entre ou crie seu cadastro. Leva 1 minutinho!</p>
      <a class="btn btn-ouro btn-bloco" href="entrar.html?voltar=${encodeURIComponent(voltar)}">Entrar</a>
      <a class="btn btn-contorno btn-bloco mt-1" style="color:var(--ouro)" href="cadastro.html?voltar=${encodeURIComponent(voltar)}">Criar cadastro</a>
    </div>`;
} else {
  iniciar();
}

async function iniciar() {
  const vitrine = await obterVitrine();
  const estado = { passo: 1, selecao: [], data: null, hora: null, pedido: null };

  // Pré-seleção vinda do carrossel ou de um card da página inicial
  if (params.get("servico")) estado.selecao.push({ tipo: "servico", id: Number(params.get("servico")) });
  if (params.get("combo")) estado.selecao.push({ tipo: "combo", id: Number(params.get("combo")) });

  const selecionado = (tipo, id) => estado.selecao.some((s) => s.tipo === tipo && s.id === id);

  async function atualizarPedido() {
    estado.pedido = estado.selecao.length ? await calcularPedido(estado.selecao) : null;
  }

  /* ---------------- Passo 1: serviços ---------------- */
  function cardItem(tipo, item) {
    const calc = item.calculo;
    const descontoTotal = calc.descontos.reduce((s, d) => s + d.valor, 0);
    return `
      <button type="button" class="card-servico ${tipo === "combo" ? "card-combo" : ""} ${selecionado(tipo, item.id) ? "selecionado" : ""}" data-tipo="${tipo}" data-id="${item.id}" aria-pressed="${selecionado(tipo, item.id)}">
        ${tipo === "combo" ? `<span class="selo badge badge-ouro">${icone.estrela} Combo</span>` : item.promocao ? `<span class="selo badge badge-ouro">-${item.promocao.percentual}%</span>` : ""}
        <span class="marcador">${icone.check}</span>
        <h3>${esc(item.nome)}</h3>
        <p>${esc(tipo === "combo" ? item.nomesServicos.join(" + ") : item.descricao)}</p>
        <div class="preco">${descontoTotal > 0 ? `<s>${moeda(calc.valorEstimado + descontoTotal)}</s>` : ""}<strong>${moeda(calc.valorEstimado)}</strong></div>
        <div class="meta">${icone.relogio} ${duracaoTexto(calc.duracao)}</div>
      </button>`;
  }

  function passo1() {
    pagina.innerHTML = `
      <div class="passos"><span class="feito"></span><span></span><span></span></div>
      <h1 style="color:var(--ouro);font-size:1.6rem">O que vamos fazer?</h1>
      <p style="color:#a9a08c">Escolha um ou mais. Os valores já consideram as características do seu cabelo.</p>
      ${vitrine.aniversario ? `<div class="aviso-aniversario mb-2"><span style="font-size:1.5rem">🎉</span><div>Desconto de aniversário de <strong>${vitrine.descontoAniversario}%</strong> já aplicado!</div></div>` : ""}
      ${vitrine.combos.length ? `<h2 class="periodo-titulo">Combos</h2><div class="lista-servicos mt-1">${vitrine.combos.map((c) => cardItem("combo", c)).join("")}</div>` : ""}
      <h2 class="periodo-titulo mt-3">Serviços</h2>
      <div class="lista-servicos mt-1">${vitrine.servicos.map((s) => cardItem("servico", s)).join("")}</div>
      ${barra("Escolher horário", !estado.selecao.length)}`;

    $$(".card-servico").forEach((b) => b.addEventListener("click", async () => {
      const tipo = b.dataset.tipo, id = Number(b.dataset.id);
      if (selecionado(tipo, id)) estado.selecao = estado.selecao.filter((s) => !(s.tipo === tipo && s.id === id));
      else estado.selecao.push({ tipo, id });
      b.classList.toggle("selecionado");
      b.setAttribute("aria-pressed", selecionado(tipo, id));
      await atualizarPedido();
      atualizarBarra();
    }));
    ligarBarra(() => { estado.passo = 2; estado.data = null; estado.hora = null; passo2(); });
  }

  /* ---------------- Passo 2: dia e horário ---------------- */
  async function passo2() {
    pagina.innerHTML = `<div class="carregando">Buscando horários livres…</div>`;
    const dias = await proximosDias(estado.pedido.duracao);
    if (!estado.data) estado.data = dias.find((d) => d.livres > 0)?.data || null;
    pagina.innerHTML = `
      <div class="passos"><span class="feito"></span><span class="feito"></span><span></span></div>
      <button class="btn btn-texto" style="color:#b9af99;padding-left:0" id="voltar">${icone.voltar} Serviços</button>
      <h1 style="color:var(--ouro);font-size:1.6rem">Quando fica bom?</h1>
      <p style="color:#a9a08c">Duração estimada: <strong style="color:#f3ead7">${duracaoTexto(estado.pedido.duracao)}</strong></p>
      <div class="dias" role="listbox" aria-label="Dias">
        ${dias.map((d) => {
          const dt = lerData(d.data);
          return `<button class="dia ${d.data === estado.data ? "selecionado" : ""}" data-data="${d.data}" ${d.livres ? "" : "disabled"} aria-label="${dataExtenso(d.data)}${d.livres ? "" : " — sem horários"}">
            <span class="sem">${DIAS_CURTOS[dt.getDay()]}</span><span class="num">${dt.getDate()}</span><span class="mes">${MESES[dt.getMonth()].slice(0, 3)}</span>
          </button>`;
        }).join("")}
      </div>
      <div id="horarios"></div>
      ${barra("Revisar", !estado.hora)}`;
    $("#voltar").onclick = () => { estado.passo = 1; passo1(); };
    $$(".dia").forEach((b) => b.addEventListener("click", () => {
      estado.data = b.dataset.data; estado.hora = null;
      $$(".dia").forEach((x) => x.classList.toggle("selecionado", x === b));
      mostrarHorarios(); atualizarBarra();
    }));
    $(".dia.selecionado")?.scrollIntoView({ inline: "center", block: "nearest" });
    ligarBarra(passo3);
    mostrarHorarios();
  }

  async function mostrarHorarios() {
    const box = $("#horarios");
    if (!estado.data) { box.innerHTML = `<div class="estado-vazio">Não há horários livres nos próximos dias. Fale com a ${esc(salao.profissional.split(" ")[0])} pelo WhatsApp.</div>`; return; }
    box.innerHTML = `<div class="carregando">Carregando…</div>`;
    const livres = await horariosLivres(estado.data, estado.pedido.duracao);
    const manha = livres.filter((h) => h < "12:00"), tarde = livres.filter((h) => h >= "12:00");
    const grupo = (titulo, lista) => lista.length ? `<div class="periodo-titulo">${titulo}</div>
      <div class="horarios">${lista.map((h) => `<button class="horario ${h === estado.hora ? "selecionado" : ""}" data-hora="${h}">${h}</button>`).join("")}</div>` : "";
    box.innerHTML = `<p class="mt-2 mb-0" style="color:#d8cfba">${dataExtenso(estado.data)}</p>` + (grupo("Manhã", manha) + grupo("Tarde", tarde) || `<div class="estado-vazio">Sem horários neste dia.</div>`);
    $$(".horario").forEach((b) => b.addEventListener("click", () => {
      estado.hora = b.dataset.hora;
      $$(".horario").forEach((x) => x.classList.toggle("selecionado", x === b));
      atualizarBarra();
    }));
  }

  /* ---------------- Passo 3: resumo ---------------- */
  async function passo3() {
    estado.pedido = await calcularPedido(estado.selecao, null, estado.data);
    const p = estado.pedido;
    pagina.innerHTML = `
      <div class="passos"><span class="feito"></span><span class="feito"></span><span class="feito"></span></div>
      <button class="btn btn-texto" style="color:#b9af99;padding-left:0" id="voltar">${icone.voltar} Horário</button>
      <h1 style="color:var(--ouro);font-size:1.6rem">Confira seu pedido</h1>
      <div class="resumo">
        <div class="resumo-linha"><span>${icone.calendario}</span><strong style="flex:1">${dataExtenso(estado.data)} às ${estado.hora}</strong></div>
        <div class="resumo-linha sub" style="padding-left:0"><span>Duração estimada</span><span>${duracaoTexto(p.duracao)}</span></div>
      </div>
      <div class="resumo mt-2">
        ${p.itens.map((i) => `
          <div class="resumo-linha"><strong>${esc(i.nome)}</strong><span>${moeda(i.valorInicial)}</span></div>
          ${i.adicionais.map((a) => `<div class="resumo-linha sub"><span>+ ${esc(a.rotulo)}</span><span>${moeda(a.valor)}</span></div>`).join("")}
          ${i.descontos.filter((d) => d.valor > 0).map((d) => `<div class="resumo-linha sub desconto"><span>− ${esc(d.rotulo)}</span><span>−${moeda(d.valor)}</span></div>`).join("")}
        `).join("")}
        <div class="resumo-linha resumo-total"><span>Total estimado</span><strong>${moeda(p.total)}</strong></div>
        <p class="aviso-valor">💛 O valor final é confirmado no salão e o pagamento é feito lá. Não é preciso pagar nada agora.</p>
      </div>
      <p class="mt-2" style="color:#a9a08c;font-size:.9rem">Ao enviar, a ${esc(salao.profissional.split(" ")[0])} recebe sua solicitação e confirma pelo WhatsApp.</p>
      ${barra("Enviar solicitação", false)}`;
    $("#voltar").onclick = passo2;
    ligarBarra(async () => {
      const r = await comCarregando($("#btn-avancar"), () => solicitarAgendamento({ selecao: estado.selecao, data: estado.data, inicio: estado.hora }));
      if (r === FALHA) { estado.hora = null; return passo2(); }
      sucesso(r);
    });
  }

  function sucesso(ag) {
    pagina.innerHTML = `
      <div class="painel-form" style="text-align:center">
        <div style="font-size:3rem">✨</div>
        <h1>Solicitação enviada!</h1>
        <p class="sub">${dataExtenso(ag.data)} às ${ag.inicio}</p>
        <p>A ${esc(salao.profissional.split(" ")[0])} vai conferir a agenda e te confirmar pelo <strong>WhatsApp</strong>. Você também pode acompanhar em <em>Meus horários</em>.</p>
        <a class="btn btn-ouro btn-bloco" href="meus-agendamentos.html">Ver meus horários</a>
        <a class="btn btn-texto btn-bloco mt-1" style="color:#b9af99" href="index.html">Voltar ao início</a>
      </div>`;
    toast("Solicitação enviada!", "sucesso");
  }

  /* ---------------- Barra inferior com total ---------------- */
  function barra(texto, desabilitado) {
    return `<div class="barra-acao"><div class="conteudo">
      <div class="total"><small id="barra-info"></small><strong id="barra-total"></strong></div>
      <button class="btn btn-ouro" id="btn-avancar" ${desabilitado ? "disabled" : ""}>${texto}</button>
    </div></div>`;
  }
  function atualizarBarra() {
    const p = estado.pedido;
    $("#barra-total").textContent = p ? moeda(p.total) : moeda(0);
    $("#barra-info").textContent = p ? `${p.itens.length} item(ns) · ${duracaoTexto(p.duracao)}` : "Nenhum serviço";
    const b = $("#btn-avancar");
    if (estado.passo === 1 || !$("#horarios")) b.disabled = !estado.selecao.length;
    if ($("#horarios")) b.disabled = !estado.hora;
  }
  function ligarBarra(acao) { $("#btn-avancar").addEventListener("click", acao); atualizarBarra(); }

  await atualizarPedido();
  passo1();
}
