/* =====================================================================
   ENTRAR (cliente) — login com WhatsApp + senha
   "Esqueci a senha": como o WhatsApp da dona é pessoal (sem envio
   automático), a cliente pede à dona, que gera uma senha temporária
   no painel. Simples e sem custo.
   ===================================================================== */

import { montarLayout } from "../layout-cliente.js";
import { entrarCliente } from "../api.js";
import { $, mascararTelefone, comCarregando, linkWhatsApp, icone, FALHA } from "../ui.js";

const { cliente, salao } = await montarLayout("conta");
const voltar = new URLSearchParams(location.search).get("voltar") || "index.html";
// Segurança: só aceitamos voltar para páginas deste site (evita "open redirect")
const destino = /^[\w-]+\.html([?#].*)?$/.test(voltar) ? voltar : "index.html";

if (cliente) location.replace(destino);

$("#pagina").innerHTML = `
  <form class="painel-form" id="form" novalidate>
    <h1>Entrar</h1>
    <p class="sub">Acesse para agendar e ver seus horários</p>
    <div class="dica-demo">Demonstração: WhatsApp <code>(91) 99999-0001</code> e senha <code>123456</code></div>
    <div class="campo">
      <label for="whatsapp">WhatsApp</label>
      <input class="input" id="whatsapp" name="whatsapp" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(91) 99999-9999" required>
    </div>
    <div class="campo">
      <label for="senha">Senha</label>
      <input class="input" id="senha" name="senha" type="password" autocomplete="current-password" required>
    </div>
    <button class="btn btn-ouro btn-bloco" type="submit">Entrar</button>
    <p class="mt-2 texto-p" style="text-align:center">
      <a class="link-ouro" href="${linkWhatsApp(salao.whatsapp, "Olá! Esqueci minha senha do site do salão. Pode gerar uma nova para mim?")}" target="_blank" rel="noopener">Esqueci minha senha</a>
    </p>
    <hr style="border:0;border-top:1px solid #2a2620;margin:1.5rem 0">
    <p style="text-align:center;margin:0">Primeira vez aqui?</p>
    <a class="btn btn-contorno btn-bloco mt-1" style="color:var(--ouro)" href="cadastro.html">${icone.usuario} Criar meu cadastro</a>
  </form>`;

mascararTelefone($("#whatsapp"));
$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const botao = e.submitter;
  const r = await comCarregando(botao, () => entrarCliente($("#whatsapp").value, $("#senha").value));
  if (r !== FALHA) location.href = destino;
});
