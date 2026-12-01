/* =====================================================================
   CADASTRO (cliente) — uma pergunta por tela
   ---------------------------------------------------------------------
   Por que em etapas: no celular, um formulário longo assusta e a
   cliente desiste. Uma pergunta por vez, com botões grandes, é mais
   rápido de responder e a barra de progresso mostra que está acabando.

   As respostas ficam no objeto `dados` e só são enviadas no final.
   ===================================================================== */

import { montarLayout } from "../layout-cliente.js";
import { cadastrarCliente, obterConfig } from "../api.js";
import { $, $$, esc, mascararTelefone, comprimirImagem, comCarregando, toast, urlImagem, icone, FALHA } from "../ui.js";
import { ROTULOS } from "../regras.js";
import { hojeISO } from "../datas.js";

const { cliente } = await montarLayout("conta");
if (cliente) location.replace("agendar.html");
const config = await obterConfig();
const voltar = new URLSearchParams(location.search).get("voltar");
const destino = voltar && /^[\w-]+\.html([?#].*)?$/.test(voltar) ? voltar : "agendar.html";

const dados = {
  nome: "", whatsapp: "", nascimento: "", senha: "", foto: "", aceiteLgpd: false,
  caracteristicas: { tamanho: "", volume: "", tipo: "", quimica: { tem: null, qual: "" } },
};

/* Cada etapa: título, HTML e uma função que valida antes de avançar */
const etapas = [
  {
    titulo: "Vamos começar pelo seu nome",
    html: () => `
      <div class="campo"><label for="nome">Nome completo</label>
        <input class="input" id="nome" autocomplete="name" value="${esc(dados.nome)}" placeholder="Como você se chama?"></div>
      <div class="campo"><label for="whatsapp">WhatsApp</label>
        <input class="input" id="whatsapp" type="tel" inputmode="numeric" autocomplete="tel" value="${esc(dados.whatsapp)}" placeholder="(91) 99999-9999">
        <small>É por ele que confirmamos seus horários.</small></div>
      <div class="campo"><label for="nascimento">Data de nascimento</label>
        <input class="input" id="nascimento" type="date" max="${hojeISO()}" value="${esc(dados.nascimento)}">
        <small>No mês do seu aniversário você ganha desconto 🎉</small></div>`,
    montar: () => mascararTelefone($("#whatsapp")),
    validar: () => {
      dados.nome = $("#nome").value.trim();
      dados.whatsapp = $("#whatsapp").value;
      dados.nascimento = $("#nascimento").value;
      if (dados.nome.length < 3 || !dados.nome.includes(" ")) return "Digite seu nome e sobrenome.";
      const dig = dados.whatsapp.replace(/\D/g, "");
      if (dig.length < 10) return "Digite o WhatsApp com DDD.";
      if (!dados.nascimento) return "Informe sua data de nascimento.";
    },
  },
  {
    titulo: "Qual o tamanho do seu cabelo?",
    html: () => opcoes("tamanho", Object.keys(ROTULOS.tamanho).map((k) => [k, ROTULOS.tamanho[k], ROTULOS.tamanhoDescricao[k]])),
    validar: () => !dados.caracteristicas.tamanho && "Escolha uma opção.",
  },
  {
    titulo: "E o volume?",
    html: () => opcoes("volume", [["pouco", "Pouco volume", "Fios finos ou ralos"], ["medio", "Volume médio", ""], ["muito", "Muito volume", "Cabelo cheio"]]),
    validar: () => !dados.caracteristicas.volume && "Escolha uma opção.",
  },
  {
    titulo: "Qual imagem parece mais com o seu cabelo?",
    html: () => `<div class="opcoes-foto">${Object.keys(ROTULOS.tipo).map((k) => `
      <button type="button" class="opcao opcao-foto ${dados.caracteristicas.tipo === k ? "selecionada" : ""}" data-grupo="tipo" data-valor="${k}">
        <img src="${urlImagem(config.tiposCabelo[k])}" alt="">
        <span>${ROTULOS.tipo[k]}</span>
      </button>`).join("")}</div>`,
    validar: () => !dados.caracteristicas.tipo && "Escolha uma opção.",
  },
  {
    titulo: "Você fez algum procedimento químico?",
    html: () => {
      const q = dados.caracteristicas.quimica;
      return `
      <div class="opcoes">
        <button type="button" class="opcao ${q.tem === false ? "selecionada" : ""}" data-quimica="nao"><span class="bolinha"></span>Não</button>
        <button type="button" class="opcao ${q.tem === true ? "selecionada" : ""}" data-quimica="sim"><span class="bolinha"></span><span>Sim, atualmente<small>Progressiva, coloração, luzes…</small></span></button>
      </div>
      <div class="campo mt-2 ${q.tem ? "" : "oculto"}" id="campo-qual">
        <label for="qual">Qual procedimento?</label>
        <input class="input" id="qual" value="${esc(q.qual)}" placeholder="Ex.: progressiva há 3 meses">
      </div>`;
    },
    montar: () => {
      $$("[data-quimica]").forEach((b) => b.addEventListener("click", () => {
        dados.caracteristicas.quimica.tem = b.dataset.quimica === "sim";
        $$("[data-quimica]").forEach((x) => x.classList.toggle("selecionada", x === b));
        $("#campo-qual").classList.toggle("oculto", !dados.caracteristicas.quimica.tem);
        if (dados.caracteristicas.quimica.tem) $("#qual").focus();
      }));
    },
    validar: () => {
      const q = dados.caracteristicas.quimica;
      q.qual = $("#qual").value.trim();
      if (q.tem === null) return "Escolha uma opção.";
      if (q.tem && !q.qual) return "Conte qual procedimento você fez.";
      if (!q.tem) q.qual = "";
    },
  },
  {
    titulo: "Quer mandar uma foto do seu cabelo?",
    html: () => `
      <p style="text-align:center;color:#a9a08c;margin-top:-0.8rem">Opcional — ajuda a ${esc("Alda")} a se preparar para o seu atendimento.</p>
      ${dados.foto ? `<img class="foto-preview" src="${dados.foto}" alt="Sua foto">` : ""}
      <label class="upload-area" for="foto">
        ${icone.foto}
        <strong>${dados.foto ? "Trocar foto" : "Tirar ou escolher foto"}</strong>
        <small>De preferência com o cabelo solto, de costas</small>
      </label>
      <input type="file" id="foto" accept="image/*" capture="environment" class="sr-only">
      ${dados.foto ? `<button type="button" class="btn btn-texto btn-bloco mt-1" id="remover-foto" style="color:#b9af99">Remover foto</button>` : ""}`,
    montar: () => {
      $("#foto").addEventListener("change", async (e) => {
        const arq = e.target.files[0];
        if (!arq) return;
        try { dados.foto = await comprimirImagem(arq, 900, 0.78); render(); }
        catch (err) { toast(err.message, "erro"); }
      });
      $("#remover-foto")?.addEventListener("click", () => { dados.foto = ""; render(); });
    },
    textoAvancar: () => (dados.foto ? "Continuar" : "Pular"),
  },
  {
    titulo: "Por último, crie uma senha",
    html: () => `
      <div class="campo"><label for="senha">Senha</label>
        <input class="input" id="senha" type="password" autocomplete="new-password" value="${esc(dados.senha)}">
        <small>Mínimo de 6 caracteres.</small></div>
      <div class="campo"><label for="senha2">Repita a senha</label>
        <input class="input" id="senha2" type="password" autocomplete="new-password" value="${esc(dados.senha)}"></div>
      <label class="check-lgpd mt-2">
        <input type="checkbox" id="lgpd" ${dados.aceiteLgpd ? "checked" : ""}>
        <span>Autorizo o Salão das Estrelas a guardar meus dados e a foto do meu cabelo para realizar e registrar meus atendimentos. Posso pedir a exclusão a qualquer momento.</span>
      </label>`,
    validar: () => {
      dados.senha = $("#senha").value;
      dados.aceiteLgpd = $("#lgpd").checked;
      if (dados.senha.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
      if (dados.senha !== $("#senha2").value) return "As senhas não são iguais.";
      if (!dados.aceiteLgpd) return "Marque a autorização para concluir.";
    },
    textoAvancar: () => "Concluir cadastro",
  },
];

let atual = 0;

function opcoes(grupo, lista) {
  return `<div class="opcoes">${lista.map(([valor, rotulo, desc]) => `
    <button type="button" class="opcao ${dados.caracteristicas[grupo] === valor ? "selecionada" : ""}" data-grupo="${grupo}" data-valor="${valor}">
      <span class="bolinha"></span><span>${rotulo}${desc ? `<small>${desc}</small>` : ""}</span>
    </button>`).join("")}</div>`;
}

function render() {
  const e = etapas[atual];
  $("#pagina").innerHTML = `
    <form class="painel-form" id="form" novalidate>
      <div class="progresso"><span style="width:${((atual + 1) / etapas.length) * 100}%"></span></div>
      <div class="etapa">
        <div class="etapa-num">Etapa ${atual + 1} de ${etapas.length}</div>
        <h2>${e.titulo}</h2>
        ${e.html()}
      </div>
      <div class="etapa-acoes">
        ${atual > 0 ? `<button type="button" class="btn btn-contorno" style="color:#d8cfba" id="voltar">Voltar</button>` : ""}
        <button type="submit" class="btn btn-ouro" id="avancar">${e.textoAvancar?.() || "Continuar"}</button>
      </div>
      ${atual === 0 ? `<p class="mt-2 texto-p" style="text-align:center">Já tem cadastro? <a class="link-ouro" href="entrar.html">Entrar</a></p>` : ""}
    </form>`;

  // Opções de clique único: escolher já avança para a próxima etapa
  $$("[data-grupo]").forEach((b) => b.addEventListener("click", () => {
    dados.caracteristicas[b.dataset.grupo] = b.dataset.valor;
    $$(`[data-grupo="${b.dataset.grupo}"]`).forEach((x) => x.classList.toggle("selecionada", x === b));
    setTimeout(avancar, 180);
  }));
  $("#voltar")?.addEventListener("click", () => { atual--; render(); });
  $("#form").addEventListener("submit", (ev) => { ev.preventDefault(); avancar(); });
  e.montar?.();
  window.scrollTo({ top: 0 });
}

async function avancar() {
  const erro = etapas[atual].validar?.();
  if (erro) return toast(erro, "erro");
  if (atual < etapas.length - 1) { atual++; return render(); }
  const r = await comCarregando($("#avancar"), () => cadastrarCliente(dados));
  if (r === FALHA) return;
  toast(`Bem-vinda, ${r.nome.split(" ")[0]}! ✨`, "sucesso");
  setTimeout(() => (location.href = destino), 700);
}

render();
