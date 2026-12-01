/* =====================================================================
   CARROSSEL — artes que aparecem no topo da página das clientes
   ---------------------------------------------------------------------
   A dona cria a arte (no Canva, por exemplo) no tamanho 1080 × 1350
   e sobe aqui. Cada slide pode:
   - levar direto ao agendamento de um serviço ou combo;
   - aparecer para todas ou SÓ para aniversariantes do mês;
   - ter data de início e fim (sai do ar sozinho).
   ===================================================================== */

import { montarPainel } from "../layout-painel.js";
import * as api from "../api.js";
import { $, $$, esc, icone, abrirModal, comCarregando, confirmar, toast, comprimirImagem, urlImagem, FALHA } from "../ui.js";
import { dataBR } from "../datas.js";
import { vigente } from "../regras.js";

await montarPainel("carrossel");
let servicos = [], combos = [];

async function render() {
  const [slides] = await Promise.all([api.listarCarrossel()]);
  [servicos, combos] = await Promise.all([api.listarServicos({ somenteAtivos: true }), api.listarCombos()]);
  const nomeLink = (l) => l?.tipo === "servico" ? `Agendar: ${servicos.find((s) => s.id === l.id)?.nome || "?"}`
    : l?.tipo === "combo" ? `Agendar: ${combos.find((c) => c.id === l.id)?.nome || "?"}` : "Só imagem (sem link)";

  $("#pagina").innerHTML = `
    <div class="pagina-cabecalho">
      <div><h1>Carrossel</h1><p>A vitrine da página inicial das clientes</p></div>
      <div class="flex flex-wrap">
        <a class="btn btn-contorno btn-p" href="../index.html" target="_blank">Ver como a cliente vê</a>
        <button class="btn btn-preto" id="novo">${icone.mais} Novo slide</button>
      </div>
    </div>
    <div class="info-box">📐 Crie as artes no tamanho <strong>1080 × 1350 px</strong> (post vertical do Instagram). Os slides aparecem na ordem abaixo.</div>
    <div style="display:grid;gap:10px">
      ${slides.length ? slides.map((s, i) => `
        <article class="slide-p ${vigente(s) ? "" : "inativo"}">
          <img src="${urlImagem(s.imagem)}" alt="">
          <div style="display:grid;gap:4px">
            <div class="flex-entre"><strong>${esc(s.titulo || "Sem título")}</strong>
              ${vigente(s) ? `<span class="badge badge-concluido">No ar</span>` : s.ativo ? `<span class="badge badge-neutro">Fora da validade</span>` : `<span class="badge badge-cancelado">Desativado</span>`}</div>
            <small class="texto-suave">${esc(nomeLink(s.link))}</small>
            <small class="texto-suave">${s.publico === "aniversariantes" ? "🎉 Só aniversariantes do mês" : "Todas as clientes"} · ${s.inicio || s.fim ? `${s.inicio ? dataBR(s.inicio) : "…"} até ${s.fim ? dataBR(s.fim) : "sem fim"}` : "sem prazo"}</small>
            <div class="flex flex-wrap mt-1">
              <button class="icone-btn" data-mover="${s.id}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir" style="transform:rotate(-90deg)">${icone.seta}</button>
              <button class="icone-btn" data-mover="${s.id}" data-dir="1" ${i === slides.length - 1 ? "disabled" : ""} aria-label="Descer" style="transform:rotate(90deg)">${icone.seta}</button>
              <button class="btn btn-contorno btn-p" data-editar="${s.id}">${icone.editar} Editar</button>
              <button class="icone-btn" data-excluir="${s.id}" aria-label="Excluir">${icone.lixo}</button>
            </div>
          </div>
        </article>`).join("") : `<div class="vazio">Nenhum slide. Adicione a primeira arte!</div>`}
    </div>`;

  $("#novo").onclick = () => formSlide();
  $$("[data-editar]").forEach((b) => b.onclick = () => formSlide(slides.find((s) => s.id === Number(b.dataset.editar))));
  $$("[data-mover]").forEach((b) => b.onclick = async () => { await api.moverSlide(Number(b.dataset.mover), Number(b.dataset.dir)); render(); });
  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir este slide?", { botao: "Excluir", perigo: true }))) return;
    await api.excluirSlide(Number(b.dataset.excluir)); render();
  });
}

