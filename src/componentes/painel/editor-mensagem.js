/* =====================================================================
   EDITOR-MENSAGEM.JS — editor de mensagens com etiquetas douradas
   ---------------------------------------------------------------------
   O texto é um <div contenteditable>. Cada dado da cliente aparece
   como uma etiqueta que não dá para quebrar sem querer
   (contenteditable="false"). Ao salvar, convertemos de volta para o
   formato do banco: "Olá, {nome}!".
   ===================================================================== */
import { VARIAVEIS } from "../../regras/mensagens.js";
import { esc } from "../../utils/seguranca.js";

const etiqueta = (chave) => `<span class="etiqueta-var" contenteditable="false" data-var="${chave}">${esc(VARIAVEIS[chave] || chave)}</span>`;

/** "Olá, {nome}!" → HTML com etiquetas */
export function textoParaHtml(texto) {
  return esc(texto).replace(/\{(\w+)\}/g, (m, k) => (VARIAVEIS[k] ? etiqueta(k) : m)).replace(/\n/g, "<br>");
}

/** HTML do editor → "Olá, {nome}!" */
export function htmlParaTexto(el) {
  let saida = "";
  const percorrer = (no) => no.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) saida += n.textContent;
    else if (n.dataset?.var) saida += `{${n.dataset.var}}`;
    else if (n.nodeName === "BR") saida += "\n";
    else { if (n.nodeName === "DIV" && saida && !saida.endsWith("\n")) saida += "\n"; percorrer(n); }
  });
  percorrer(el);
  return saida.replace(/ /g, " ").trim();
}

/** Liga o editor: guarda a posição do cursor para inserir etiquetas */
export function criarEditor(el, { aoMudar } = {}) {
  let ultimoRange = null;
  const guardar = () => {
    const sel = getSelection();
    if (sel.rangeCount && el.contains(sel.anchorNode)) ultimoRange = sel.getRangeAt(0).cloneRange();
  };
  el.addEventListener("keyup", guardar);
  el.addEventListener("mouseup", guardar);
  el.addEventListener("input", () => { guardar(); aoMudar?.(); });
  // colar sempre como texto simples (evita trazer formatação de outro lugar)
  el.addEventListener("paste", (e) => {
    e.preventDefault();
    document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
  });

  return {
    definir(texto) { el.innerHTML = textoParaHtml(texto); ultimoRange = null; aoMudar?.(); },
    texto: () => htmlParaTexto(el),
    inserir(chave) {
      const span = document.createElement("span");
      span.innerHTML = etiqueta(chave);
      const no = span.firstChild;
      const espaco = document.createTextNode(" ");
      const antes = (r) => { // caractere logo antes do cursor (para não grudar a etiqueta na palavra)
        const n = r.startContainer;
        return n.nodeType === Node.TEXT_NODE ? n.textContent.slice(0, r.startOffset).slice(-1) : "";
      };
      if (ultimoRange && el.contains(ultimoRange.startContainer)) {
        ultimoRange.deleteContents();
        const c = antes(ultimoRange);
        ultimoRange.insertNode(espaco);
        ultimoRange.insertNode(no);
        if (c && !/\s/.test(c)) no.before(document.createTextNode(" "));
      } else {
        if (el.textContent && !/\s$/.test(el.textContent)) el.append(document.createTextNode(" "));
        el.append(no, espaco);
      }
      // coloca o cursor depois da etiqueta
      const r = document.createRange();
      r.setStartAfter(espaco); r.collapse(true);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      ultimoRange = r.cloneRange();
      el.focus();
      aoMudar?.();
    },
  };
}
