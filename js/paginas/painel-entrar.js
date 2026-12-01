/* =====================================================================
   LOGIN DO PAINEL
   No sistema real: senha com hash (bcrypt) no banco, limite de
   tentativas por minuto e sessão em cookie HttpOnly.
   ===================================================================== */

import { entrarDona, donaLogada, LOGIN_DEMO_DONA } from "../api.js";
import { $, urlImagem, comCarregando, FALHA } from "../ui.js";

if (donaLogada()) location.replace("index.html");

$("#pagina").innerHTML = `
  <form id="form" novalidate>
    <img class="logo-login" src="${urlImagem("img/emblema.png")}" alt="Salão das Estrelas">
    <h1 style="text-align:center;font-size:1.5rem">Painel do salão</h1>
    <p class="texto-suave" style="text-align:center">Área restrita da administração</p>
    <div class="info-box">Demonstração: usuário <strong>${LOGIN_DEMO_DONA.usuario}</strong> e senha <strong>${LOGIN_DEMO_DONA.senha}</strong></div>
    <div class="campo"><label for="usuario">Usuário</label><input class="input" id="usuario" autocomplete="username" required></div>
    <div class="campo"><label for="senha">Senha</label><input class="input" id="senha" type="password" autocomplete="current-password" required></div>
    <button class="btn btn-preto btn-bloco" type="submit">Entrar</button>
    <p class="mt-2 texto-p" style="text-align:center"><a href="../index.html" class="texto-suave">← Voltar ao site</a></p>
  </form>`;

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await comCarregando(e.submitter, () => entrarDona($("#usuario").value, $("#senha").value));
  if (r !== FALHA) location.href = "index.html";
});
