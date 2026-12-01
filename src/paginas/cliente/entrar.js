/* =====================================================================
   ENTRAR (cliente) — WhatsApp + senha, "manter conectada"
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { entrarCliente } from "../../servicos/api.js";
import { $, comCarregando, FALHA } from "../../componentes/comum/dialogos.js";
import { htmlCampoSenha, ligarCampoSenha } from "../../componentes/comum/senha.js";
import { icone } from "../../componentes/comum/icones.js";
import { mascararTelefone } from "../../utils/formatacao.js";
import { destinoSeguro } from "../../utils/seguranca.js";

const { cliente } = await montarLayout("conta");
const destino = destinoSeguro(new URLSearchParams(location.search).get("voltar"), "inicio.html");
if (cliente) location.replace(destino);

$("#pagina").classList.add("estreito");
$("#pagina").innerHTML = `
  <section class="titulo-etapa" style="text-align:center;padding-top:36px">
    <p class="sobretitulo">Bem-vinda de volta</p>
    <h1>Entre na sua <em class="ouro">conta</em></h1>
  </section>
  <form class="painel-form vidro mt-3" id="form" novalidate>
    <div class="dica-demo mb-2">Demonstração: <code>(91) 99999-0001</code> · senha <code>estrela1</code></div>
    <div class="campo"><label for="whatsapp">WhatsApp</label>
      <input class="input" id="whatsapp" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(91) 99999-9999"></div>
    ${htmlCampoSenha("senha", "Senha", "current-password")}
    <label class="check mb-2"><input type="checkbox" id="manter" checked><span>Manter conectada neste celular</span></label>
    <button class="btn btn-ouro btn-bloco" type="submit">Entrar</button>
    <p class="mt-2" style="text-align:center"><a class="link-ouro texto-p" href="esqueci-senha.html">Esqueci minha senha</a></p>
    <div class="separador">primeira vez aqui?</div>
    <a class="btn btn-contorno btn-bloco" href="cadastro.html?voltar=${encodeURIComponent(destino)}">${icone.usuario} Criar meu cadastro</a>
  </form>`;

mascararTelefone($("#whatsapp"));
ligarCampoSenha($("#form"));
$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const r = await comCarregando(e.submitter, () => entrarCliente($("#whatsapp").value, $("#senha").value, $("#manter").checked));
  if (r !== FALHA) location.href = destino;
});
