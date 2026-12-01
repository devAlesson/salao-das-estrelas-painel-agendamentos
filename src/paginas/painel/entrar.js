/* =====================================================================
   LOGIN DO PAINEL
   No sistema real: senha com hash (bcrypt), limite de tentativas por
   minuto e sessão em cookie HttpOnly.
   ===================================================================== */
import "../../estilos/base.css";
import "../../estilos/painel.css";
import { entrarDona, donaLogada, LOGIN_DEMO_DONA } from "../../servicos/api.js";
import { $, comCarregando, FALHA } from "../../componentes/comum/dialogos.js";
import { htmlCampoSenha, ligarCampoSenha } from "../../componentes/comum/senha.js";
import { rota, urlImagem } from "../../utils/caminhos.js";

if (donaLogada()) location.replace("resumo.html");

$("#pagina").innerHTML = `
  <form id="form" novalidate>
    <img class="logo-login" src="${urlImagem("img/emblema.png")}" alt="Salão das Estrelas">
    <p class="sobretitulo" style="text-align:center;margin-bottom:8px">Área restrita</p>
    <h1 style="text-align:center;font-size:32px">Painel do <em class="ouro-esc">salão</em></h1>
    <div class="caixa-info mt-3 mb-2">Demonstração: usuário <strong>${LOGIN_DEMO_DONA.usuario}</strong> · senha <strong>${LOGIN_DEMO_DONA.senha}</strong></div>
    <div class="campo"><label for="usuario">Usuário</label><input class="input" id="usuario" autocomplete="username"></div>
    ${htmlCampoSenha("senha", "Senha", "current-password")}
    <button class="btn btn-escuro btn-bloco" type="submit">Entrar</button>
    <p class="mt-2 texto-p" style="text-align:center"><a href="${rota("cliente/inicio.html")}" class="suave">← Voltar ao site</a></p>
  </form>`;

ligarCampoSenha($("#form"));
$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await comCarregando(e.submitter, () => entrarDona($("#usuario").value, $("#senha").value));
  if (r !== FALHA) location.href = "resumo.html";
});
