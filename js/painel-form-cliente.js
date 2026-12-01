/* =====================================================================
   PAINEL-FORM-CLIENTE.JS — Formulário de cliente usado pela dona
   (nova cliente na lista e "editar ficha" na ficha da cliente)
   ===================================================================== */

import { salvarCliente } from "./api.js";
import { abrirModal, esc, mascararTelefone, telefone, comprimirImagem, comCarregando, toast, urlImagem, icone, FALHA, $, $$ } from "./ui.js";
import { ROTULOS } from "./regras.js";
import { hojeISO } from "./datas.js";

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
      <div class="linha-campos">
        <div class="campo"><label for="c-whats">WhatsApp *</label><input class="input" id="c-whats" type="tel" value="${esc(telefone(cliente?.whatsapp))}"></div>
        <div class="campo"><label for="c-nasc">Nascimento *</label><input class="input" id="c-nasc" type="date" max="${hojeISO()}" value="${esc(cliente?.nascimento)}"></div>
      </div>
      ${grupo("tamanho", "Tamanho")}${grupo("volume", "Volume")}${grupo("tipo", "Tipo de cabelo")}
      <div class="mb-2">
        <label class="switch"><input type="checkbox" id="c-quim" ${c.quimica.tem ? "checked" : ""}><span class="trilho"></span>Tem procedimento químico atualmente</label>
        <input class="input mt-1 ${c.quimica.tem ? "" : "oculto"}" id="c-quim-qual" placeholder="Qual? Ex.: progressiva" value="${esc(c.quimica.qual)}">
      </div>
      <div class="rotulo mb-1">Foto do cabelo (opcional)</div>
      <div id="c-foto-box"></div>
      <input type="file" id="c-foto" accept="image/*" class="sr-only">
      <div class="campo"><label for="c-obs">Observações (só você vê)</label><textarea class="textarea" id="c-obs" placeholder="Alergias, preferências…">${esc(cliente?.observacoes)}</textarea></div>
      <div class="modal-acoes"><button class="btn btn-preto" data-salvar>Salvar</button></div>`,
    aoAbrir: (el, fechar) => {
      mascararTelefone($("#c-whats", el));
      const desenharFoto = () => {
        $("#c-foto-box", el).innerHTML = `${foto ? `<img class="preview-upload" src="${urlImagem(foto)}" alt="">` : ""}
          <label class="upload-p" for="c-foto">${icone.foto} ${foto ? "Trocar foto" : "Adicionar foto"}</label>`;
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
          nome: $("#c-nome", el).value.trim(), whatsapp: $("#c-whats", el).value, nascimento: $("#c-nasc", el).value,
          caracteristicas: c, foto, observacoes: $("#c-obs", el).value.trim(),
        };
        const r = await comCarregando(ev.currentTarget, () => salvarCliente(dados));
        if (r === FALHA) return;
        fechar();
        if (r.senhaTemporaria) {
          abrirModal({
            titulo: "Cliente cadastrada!",
            html: `<p>Senha temporária para ela entrar no site:</p>
              <p style="font-size:1.6rem;font-weight:700;letter-spacing:.15em;text-align:center">${esc(r.senhaTemporaria)}</p>
              <p class="texto-suave texto-p">Envie pelo WhatsApp junto com o link do site. No login ela usa o número de WhatsApp e esta senha.</p>`,
          });
        } else toast("Ficha salva.", "sucesso");
        aoSalvar?.();
      });
    },
  });
}
