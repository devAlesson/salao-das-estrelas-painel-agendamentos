/* =====================================================================
   CRIAR NOVA SENHA (cliente) — aberta pelo link que a dona enviou
   O link traz um código (?t=...). O sistema confere se ele existe,
   se não venceu (24h) e se ainda não foi usado.
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { validarLinkSenha, redefinirSenha } from "../../servicos/api.js";
import { $, $$, comCarregando, FALHA, toast } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { htmlCampoSenha, ligarCampoSenha, forcaSenha, TEXTO_FORCA } from "../../componentes/comum/senha.js";
import { esc } from "../../utils/seguranca.js";
import { telefone, primeiroNome, somenteDigitos } from "../../utils/formatacao.js";
import { urlImagem } from "../../utils/caminhos.js";

await montarLayout("conta");
$("#pagina").classList.add("estreito");
const token = new URLSearchParams(location.search).get("t") || "";

let info;
try { info = await validarLinkSenha(token); }
catch (e) {
  $("#pagina").innerHTML = `
    <section class="titulo-etapa" style="text-align:center;padding-top:56px">
      <span class="icone-redondo">${icone.cadeado}</span>
      <h1 class="mt-3">Link <em class="ouro">inválido</em></h1>
      <p>${esc(e.message)}</p>
      <a class="btn btn-ouro btn-bloco mt-3" href="esqueci-senha.html">Pedir um novo link</a>
    </section>`;
}

if (info) {
  const horas = Math.max(1, Math.round((info.expiraEm - Date.now()) / 3600000));
  $("#pagina").innerHTML = `
    <section class="titulo-etapa" style="text-align:center;padding-top:36px">
      <img src="${urlImagem("img/emblema.png")}" alt="" style="width:52px;margin:0 auto">
      <h1 class="mt-2">Crie sua <em class="ouro">nova senha</em></h1>
      <p>${esc(primeiroNome(info.nome))} · ${telefone(info.whatsapp)}</p>
    </section>
    <form id="form" class="mt-3" novalidate>
      ${htmlCampoSenha("senha", "Nova senha")}
      <div class="forca" aria-hidden="true">${"<span></span>".repeat(4)}</div>
      <small id="forca-texto" style="color:var(--texto-3)">&nbsp;</small>
      <ul class="regras-senha">
        <li id="r1">${icone.check} Pelo menos 6 caracteres</li>
        <li id="r2">${icone.check} Diferente do seu telefone e da sua data de nascimento</li>
      </ul>
      <label class="check vidro mt-3" style="padding:14px 16px"><input type="checkbox" id="manter" checked><span><strong>Manter conectada neste celular</strong><br><small style="color:var(--texto-3)">Você não precisa entrar de novo toda vez.</small></span></label>
      <button class="btn btn-ouro btn-bloco mt-3" type="submit">Salvar e entrar</button>
      <p class="texto-p mt-2" style="text-align:center;color:var(--texto-4)">Este link expira em ${horas} hora${horas > 1 ? "s" : ""} e só pode ser usado uma vez.</p>
    </form>`;

  ligarCampoSenha($("#form"));
  $("#senha").addEventListener("input", (e) => {
    const s = e.target.value, f = forcaSenha(s);
    $$(".forca span").forEach((x, i) => x.classList.toggle("on", i < f));
    $("#forca-texto").textContent = TEXTO_FORCA[f] || " ";
    $("#r1").classList.toggle("ok", s.length >= 6);
    $("#r2").classList.toggle("ok", s.length >= 6 && !somenteDigitos(info.whatsapp).includes(s));
  });
  $("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const r = await comCarregando(e.submitter, () => redefinirSenha(token, $("#senha").value, $("#manter").checked));
    if (r === FALHA) return;
    toast("Senha criada! Bem-vinda de volta ✨", "sucesso");
    setTimeout(() => (location.href = "inicio.html"), 800);
  });
}
