/* =====================================================================
   MENSAGENS DO WHATSAPP — editor sem "{nome}" para a dona
   Escolhe o tipo → escolhe um estilo pronto → ajusta o texto →
   vê a prévia no balão do WhatsApp → salva.
   ===================================================================== */
import { montarPainel } from "../../componentes/painel/layout.js";
import { obterConfig, salvarConfig } from "../../servicos/api.js";
import { criarEditor } from "../../componentes/painel/editor-mensagem.js";
import { $, $$, toast, comCarregando, confirmar, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { MODELOS_MENSAGEM, ESTILOS, VARIAVEIS, EXEMPLO, preencherMensagem } from "../../regras/mensagens.js";
import { MENSAGENS_PADRAO } from "../../prototipo/dados-ficticios.js";
import { esc } from "../../utils/seguranca.js";

await montarPainel("mensagens");
const config = await obterConfig();
const mensagens = { ...MENSAGENS_PADRAO, ...config.mensagens };
let tipo = "confirmacao";
let alterado = false;

$("#pagina").innerHTML = `
  <div class="cabecalho">
    <div><p class="sobretitulo">Ajustes</p><h1>Mensagens <em class="ouro-esc">do WhatsApp</em></h1>
    <p class="sub">Escolha um modelo, ajuste do seu jeito e veja como a cliente vai receber.</p></div>
  </div>
  <div class="layout-mensagens">
    <div class="tipos-msg" role="tablist" aria-label="Tipo de mensagem">
      ${Object.entries(MODELOS_MENSAGEM).map(([k, m]) => `<button class="tipo-msg" role="tab" data-tipo="${k}"><span>${m.titulo}</span><small>${m.quando}</small></button>`).join("")}
    </div>
    <section class="bloco">
      <h2 id="titulo-tipo" style="font-size:24px"></h2>
      <p class="suave texto-p mt-1 mb-2" id="quando-tipo"></p>
      <p class="sobretitulo mb-1">Estilo da mensagem</p>
      <div class="estilos-msg mb-2">${ESTILOS.map((e) => `<button type="button" data-estilo="${e.id}">${e.nome}</button>`).join("")}</div>
      <p class="sobretitulo mb-1">Texto</p>
      <div class="editor-msg" id="editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto da mensagem"></div>
      <p class="sobretitulo mt-2 mb-1">Toque para inserir no texto</p>
      <div class="inserir-var" id="vars"></div>
      <div class="flex-entre flex-wrap mt-3">
        <button class="btn btn-texto" id="original">Voltar ao texto original</button>
        <button class="btn btn-escuro" id="salvar">${icone.check} Salvar mensagem</button>
      </div>
    </section>
    <div class="pilha">
      <div class="celular-previa">
        <div class="whats">
          <div class="whats-topo"><span class="avatar">AB</span><div><strong>Ana Beatriz</strong><br><small style="opacity:.8">prévia com cliente de exemplo</small></div></div>
          <div class="whats-corpo"><div class="balao"><span id="previa"></span><div class="hora-msg">19:42 ✓✓</div></div></div>
        </div>
      </div>
      <p class="texto-p suave">As etiquetas douradas viram os dados de cada cliente na hora de enviar.</p>
    </div>
  </div>`;

const editor = criarEditor($("#editor"), { aoMudar: () => { alterado = true; atualizarPrevia(); marcarEstilo(); } });

function atualizarPrevia() {
  $("#previa").textContent = preencherMensagem(editor.texto(), EXEMPLO);
}
function marcarEstilo() {
  const atual = editor.texto();
  $$("[data-estilo]").forEach((b) => b.classList.toggle("ativo", MODELOS_MENSAGEM[tipo].estilos[b.dataset.estilo] === atual));
}

function abrirTipo(novo) {
  tipo = novo;
  const m = MODELOS_MENSAGEM[tipo];
  $$("[data-tipo]").forEach((b) => { b.classList.toggle("ativo", b.dataset.tipo === tipo); b.setAttribute("aria-selected", b.dataset.tipo === tipo); });
  $("#titulo-tipo").textContent = m.titulo;
  $("#quando-tipo").textContent = `Enviada ${m.quando}.`;
  $("#vars").innerHTML = m.variaveis.map((v) => `<button type="button" data-var="${v}">+ ${esc(VARIAVEIS[v])}</button>`).join("");
  $$("#vars [data-var]").forEach((b) => b.addEventListener("mousedown", (e) => e.preventDefault())); // não tira o foco do editor
  $$("#vars [data-var]").forEach((b) => b.addEventListener("click", () => editor.inserir(b.dataset.var)));
  editor.definir(mensagens[tipo]);
  alterado = false;
}

$$("[data-tipo]").forEach((b) => b.addEventListener("click", async () => {
  if (b.dataset.tipo === tipo) return;
  if (alterado && !(await confirmar("Você tem alterações não salvas nesta mensagem. Trocar mesmo assim?", { botao: "Trocar" }))) return;
  abrirTipo(b.dataset.tipo);
}));
$$("[data-estilo]").forEach((b) => b.addEventListener("click", () => { editor.definir(MODELOS_MENSAGEM[tipo].estilos[b.dataset.estilo]); alterado = true; }));
$("#original").addEventListener("click", () => { editor.definir(MENSAGENS_PADRAO[tipo]); alterado = true; });
$("#salvar").addEventListener("click", async (e) => {
  const texto = editor.texto();
  if (!texto) return toast("A mensagem não pode ficar vazia.", "erro");
  mensagens[tipo] = texto;
  const r = await comCarregando(e.currentTarget, () => salvarConfig({ mensagens: { ...mensagens } }));
  if (r === FALHA) return;
  alterado = false;
  toast("Mensagem salva!", "sucesso");
});

abrirTipo(tipo);
