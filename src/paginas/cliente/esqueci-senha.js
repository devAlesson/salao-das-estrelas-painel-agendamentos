/* =====================================================================
   ESQUECI MINHA SENHA (cliente)
   A cliente pede → o pedido aparece no painel → a dona envia um link
   pelo WhatsApp → a cliente cria a própria senha (nova-senha.html).
   A resposta é sempre a mesma, exista ou não o número: assim ninguém
   descobre quem tem cadastro testando números.
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { pedirNovaSenha } from "../../servicos/api.js";
import { $, comCarregando, FALHA } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { esc } from "../../utils/seguranca.js";
import { mascararTelefone, somenteDigitos, primeiroNome } from "../../utils/formatacao.js";

const { salao } = await montarLayout("conta");
const nome = esc(primeiroNome(salao.profissional));
$("#pagina").classList.add("estreito");

function formulario() {
  $("#pagina").innerHTML = `
    <div class="cabecalho-passos"><a class="voltar" href="entrar.html" aria-label="Voltar">${icone.voltar}</a></div>
    <section class="titulo-etapa" style="text-align:center;padding-top:10px">
      <span class="icone-redondo">${icone.chave}</span>
      <h1 class="mt-3">Esqueceu a <em class="ouro">senha?</em></h1>
      <p>Sem problema. A ${nome} te manda um link pelo WhatsApp e você cria uma senha nova.</p>
    </section>
    <form id="form" class="mt-3" novalidate>
      <div class="campo"><label for="w">Seu WhatsApp</label><input class="input" id="w" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(91) 99999-9999"></div>
      <button class="btn btn-ouro btn-bloco" type="submit">Pedir link</button>
    </form>
    <div class="vidro mt-3" style="padding:20px">
      <p class="sobretitulo mb-2" style="color:#a99a78">Como funciona</p>
      <div class="passos-lista">
        <div><b>1</b><span><strong>Você pede o link aqui</strong><br>O pedido aparece no painel da ${nome}.</span></div>
        <div><b>2</b><span><strong>A ${nome} te envia pelo WhatsApp</strong><br>A mensagem já vai pronta.</span></div>
        <div><b>3</b><span><strong>Você cria a sua senha</strong><br>Uma senha sua, fácil de lembrar.</span></div>
      </div>
      <p class="texto-p mt-2" style="color:var(--texto-4)">Por segurança, o link funciona uma vez só e vale por 24 horas.</p>
    </div>`;
  mascararTelefone($("#w"));
  $("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (somenteDigitos($("#w").value).length < 10) return $("#w").focus();
    const r = await comCarregando(e.submitter, () => pedirNovaSenha($("#w").value));
    if (r !== FALHA) enviado();
  });
}

function enviado() {
  $("#pagina").innerHTML = `
    <section class="titulo-etapa" style="text-align:center;padding-top:56px">
      <span class="icone-redondo">${icone.check}</span>
      <h1 class="mt-3">Pedido <em class="ouro">enviado!</em></h1>
      <p>Se este número tiver cadastro, a ${nome} vai te mandar o link pelo WhatsApp em breve.</p>
      <a class="btn btn-contorno btn-bloco mt-3" href="inicio.html">Voltar ao início</a>
    </section>`;
}

formulario();