function formSlide(s = null) {
  let imagem = s?.imagem || "";
  const valorLink = s?.link?.tipo && s.link.tipo !== "nenhum" ? `${s.link.tipo}:${s.link.id}` : "nenhum";
  abrirModal({
    titulo: s ? "Editar slide" : "Novo slide",
    html: `
      <div id="img-box"></div>
      <input type="file" id="arquivo" accept="image/*" class="sr-only">
      <div class="campo"><label for="titulo">Título (só para você e para leitores de tela)</label><input class="input" id="titulo" value="${esc(s?.titulo)}" placeholder="Ex.: Promoção de dezembro"></div>
      <div class="campo"><label for="link">Ao tocar na arte…</label><select class="select" id="link">
        <option value="nenhum">Não faz nada (só imagem)</option>
        <optgroup label="Abrir agendamento do combo">${combos.map((c) => `<option value="combo:${c.id}" ${valorLink === `combo:${c.id}` ? "selected" : ""}>${esc(c.nome)}</option>`).join("")}</optgroup>
        <optgroup label="Abrir agendamento do serviço">${servicos.map((x) => `<option value="servico:${x.id}" ${valorLink === `servico:${x.id}` ? "selected" : ""}>${esc(x.nome)}</option>`).join("")}</optgroup>
      </select></div>
      <div class="campo"><label for="publico">Quem vê</label><select class="select" id="publico">
        <option value="todas">Todas as clientes</option>
        <option value="aniversariantes" ${s?.publico === "aniversariantes" ? "selected" : ""}>Só aniversariantes do mês</option></select></div>
      <div class="linha-campos">
        <div class="campo"><label for="ini">Mostrar a partir de</label><input class="input" type="date" id="ini" value="${s?.inicio || ""}"></div>
        <div class="campo"><label for="fim">Até</label><input class="input" type="date" id="fim" value="${s?.fim || ""}"></div>
      </div>
      <label class="switch"><input type="checkbox" id="ativo" ${s?.ativo !== false ? "checked" : ""}><span class="trilho"></span>Ativo</label>
      <div class="modal-acoes"><button class="btn btn-preto" data-ok>Salvar slide</button></div>`,
    aoAbrir: (el, fechar) => {
      const desenhar = () => {
        $("#img-box", el).innerHTML = `${imagem ? `<img class="preview-upload" src="${urlImagem(imagem)}" alt="">` : ""}
          <label class="upload-p" for="arquivo">${icone.imagem} ${imagem ? "Trocar arte" : "Escolher arte (1080 × 1350)"}</label>`;
      };
      desenhar();
      $("#arquivo", el).addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        try { imagem = await comprimirImagem(e.target.files[0], 1350, 0.85); desenhar(); } catch (err) { toast(err.message, "erro"); }
      });
      $("[data-ok]", el).addEventListener("click", async (e) => {
        const [tipo, id] = $("#link", el).value.split(":");
        const r = await comCarregando(e.currentTarget, () => api.salvarSlide({
          ...(s ? { id: s.id } : {}),
          imagem, titulo: $("#titulo", el).value.trim(),
          link: { tipo, id: id ? Number(id) : null }, publico: $("#publico", el).value,
          inicio: $("#ini", el).value, fim: $("#fim", el).value, ativo: $("#ativo", el).checked,
        }));
        if (r === FALHA) return;
        fechar(); toast("Slide salvo.", "sucesso"); render();
      });
    },
  });
}

render();
