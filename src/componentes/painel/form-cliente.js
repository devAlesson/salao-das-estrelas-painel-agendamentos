/* =====================================================================
   PAINEL-FORM-CLIENTE.JS — Formulário de cliente usado pela dona
   (nova cliente na lista e "editar ficha" na ficha da cliente)
   ===================================================================== */

import { salvarCliente, gerarLinkSenha, obterConfig } from "../../servicos/api.js";
import { abrirModal, comCarregando, toast, FALHA, $, $$ } from "../comum/dialogos.js";
import { icone } from "../comum/icones.js";
import { comprimirImagem, linkWhatsApp } from "../comum/midia.js";
import { preencherMensagem } from "../../regras/mensagens.js";
import { ROTULOS } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { mascararTelefone, mascararData, telefone, primeiroNome } from "../../utils/formatacao.js";
import { dataBR, dataBRparaISO } from "../../utils/datas.js";
import { urlImagem } from "../../utils/caminhos.js";

/** Gera o link para a cliente criar a senha e mostra o botão do WhatsApp */
export async function enviarLinkSenha({ pedidoId = null, clienteId = null, titulo = "Link de senha pronto" }) {
  const [{ link, cliente }, cfg] = await Promise.all([gerarLinkSenha({ pedidoId, clienteId }), obterConfig()]);
  const texto = preencherMensagem(cfg.mensagens.linkSenha, { nome: primeiroNome(cliente.nome), link });
  abrirModal({
    titulo,
    html: `<p class="mb-2">Envie para <strong>${esc(cliente.nome)}</strong>. Ela abre o link e cria a própria senha.</p>
      <div class="caixa-info mb-2" style="word-break:break-all;font-size:12.5px">${esc(link)}</div>
      <p class="suave texto-p mb-2">O link vale por 24 horas e funciona uma vez só.</p>
      <a class="btn btn-whatsapp btn-bloco" target="_blank" rel="noopener" href="${linkWhatsApp(cliente.whatsapp, texto)}">${icone.whatsapp} Enviar pelo WhatsApp</a>`,
  });
}

export function abrirFormCliente(cliente = null, { aoSalvar } = {}) {
  const c = structuredClone(cliente?.caracteristicas || { tamanho: "", volume: "", tipo: "", quimica: { tem: false, qual: "" } });
  let foto = cliente?.foto || "";
  const grupo = (chave, titulo) => `
    <div class="mb-2"><div class="rotulo mb-1">${titulo} *</div><div class="grupo-opcoes">
      ${Object.entries(ROTULOS[chave]).map(([k, v]) => `<button type="button" class="op ${c[chave] === k ? "sel" : ""}" data-g="${chave}" data-v="${k}">${v}</button>`).join("")}
    </div></div>`;

  abrirModal({
    titulo: cliente ? "Editar ficha" : "Nova cliente",
    largo: true,
    html: `
      <div class="campo"><label for="c-nome">Nome completo *</label><input class="input" id="c-nome" value="${esc(cliente?.nome)}"></div>
      <div class="grade-campos">
        <div class="campo"><label for="c-whats">WhatsApp *</label><input class="input" id="c-whats" type="tel" value="${esc(telefone(cliente?.whatsapp))}"></div>
        <div class="campo"><label for="c-nasc">Nascimento *</label><input class="input" id="c-nasc" inputmode="numeric" placeholder="dd/mm/aaaa" value="${cliente?.nascimento ? dataBR(cliente.nascimento) : ""}"></div>
      </div>
      ${grupo("tamanho", "Tamanho")}${grupo("volume", "Volume")}${grupo("tipo", "Tipo de cabelo")}
      <div class="mb-2">
        <label class="switch"><input type="checkbox" id="c-quim" ${c.quimica.tem ? "checked" : ""}><span class="trilho"></span>Tem procedimento químico atualmente</label>
        <input class="input mt-1 ${c.quimica.tem ? "" : "oculto"}" id="c-quim-qual" placeholder="Qual? Ex.: progressiva" value="${esc(c.quimica.qual)}">
      </div>
      <div class="rotulo mb-1">Foto do cabelo (opcional, só você vê)</div>
      <div id="c-foto-box"></div>
      <input type="file" id="c-foto" accept="image/*" class="sr-only">
      <div class="campo"><label for="c-obs">Observações (só você vê)</label><textarea class="textarea" id="c-obs" placeholder="Alergias, preferências…">${esc(cliente?.observacoes)}</textarea></div>
      <div class="modal-acoes"><button class="btn btn-escuro btn-bloco" data-salvar>Salvar</button></div>`,
    aoAbrir: (el, fechar) => {
      mascararTelefone($("#c-whats", el));
      mascararData($("#c-nasc", el));
      const desenharFoto = () => {
        $("#c-foto-box", el).innerHTML = foto
          ? `<div class="foto-cabelo mb-2"><img src="${urlImagem(foto)}" alt=""><span style="flex:1"><strong>Foto adicionada</strong></span><label class="btn btn-contorno btn-p" for="c-foto">Trocar</label></div>`
          : `<label class="upload-p" for="c-foto">${icone.foto} Adicionar foto</label>`;
      };
      desenharFoto();
      $("#c-foto", el).addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        try { foto = await comprimirImagem(e.target.files[0], 900, 0.78); desenharFoto(); } catch (err) { toast(err.message, "erro"); }
      });
      $$("[data-g]", el).forEach((b) => b.addEventListener("click", () => {
        c[b.dataset.g] = b.dataset.v;
        $$(`[data-g="${b.dataset.g}"]`, el).forEach((x) => x.classList.toggle("sel", x === b));
      }));
      $("#c-quim", el).addEventListener("change", (e) => $("#c-quim-qual", el).classList.toggle("oculto", !e.target.checked));
      $("[data-salvar]", el).addEventListener("click", async (ev) => {
        c.quimica = { tem: $("#c-quim", el).checked, qual: $("#c-quim", el).checked ? $("#c-quim-qual", el).value.trim() : "" };
        const dados = {
          ...(cliente || {}),
          nome: $("#c-nome", el).value.trim(), whatsapp: $("#c-whats", el).value, nascimento: dataBRparaISO($("#c-nasc", el).value),
          caracteristicas: c, foto, observacoes: $("#c-obs", el).value.trim(),
        };
        const r = await comCarregando(ev.currentTarget, () => salvarCliente(dados));
        if (r === FALHA) return;
        fechar();
        if (r.nova) {
          abrirModal({
            titulo: "Cliente cadastrada!",
            html: `<p class="mb-2">Quer enviar para ${esc(primeiroNome(dados.nome))} o link para ela criar a senha e acessar o site?</p>
              <div class="modal-acoes"><button class="btn btn-texto" data-depois>Depois</button><button class="btn btn-whatsapp" data-link>${icone.whatsapp} Gerar link</button></div>`,
            aoAbrir: (e2, f2) => {
              $("[data-depois]", e2).onclick = f2;
              $("[data-link]", e2).onclick = () => { f2(); enviarLinkSenha({ clienteId: r.id, titulo: "Link de acesso" }); };
            },
          });
        } else toast("Ficha salva.", "sucesso");
        aoSalvar?.();
      });
    },
  });
}
