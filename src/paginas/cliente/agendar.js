/* =====================================================================
   AGENDAR (cliente) — 3 passos
   1. Serviços e combos (mostra só o VALOR INICIAL)
   2. Dia no calendário + horário livre
   3. Resumo com cada adicional por característica → enviar solicitação
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { obterVitrine, calcularPedido, disponibilidadeDoMes, horariosLivres, limitesAgendamento, solicitarAgendamento } from "../../servicos/api.js";
import { $, $$, toast, comCarregando, FALHA, revelar } from "../../componentes/comum/dialogos.js";
import { icone, iconeDoServico } from "../../componentes/comum/icones.js";
import { criarCalendario } from "../../componentes/comum/calendario.js";
import { ROTULOS } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, moedaCurta, primeiroNome } from "../../utils/formatacao.js";
import { duracaoTexto, dataExtenso, paraMinutos, paraHora, lerData, MESES, DIAS_SEMANA } from "../../utils/datas.js";

const { cliente, salao } = await montarLayout("agendar");
const pagina = $("#pagina");
const nomeProf = primeiroNome(salao.profissional);
const params = new URLSearchParams(location.search);

if (!cliente) {
  const voltar = encodeURIComponent(`agendar.html${location.search}`);
  pagina.classList.add("estreito");
  pagina.innerHTML = `
    <section class="titulo-etapa" style="text-align:center;padding-top:40px">
      <span class="icone-redondo">${icone.agendar}</span>
      <h1 class="mt-3">Vamos agendar <em class="ouro">seu horário</em></h1>
      <p>Entre ou crie seu cadastro para ver os horários livres. Leva 1 minutinho!</p>
    </section>
    <div class="mt-3" style="display:grid;gap:10px">
      <a class="btn btn-ouro btn-bloco" href="entrar.html?voltar=${voltar}">Entrar</a>
      <a class="btn btn-contorno btn-bloco" href="cadastro.html?voltar=${voltar}">Criar cadastro</a>
    </div>`;
} else {
  iniciar();
}

async function iniciar() {
  const [vitrine, limites] = await Promise.all([obterVitrine(), limitesAgendamento()]);
  const estado = { passo: 1, selecao: [], data: null, hora: null, pedido: null };
  if (params.get("servico")) estado.selecao.push({ tipo: "servico", id: Number(params.get("servico")) });
  if (params.get("combo")) estado.selecao.push({ tipo: "combo", id: Number(params.get("combo")) });
  const marcado = (tipo, id) => estado.selecao.some((s) => s.tipo === tipo && s.id === id);
  const atualizarPedido = async () => { estado.pedido = estado.selecao.length ? await calcularPedido(estado.selecao) : null; };

  const cabecalho = (n, sobre, titulo, voltar) => `
    <div class="cabecalho-passos">
      ${voltar ? `<button class="voltar" id="voltar" aria-label="Voltar">${icone.voltar}</button>` : `<a class="voltar" href="inicio.html" aria-label="Voltar ao início">${icone.voltar}</a>`}
      <div class="passos">${[1, 2, 3].map((i) => `<span class="${i <= n ? "feito" : ""}"></span>`).join("")}</div>
      <span class="passos-num">${n} de 3</span>
    </div>
    <section class="titulo-etapa"><p class="sobretitulo">${sobre}</p><h1>${titulo}</h1></section>`;

  const barra = (info, total, texto, desabilitado) => `
    <div class="barra-acao"><div class="dentro">
      <div class="info" id="barra-info">${info}<strong>${total}</strong></div>
      <button class="btn btn-ouro" id="avancar" ${desabilitado ? "disabled" : ""}>${texto} ${icone.setaDir}</button>
    </div></div>`;

  /* ---------------- Passo 1: serviços ---------------- */
  function valorInicialSelecao() {
    return estado.selecao.reduce((t, s) => {
      if (s.tipo === "combo") return t + (vitrine.combos.find((c) => c.id === s.id)?.preco.por || 0);
      return t + (vitrine.servicos.find((x) => x.id === s.id)?.valorComPromo || 0);
    }, 0);
  }
  function infoPasso1() {
    const n = estado.selecao.length;
    return n ? `${n} escolhido${n > 1 ? "s" : ""} · a partir de` : "Escolha pelo menos um";
  }

  function cardItem(tipo, item) {
    const sel = marcado(tipo, item.id);
    const preco = tipo === "combo"
      ? `<s>${moedaCurta(item.preco.de)}</s><strong>${moedaCurta(item.preco.por)}</strong>`
      : `${item.promocao ? `<s>${moedaCurta(item.valorInicial)}</s>` : ""}<strong>${moedaCurta(item.valorComPromo)}</strong>`;
    return `
      <button type="button" class="card-servico ${tipo === "combo" ? "vidro-ouro" : "vidro"} ${sel ? "selecionado" : ""}" data-tipo="${tipo}" data-id="${item.id}" aria-pressed="${sel}">
        ${tipo === "combo" ? `<span class="etiqueta selo selo-ouro">${icone.estrela} Combo</span>` : item.promocao ? `<span class="etiqueta selo selo-ouro">−${item.promocao.percentual}%</span>` : ""}
        <span class="marcador">${icone.check}</span>
        <span class="icone-servico">${tipo === "combo" ? icone.coroa : iconeDoServico(item.nome)}</span>
        <span class="nome">${esc(item.nome)}</span>
        ${tipo === "combo" ? `<span class="desc">${esc(item.nomesServicos.join(" + "))}</span>` : ""}
        <span class="rodape"><span>a partir de<br>${preco}</span><span>${duracaoTexto(item.duracao)}</span></span>
      </button>`;
  }

  function passo1() {
    estado.passo = 1;
    pagina.innerHTML = `
      ${cabecalho(1, "Passo 1", "O que vamos <em class='ouro'>fazer?</em>", false)}
      <p class="mt-1" style="color:var(--texto-2)">Pode escolher mais de um. Os valores finais aparecem no resumo, de acordo com o seu cabelo.</p>
      ${vitrine.combos.length ? `<div class="horarios-titulo">${icone.coroa} COMBOS</div><div class="grade-servicos">${vitrine.combos.map((c) => cardItem("combo", c)).join("")}</div>` : ""}
      <div class="horarios-titulo mt-2">${icone.tesoura} SERVIÇOS</div>
      <div class="grade-servicos">${vitrine.servicos.map((s) => cardItem("servico", s)).join("")}</div>
      ${barra(infoPasso1(), estado.selecao.length ? moedaCurta(valorInicialSelecao()) : "", "Escolher horário", !estado.selecao.length)}`;
    $$(".card-servico").forEach((b) => b.addEventListener("click", () => {
      const tipo = b.dataset.tipo, id = Number(b.dataset.id);
      if (marcado(tipo, id)) estado.selecao = estado.selecao.filter((s) => !(s.tipo === tipo && s.id === id));
      else estado.selecao.push({ tipo, id });
      b.classList.toggle("selecionado"); b.setAttribute("aria-pressed", marcado(tipo, id));
      $("#barra-info").innerHTML = `${infoPasso1()}<strong>${estado.selecao.length ? moedaCurta(valorInicialSelecao()) : ""}</strong>`;
      $("#avancar").disabled = !estado.selecao.length;
    }));
    $("#avancar").addEventListener("click", async () => { await atualizarPedido(); estado.hora = null; passo2(); });
  }

  /* ---------------- Passo 2: dia e horário ---------------- */
  async function passo2() {
    estado.passo = 2;
    const p = estado.pedido;
    pagina.innerHTML = `
      ${cabecalho(2, "Passo 2", "Quando fica <em class='ouro'>bom pra você?</em>", true)}
      <div class="layout-agendar">
        <div>
          <div class="servico-escolhido vidro">
            <span class="icone-servico">${p.itens.length > 1 ? icone.coroa : iconeDoServico(p.itens[0].nome)}</span>
            <div style="flex:1;font-size:13px;line-height:1.4"><strong style="font-size:14.5px;color:#f6eedc">${esc(p.itens.map((i) => i.nome).join(" + "))}</strong><br><span style="color:var(--texto-3)">Duração estimada para o seu cabelo: ${duracaoTexto(p.duracao)}</span></div>
            <button class="link-ouro texto-p" style="background:none;border:0" id="trocar">Trocar</button>
          </div>
          <div class="vidro mt-2" style="padding:18px 16px" id="calendario"></div>
        </div>
        <div id="horarios"></div>
      </div>
      ${barra("Escolha dia e horário", "", "Revisar pedido", true)}`;
    $("#voltar").onclick = passo1;
    $("#trocar").onclick = passo1;
    if (!estado.data) {
      // escolhe sozinho o primeiro dia com horário livre
      const meses = [limites.hoje.slice(0, 7), limites.ate.slice(0, 7)];
      for (const m of [...new Set(meses)]) {
        const dias = await disponibilidadeDoMes(m, p.duracao);
        const primeiro = Object.keys(dias).sort().find((d) => ["livre", "quase"].includes(dias[d].estado));
        if (primeiro) { estado.data = primeiro; break; }
      }
    }
    criarCalendario($("#calendario"), {
      selecionada: estado.data, min: limites.hoje, max: limites.ate, legenda: true,
      estadoDoDia: (anoMes) => disponibilidadeDoMes(anoMes, p.duracao),
      aoEscolher: (iso) => { estado.data = iso; estado.hora = null; mostrarHorarios(); atualizarBarra2(); },
    });
    mostrarHorarios();
  }

  function atualizarBarra2() {
    const d = estado.data ? lerData(estado.data) : null;
    $("#barra-info").innerHTML = estado.hora
      ? `${DIAS_SEMANA[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} · ${estado.hora}<strong>${moedaCurta(estado.pedido.total)}</strong>`
      : `Escolha dia e horário<strong></strong>`;
    $("#avancar").disabled = !estado.hora;
  }

  async function mostrarHorarios() {
    const box = $("#horarios");
    if (!estado.data) { box.innerHTML = `<div class="vazio"><h3>Sem horários livres</h3><p>Fale com a ${esc(nomeProf)} pelo WhatsApp.</p></div>`; return; }
    if (box.dataset.carregado) box.style.opacity = ".5";
    // recalcula o valor para a data escolhida (o desconto de aniversário depende do mês)
    estado.pedido = await calcularPedido(estado.selecao, null, estado.data);
    const livres = await horariosLivres(estado.data, estado.pedido.duracao);
    box.style.opacity = ""; box.dataset.carregado = "1";
    const fim = (h) => paraHora(paraMinutos(h) + estado.pedido.duracao);
    const grupo = (ic, titulo, lista) => lista.length ? `<div class="horarios-titulo">${ic} ${titulo}</div>
      <div class="horarios">${lista.map((h) => `<button class="horario ${h === estado.hora ? "selecionado" : ""}" data-hora="${h}"><strong>${h}</strong><small>até ${fim(h)}</small></button>`).join("")}</div>` : "";
    box.innerHTML = `
      <p style="font-family:var(--f-titulo);font-size:21px;color:#f6eedc">${dataExtenso(estado.data)}</p>
      <p class="texto-p" style="color:var(--texto-3)">${livres.length} horário${livres.length === 1 ? "" : "s"} livre${livres.length === 1 ? "" : "s"}</p>
      ${grupo(icone.sol, "MANHÃ", livres.filter((h) => h < "12:00"))}
      ${grupo(icone.tarde, "TARDE", livres.filter((h) => h >= "12:00"))}
      ${livres.length ? "" : `<div class="vazio">Nenhum horário livre neste dia. Escolha outro no calendário.</div>`}`;
    $$(".horario", box).forEach((b) => b.addEventListener("click", () => {
      estado.hora = b.dataset.hora;
      $$(".horario", box).forEach((x) => x.classList.toggle("selecionado", x === b));
      atualizarBarra2();
      if (matchMedia("(max-width: 1023px)").matches) $("#avancar").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
    $("#avancar").onclick = passo3;
    atualizarBarra2();
  }

  /* ---------------- Passo 3: resumo ---------------- */
  async function passo3() {
    estado.passo = 3;
    estado.pedido = await calcularPedido(estado.selecao, null, estado.data);
    const p = estado.pedido, c = cliente.caracteristicas;
    const d = lerData(estado.data);
    const termino = paraHora(paraMinutos(estado.hora) + p.duracao);
    const descontosAniv = p.itens.flatMap((i) => i.descontos.filter((x) => x.aniversario));
    pagina.innerHTML = `
      ${cabecalho(3, "Último passo", "Confira seu <em class='ouro'>pedido</em>", true)}
      <div class="layout-agendar">
        <div class="lista">
          <div class="cartao-data vidro-ouro">
            <div class="calendario-mini"><span>${MESES[d.getMonth()].slice(0, 3).toUpperCase()}</span><strong>${d.getDate()}</strong></div>
            <div style="font-size:13px;line-height:1.5;color:var(--texto-2)"><strong style="font-family:var(--f-titulo);font-weight:400;font-size:18px;color:#f6eedc">${DIAS_SEMANA[d.getDay()]}, ${estado.hora}</strong><br>Término previsto às ${termino} · ${duracaoTexto(p.duracao)}</div>
          </div>
          <div class="vidro" style="padding:16px 18px">
            <p class="sobretitulo mb-1" style="color:#a99a78">Seu cabelo</p>
            <div class="chips-cabelo">
              <span>${ROTULOS.tamanho[c.tamanho]}</span><span>${ROTULOS.volume[c.volume]}</span><span>${ROTULOS.tipo[c.tipo]}</span>
              <span class="neutro">${c.quimica.tem ? esc(c.quimica.qual) : "Sem química"}</span>
            </div>
            <p class="texto-p mt-1" style="color:var(--texto-3)">Os acréscimos ao lado vêm dessas características.</p>
          </div>
          <div class="nota">${icone.info}<span>Você <strong style="color:#f6eedc">não paga nada agora</strong>. O valor final é confirmado no salão, e a ${esc(nomeProf)} confirma seu horário pelo WhatsApp.</span></div>
        </div>
        <div class="vidro" style="overflow:hidden;padding:0">
          ${p.itens.map((i) => `
            <div class="resumo-servico">
              <div class="cab"><strong>${esc(i.nome)}</strong><span>${moeda(i.valorInicial)}</span></div>
              ${i.tipo === "combo" ? `<div class="linha-ad"><span>Separados sairiam por</span><span class="zero"><s>${moeda(i.valorSeparado)}</s></span></div>` : ""}
              ${i.adicionais.map((a) => `<div class="linha-ad"><span>${esc(a.rotulo)}</span><span class="${a.valor ? "mais" : "zero"}">+ ${moeda(a.valor)}</span></div>`).join("")}
              ${i.descontos.filter((x) => !x.aniversario).map((x) => `<div class="linha-ad desconto"><span>${esc(x.rotulo)}</span><span>− ${moeda(x.valor)}</span></div>`).join("")}
              <div class="subtotal"><span>Subtotal</span><span>${moeda(i.subtotal - i.descontos.filter((x) => !x.aniversario).reduce((t, x) => t + x.valor, 0))}</span></div>
            </div>`).join("")}
          ${descontosAniv.length ? `<div class="flex-entre" style="padding:14px 18px;font-size:13px;background:rgba(127,209,161,.06);color:#9fdcb8">
            <span class="flex">${icone.presente} Aniversário · ${descontosAniv[0].rotulo.split("·")[1].trim()}</span><strong>− ${moeda(descontosAniv.reduce((t, x) => t + x.valor, 0))}</strong></div>` : ""}
          <div class="total-final"><span class="negrito">Total estimado</span><span class="valor ouro">${moeda(p.total)}</span></div>
        </div>
      </div>
      <div class="barra-acao"><div class="dentro">
        <div class="info">${p.itens.length} ite${p.itens.length > 1 ? "ns" : "m"} · ${duracaoTexto(p.duracao)}<strong>${moeda(p.total)}</strong></div>
        <button class="btn btn-ouro" id="avancar">${icone.enviar} Enviar solicitação</button>
      </div></div>`;
    $("#voltar").onclick = passo2;
    $("#avancar").addEventListener("click", async (e) => {
      const r = await comCarregando(e.currentTarget, () => solicitarAgendamento({ selecao: estado.selecao, data: estado.data, inicio: estado.hora }));
      if (r === FALHA) { estado.hora = null; return passo2(); }
      sucesso(r);
    });
    window.scrollTo({ top: 0 });
  }

  function sucesso(ag) {
    pagina.innerHTML = `
      <section class="titulo-etapa" style="text-align:center;padding-top:56px;max-width:520px;margin:0 auto">
        <span class="icone-redondo">${icone.check}</span>
        <h1 class="mt-3">Pedido <em class="ouro">enviado!</em></h1>
        <p>${dataExtenso(ag.data)} às ${ag.inicio}</p>
        <p class="mt-2" style="color:var(--texto-2)">A ${esc(nomeProf)} vai conferir a agenda e te confirmar pelo <strong style="color:#f6eedc">WhatsApp</strong>. Você acompanha tudo em <em>Meus horários</em>.</p>
        <div class="mt-3" style="display:grid;gap:10px">
          <a class="btn btn-ouro btn-bloco" href="meus-horarios.html">Ver meus horários</a>
          <a class="btn btn-texto btn-bloco" href="inicio.html">Voltar ao início</a>
        </div>
      </section>`;
    toast("Solicitação enviada!", "sucesso");
    window.scrollTo({ top: 0 });
  }

  passo1();
  revelar();
}
