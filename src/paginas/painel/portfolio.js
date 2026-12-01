/* =====================================================================
   PORTFÓLIO (painel) — fotos dos trabalhos que as clientes veem
   ===================================================================== */

import { montarPainel } from "../../componentes/painel/layout.js";
import * as api from "../../servicos/api.js";
import { $, $$, abrirModal, comCarregando, confirmar, toast, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { comprimirImagem } from "../../componentes/comum/midia.js";
import { esc } from "../../utils/seguranca.js";
import { urlImagem } from "../../utils/caminhos.js";

await montarPainel("portfolio");

async function render() {
  const [itens, servicos] = await Promise.all([api.listarPortfolio(), api.listarServicos()]);
  $("#pagina").innerHTML = `
    <div class="cabecalho">
      <div><p class="sobretitulo">Vitrine</p><h1>Portfólio</h1><p class="sub">${itens.length} foto(s) · aparecem na galeria das clientes</p></div>
      <button class="btn btn-escuro" id="nova">${icone.mais} Adicionar foto</button>
    </div>
    <div class="miniaturas">
      ${itens.map((p) => `<div class="miniatura">
        <img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" loading="lazy">
        <button class="apagar" data-excluir="${p.id}" aria-label="Excluir ${esc(p.titulo)}">${icone.lixo}</button>
        <span class="legenda-foto">${esc(p.titulo)}${p.servico ? ` · ${esc(p.servico)}` : ""}</span>
      </div>`).join("") || `<div class="vazio">Nenhuma foto ainda.</div>`}
    </div>`;

  $$("[data-excluir]").forEach((b) => b.onclick = async () => {
    if (!(await confirmar("Excluir esta foto do portfólio?", { botao: "Excluir", perigo: true }))) return;
    await api.excluirItemPortfolio(Number(b.dataset.excluir)); render();
  });
  $("#nova").onclick = () => {
    let imagem = "";
    abrirModal({
      titulo: "Adicionar ao portfólio",
      html: `
        <div id="img-box"><label class="upload-p" for="arq">${icone.foto} Escolher foto</label></div>
        <input type="file" id="arq" accept="image/*" class="sr-only">
        <div class="campo"><label for="tit">Título</label><input class="input" id="tit" placeholder="Ex.: Morena iluminada"></div>
        <div class="campo"><label for="serv">Serviço</label><select class="select" id="serv"><option value="">—</option>
          ${servicos.map((s) => `<option value="${s.id}">${esc(s.nome)}</option>`).join("")}</select>
          <small>A cliente que gostar da foto pode agendar esse serviço direto.</small></div>
        <p class="texto-p suave">📸 Peça autorização da cliente antes de publicar fotos em que ela apareça.</p>
        <div class="modal-acoes"><button class="btn btn-escuro" data-ok>Publicar</button></div>`,
      aoAbrir: (el, fechar) => {
        $("#arq", el).addEventListener("change", async (e) => {
          if (!e.target.files[0]) return;
          try {
            imagem = await comprimirImagem(e.target.files[0], 1080, 0.82);
            $("#img-box", el).innerHTML = `<img class="preview-upload" src="${imagem}" alt=""><label class="upload-p" for="arq">Trocar foto</label>`;
          } catch (err) { toast(err.message, "erro"); }
        });
        $("[data-ok]", el).addEventListener("click", async (e) => {
          const r = await comCarregando(e.currentTarget, () => api.salvarItemPortfolio({
            imagem, titulo: $("#tit", el).value.trim(), servicoId: Number($("#serv", el).value) || null,
          }));
          if (r === FALHA) return;
          fechar(); toast("Foto publicada!", "sucesso"); render();
        });
      },
    });
  };
}
render();
