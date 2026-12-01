/* =====================================================================
   CADASTRO (cliente) — uma pergunta por tela
   ---------------------------------------------------------------------
   No celular, um formulário longo assusta. Uma pergunta por vez, com
   botões grandes, é mais rápido e a barra de progresso mostra que
   está acabando. As respostas ficam em `dados` e só são enviadas
   no final.
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { cadastrarCliente, obterConfig } from "../../servicos/api.js";
import { $, $$, toast, comCarregando, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { comprimirImagem } from "../../componentes/comum/midia.js";
import { htmlCampoSenha, ligarCampoSenha, forcaSenha, TEXTO_FORCA } from "../../componentes/comum/senha.js";
import { ROTULOS } from "../../regras/rotulos.js";
import { esc, destinoSeguro } from "../../utils/seguranca.js";
import { mascararTelefone, mascararData, somenteDigitos, primeiroNome } from "../../utils/formatacao.js";
import { dataBRparaISO, hojeISO } from "../../utils/datas.js";
import { urlImagem } from "../../utils/caminhos.js";

const { cliente } = await montarLayout("conta");
if (cliente) location.replace("agendar.html");
const config = await obterConfig();
const destino = destinoSeguro(new URLSearchParams(location.search).get("voltar"), "agendar.html");
$("#pagina").classList.add("estreito");

const dados = {
  nome: "", whatsapp: "", nascimentoBR: "", senha: "", foto: "", aceiteLgpd: false, manterConectada: true,
  caracteristicas: { tamanho: "", volume: "", tipo: "", quimica: { tem: null, qual: "" } },
};

const etapas = [
  {
    sobre: "Vamos começar", titulo: "Como você <em class='ouro'>se chama?</em>",
    html: () => `
      <div class="campo"><label for="nome">Nome completo</label><input class="input" id="nome" autocomplete="name" value="${esc(dados.nome)}" placeholder="Nome e sobrenome"></div>
      <div class="campo"><label for="whatsapp">WhatsApp</label><input class="input" id="whatsapp" type="tel" inputmode="numeric" autocomplete="tel" value="${esc(dados.whatsapp)}" placeholder="(91) 99999-9999"><small>É por ele que a ${esc(primeiroNome("Alda"))} confirma seus horários.</small></div>
      <div class="campo"><label for="nasc">Data de nascimento</label><input class="input" id="nasc" inputmode="numeric" placeholder="dd/mm/aaaa" value="${esc(dados.nascimentoBR)}"><small>No mês do seu aniversário você ganha desconto 🎉</small></div>`,
    montar: () => { mascararTelefone($("#whatsapp")); mascararData($("#nasc")); },
    validar: () => {
      dados.nome = $("#nome").value.trim(); dados.whatsapp = $("#whatsapp").value; dados.nascimentoBR = $("#nasc").value;
      if (dados.nome.length < 5 || !dados.nome.includes(" ")) return "Digite seu nome e sobrenome.";
      if (somenteDigitos(dados.whatsapp).length < 10) return "Digite o WhatsApp com DDD.";
      const iso = dataBRparaISO(dados.nascimentoBR);
      if (!iso || iso > hojeISO() || iso < "1920-01-01") return "Confira a data de nascimento (dd/mm/aaaa).";
    },
  },
  {
    sobre: "Seu cabelo · 1 de 4", titulo: "Qual o <em class='ouro'>tamanho?</em>",
    html: () => opcoes("tamanho", Object.keys(ROTULOS.tamanho).map((k) => [k, ROTULOS.tamanho[k], ROTULOS.tamanhoDescricao[k]])),
    validar: () => !dados.caracteristicas.tamanho && "Escolha uma opção.",
  },
  {
    sobre: "Seu cabelo · 2 de 4", titulo: "E o <em class='ouro'>volume?</em>",
    html: () => opcoes("volume", [["pouco", "Pouco volume", "Fios finos ou ralos"], ["medio", "Volume médio", "Nem cheio, nem ralo"], ["muito", "Muito volume", "Cabelo bem cheio"]]),
    validar: () => !dados.caracteristicas.volume && "Escolha uma opção.",
  },
  {
    sobre: "Seu cabelo · 3 de 4", titulo: "Qual parece mais com o <em class='ouro'>seu?</em>",
    html: () => `<div class="opcoes-foto">${Object.keys(ROTULOS.tipo).map((k) => `
      <button type="button" class="opcao opcao-foto ${dados.caracteristicas.tipo === k ? "selecionada" : ""}" data-grupo="tipo" data-valor="${k}">
        <img src="${urlImagem(config.tiposCabelo[k])}" alt=""><span>${ROTULOS.tipo[k]}</span></button>`).join("")}</div>`,
    validar: () => !dados.caracteristicas.tipo && "Escolha uma opção.",
  },
  {
    sobre: "Seu cabelo · 4 de 4", titulo: "Tem algum procedimento <em class='ouro'>químico?</em>",
    html: () => {
      const q = dados.caracteristicas.quimica;
      return `<div class="opcoes">
          <button type="button" class="opcao ${q.tem === false ? "selecionada" : ""}" data-quimica="nao"><span class="bolinha"></span><span>Não</span></button>
          <button type="button" class="opcao ${q.tem === true ? "selecionada" : ""}" data-quimica="sim"><span class="bolinha"></span><span>Sim, atualmente<small>Progressiva, coloração, luzes…</small></span></button>
        </div>
        <div class="campo mt-2 ${q.tem ? "" : "oculto"}" id="campo-qual"><label for="qual">Qual procedimento?</label><input class="input" id="qual" value="${esc(q.qual)}" placeholder="Ex.: progressiva há 3 meses"></div>`;
    },
    montar: () => $$("[data-quimica]").forEach((b) => b.addEventListener("click", () => {
      dados.caracteristicas.quimica.tem = b.dataset.quimica === "sim";
      $$("[data-quimica]").forEach((x) => x.classList.toggle("selecionada", x === b));
      $("#campo-qual").classList.toggle("oculto", !dados.caracteristicas.quimica.tem);
      if (dados.caracteristicas.quimica.tem) $("#qual").focus();
    })),
    validar: () => {
      const q = dados.caracteristicas.quimica;
      q.qual = $("#qual").value.trim();
      if (q.tem === null) return "Escolha uma opção.";
      if (q.tem && !q.qual) return "Conte qual procedimento você fez.";
      if (!q.tem) q.qual = "";
    },
  },
  {
    sobre: "Opcional", titulo: "Uma foto do seu <em class='ouro'>cabelo</em>",
    descricao: "Ajuda a Alda a se preparar para o seu atendimento. Só ela vê essa foto.",
    html: () => dados.foto
      ? `<div class="foto-enviada vidro"><span class="ok">${icone.check}</span><div style="flex:1"><strong>Foto adicionada</strong><br><small style="color:var(--texto-3)">Só a Alda vê.</small></div>
          <label class="link-ouro texto-p" for="foto" style="cursor:pointer">Trocar</label></div>
         <button type="button" class="btn btn-texto btn-bloco mt-1" id="remover">Remover foto</button>`
      : `<label class="upload" for="foto">${icone.foto}<strong>Tirar ou escolher foto</strong><small>De preferência com o cabelo solto, de costas</small></label>`,
    extra: `<input type="file" id="foto" accept="image/*" class="sr-only">`,
    montar: () => {
      $("#foto").addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        try { dados.foto = await comprimirImagem(e.target.files[0], 900, 0.78); render(); } catch (err) { toast(err.message, "erro"); }
      });
      $("#remover")?.addEventListener("click", () => { dados.foto = ""; render(); });
    },
    textoAvancar: () => (dados.foto ? "Continuar" : "Pular"),
  },
  {
    sobre: "Último passo", titulo: "Crie sua <em class='ouro'>senha</em>",
    descricao: "Uma senha sua, fácil de lembrar.",
    html: () => `
      ${htmlCampoSenha("senha", "Senha")}
      <div class="forca" aria-hidden="true">${"<span></span>".repeat(4)}</div>
      <small id="forca-texto" style="color:var(--texto-3)">Mínimo de 6 caracteres. Não use seu telefone nem sua data de nascimento.</small>
      <label class="check mt-3"><input type="checkbox" id="manter" ${dados.manterConectada ? "checked" : ""}><span><strong>Manter conectada neste celular</strong><br><small style="color:var(--texto-3)">Você não precisa entrar de novo toda vez.</small></span></label>
      <label class="check mt-2"><input type="checkbox" id="lgpd" ${dados.aceiteLgpd ? "checked" : ""}><span style="font-size:13px;color:var(--texto-2)">Autorizo o Salão das Estrelas a guardar meus dados e a foto do meu cabelo para realizar meus atendimentos. Posso pedir a exclusão quando quiser.</span></label>`,
    montar: () => {
      ligarCampoSenha($("#pagina"));
      $("#senha").addEventListener("input", (e) => {
        const f = forcaSenha(e.target.value);
        $$(".forca span").forEach((s, i) => s.classList.toggle("on", i < f));
        $("#forca-texto").textContent = TEXTO_FORCA[f] || "Mínimo de 6 caracteres.";
      });
    },
    validar: () => {
      dados.senha = $("#senha").value; dados.aceiteLgpd = $("#lgpd").checked; dados.manterConectada = $("#manter").checked;
      if (dados.senha.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
      if (!dados.aceiteLgpd) return "Marque a autorização para concluir.";
    },
    textoAvancar: () => "Concluir cadastro",
  },
];

let atual = 0;

function opcoes(grupo, lista) {
  return `<div class="opcoes">${lista.map(([valor, rotulo, desc]) => `
    <button type="button" class="opcao ${dados.caracteristicas[grupo] === valor ? "selecionada" : ""}" data-grupo="${grupo}" data-valor="${valor}">
      <span class="bolinha"></span><span>${rotulo}${desc ? `<small>${desc}</small>` : ""}</span></button>`).join("")}</div>`;
}

function render() {
  const e = etapas[atual];
  $("#pagina").innerHTML = `
    <div class="cabecalho-passos">
      ${atual > 0 ? `<button class="voltar" id="voltar" aria-label="Voltar">${icone.voltar}</button>` : `<a class="voltar" href="entrar.html" aria-label="Voltar">${icone.voltar}</a>`}
      <div class="passos">${etapas.map((_, i) => `<span class="${i <= atual ? "feito" : ""}"></span>`).join("")}</div>
      <span class="passos-num">${atual + 1} de ${etapas.length}</span>
    </div>
    <section class="titulo-etapa">
      <p class="sobretitulo">${e.sobre}</p>
      <h1>${e.titulo}</h1>
      ${e.descricao ? `<p>${e.descricao}</p>` : ""}
    </section>
    <form id="form" class="mt-3" novalidate>
      ${e.html()}
      ${e.extra || ""}
      <button type="submit" class="btn btn-ouro btn-bloco mt-3" id="avancar">${e.textoAvancar?.() || "Continuar"}</button>
      ${atual === 0 ? `<p class="mt-2 texto-p" style="text-align:center;color:var(--texto-3)">Já tem cadastro? <a class="link-ouro" href="entrar.html">Entrar</a></p>` : ""}
    </form>`;

  // Escolher uma opção já avança sozinho
  $$("[data-grupo]").forEach((b) => b.addEventListener("click", () => {
    dados.caracteristicas[b.dataset.grupo] = b.dataset.valor;
    $$(`[data-grupo="${b.dataset.grupo}"]`).forEach((x) => x.classList.toggle("selecionada", x === b));
    setTimeout(avancar, 220);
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
  const envio = { ...dados, nascimento: dataBRparaISO(dados.nascimentoBR) };
  const r = await comCarregando($("#avancar"), () => cadastrarCliente(envio));
  if (r === FALHA) return;
  toast(`Bem-vinda, ${primeiroNome(r.nome)}! ✨`, "sucesso");
  setTimeout(() => (location.href = destino), 700);
}

render();
