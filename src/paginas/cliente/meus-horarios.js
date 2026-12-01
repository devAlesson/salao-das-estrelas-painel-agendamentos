/* =====================================================================
   MEUS HORÁRIOS (cliente) — Próximos, Histórico e Meu perfil
   Cancelar/remarcar: a cliente não muda nada sozinha. Os botões abrem
   o WhatsApp DA DONA com a mensagem pronta, como combinado.
   A foto do cabelo NÃO aparece aqui: só um aviso de que foi enviada.
   ===================================================================== */
import { montarLayout, exigirLogin } from "../../componentes/cliente/layout.js";
import { meusAgendamentos, sairCliente, trocarSenha } from "../../servicos/api.js";
import { $, $$, abrirModal, comCarregando, toast, FALHA, revelar } from "../../componentes/comum/dialogos.js";
import { icone } from "../../componentes/comum/icones.js";
import { selo } from "../../componentes/comum/selos.js";
import { linkWhatsApp } from "../../componentes/comum/midia.js";
import { htmlCampoSenha, ligarCampoSenha } from "../../componentes/comum/senha.js";
import { ROTULOS, STATUS } from "../../regras/rotulos.js";
import { esc } from "../../utils/seguranca.js";
import { moeda, telefone, iniciais, primeiroNome } from "../../utils/formatacao.js";
import { dataBR, hojeISO, lerData, MESES, DIAS_SEMANA, duracaoTexto } from "../../utils/datas.js";

const { cliente, salao } = await montarLayout("meus");
const nomeProf = primeiroNome(salao.profissional);
if (exigirLogin(cliente, "meus-horarios.html")) iniciar();

async function iniciar() {
  const lista = await meusAgendamentos();
  const hoje = hojeISO();
  const proximos = lista.filter((a) => ["solicitado", "confirmado"].includes(a.status) && a.data >= hoje).reverse();
  const historico = lista.filter((a) => !proximos.includes(a));
  let aba = location.hash === "#perfil" ? "perfil" : "proximos";

  const servicos = (a) => a.itens.map((i) => i.nome).join(" + ");
  const msg = (tipo, a) => `Olá, ${nomeProf}! Aqui é ${primeiroNome(cliente.nome)}. Gostaria de ${tipo} meu horário de ${dataBR(a.data)} às ${a.inicio} (${servicos(a)}).`;

  const card = (a, acoes) => {
    const d = lerData(a.data);
    return `
    <article class="card-ag vidro revelar">
      <div class="quando">
        <div class="calendario-mini"><span>${MESES[d.getMonth()].slice(0, 3).toUpperCase()}</span><strong>${d.getDate()}</strong></div>
        <div style="flex:1;min-width:0"><strong>${DIAS_SEMANA[d.getDay()]}, ${a.inicio}</strong><span class="texto-p" style="color:var(--texto-3)">${esc(servicos(a))} · ${duracaoTexto(a.duracao)}</span></div>
      </div>
      <div class="flex-entre texto-p">${selo(a.status)}<span style="color:var(--texto-3)">${a.status === "concluido" ? "pago" : "estimado"} <strong style="color:var(--ouro-claro);font-size:15px">${moeda(a.valorFinal ?? a.valorEstimado)}</strong></span></div>
      ${a.status === "solicitado" ? `<p class="texto-p" style="color:var(--texto-2)">⏳ ${STATUS.solicitado}. A ${esc(nomeProf)} te confirma pelo WhatsApp.</p>` : ""}
      ${acoes ? `<div class="acoes">
        <a class="btn btn-contorno btn-p" target="_blank" rel="noopener" href="${linkWhatsApp(salao.whatsapp, msg("remarcar", a))}">Pedir remarcação</a>
        <a class="btn btn-texto btn-p" style="color:#e79a8f" target="_blank" rel="noopener" href="${linkWhatsApp(salao.whatsapp, msg("cancelar", a))}">Pedir cancelamento</a>
      </div>` : ""}
    </article>`;
  };

  const ilustracao = {
    tamanho: '<path d="M8 4v18M16 4v22M24 4v22M32 4v18"/>',
    volume: '<path d="M6 30c0-14 6-26 16-26s16 12 16 26M12 30c0-10 4-20 10-20s10 10 10 20"/>',
    tipo: '<path d="M6 4c6 5-6 10 0 15s-6 10 0 13M18 4c6 5-6 10 0 15s-6 10 0 13M30 4c6 5-6 10 0 15s-6 10 0 13"/>',
    quimica: '<path d="M22 3s9 10 9 17a9 9 0 01-18 0c0-7 9-17 9-17z"/>',
  };
  const svg = (k) => `<svg width="44" height="34" viewBox="0 0 44 34" fill="none" stroke="#e8c877" stroke-width="2" stroke-linecap="round" aria-hidden="true">${ilustracao[k]}</svg>`;

  function render() {
    const c = cliente.caracteristicas;
    $("#pagina").innerHTML = `
      <section class="titulo-etapa"><p class="sobretitulo">Minha conta</p><h1>Olá, <em class="ouro">${esc(primeiroNome(cliente.nome))}</em></h1></section>
      <div class="segmentado bloco mt-3" role="tablist" style="max-width:520px">
        <button role="tab" data-aba="proximos" aria-selected="${aba === "proximos"}">Próximos${proximos.length ? ` (${proximos.length})` : ""}</button>
        <button role="tab" data-aba="historico" aria-selected="${aba === "historico"}">Histórico</button>
        <button role="tab" data-aba="perfil" aria-selected="${aba === "perfil"}">Meu perfil</button>
      </div>
      <div class="mt-3">
      ${aba === "proximos" ? (proximos.length
        ? `<div class="lista duas">${proximos.map((a) => card(a, true)).join("")}</div>
           <p class="texto-p mt-2" style="color:var(--texto-3)">Para cancelar ou remarcar, toque no botão: a mensagem vai pronta para o WhatsApp da ${esc(nomeProf)}.</p>`
        : `<div class="vazio"><div class="vazio-icone">${icone.calendario}</div><h3>Nenhum horário marcado</h3><p>Que tal se cuidar esta semana?</p><a class="btn btn-ouro mt-2" href="agendar.html">Agendar agora</a></div>`) : ""}
      ${aba === "historico" ? (historico.length
        ? `<div class="lista duas">${historico.map((a) => card(a, false)).join("")}</div>`
        : `<div class="vazio"><div class="vazio-icone">${icone.relogio}</div>Seu histórico aparece aqui depois do primeiro atendimento.</div>`) : ""}
      ${aba === "perfil" ? `
        <div class="perfil-topo vidro">
          <span class="avatar-grande">${esc(iniciais(cliente.nome))}</span>
          <div style="font-size:13px;line-height:1.5;color:var(--texto-3)"><strong style="font-family:var(--f-titulo);font-weight:400;font-size:19px;color:#f6eedc">${esc(cliente.nome)}</strong><br>${telefone(cliente.whatsapp)} · aniversário ${dataBR(cliente.nascimento).slice(0, 5)}</div>
        </div>
        <div class="secao-cabecalho mt-3" style="margin-bottom:4px"><h2>Meu perfil <em class="ouro">capilar</em></h2></div>
        <p class="texto-p mb-2" style="color:var(--texto-3)">É assim que a ${esc(nomeProf)} calcula o valor dos seus serviços.</p>
        <div class="grade-caract">
          <div class="caract vidro-ouro">${svg("tamanho")}<div><small>TAMANHO</small><strong>${ROTULOS.tamanho[c.tamanho]}</strong></div></div>
          <div class="caract vidro-ouro">${svg("volume")}<div><small>VOLUME</small><strong>${ROTULOS.volumeCurto[c.volume]}</strong></div></div>
          <div class="caract vidro-ouro">${svg("tipo")}<div><small>TIPO</small><strong>${ROTULOS.tipo[c.tipo]}</strong></div></div>
          <div class="caract vidro-ouro">${svg("quimica")}<div><small>QUÍMICA</small><strong>${c.quimica.tem ? esc(c.quimica.qual) : "Nenhuma"}</strong></div></div>
        </div>
        ${cliente.foto ? `<div class="foto-enviada vidro mt-2"><span class="ok">${icone.check}</span><div style="flex:1;font-size:13px"><strong>Foto do cabelo enviada</strong><br><span style="color:var(--texto-3)">Só a ${esc(nomeProf)} vê essa foto.</span></div></div>` : ""}
        <p class="texto-p mt-2" style="color:var(--texto-3)">Seu cabelo mudou? A ${esc(nomeProf)} atualiza seu perfil no próximo atendimento.</p>
        <div class="menu-conta vidro mt-3">
          <button id="trocar-senha">${icone.cadeado}<span style="flex:1">Trocar minha senha</span>${icone.seta}</button>
          <button id="sair" class="perigo">${icone.sair}<span style="flex:1">Sair da conta</span></button>
        </div>` : ""}
      </div>`;

    $$("[data-aba]").forEach((b) => b.addEventListener("click", () => {
      aba = b.dataset.aba;
      history.replaceState(null, "", aba === "perfil" ? "#perfil" : location.pathname);
      render();
    }));
    $("#sair")?.addEventListener("click", async () => { await sairCliente(); location.href = "inicio.html"; });
    $("#trocar-senha")?.addEventListener("click", abrirTrocarSenha);
    revelar();
  }

  function abrirTrocarSenha() {
    abrirModal({
      titulo: "Trocar minha senha",
      html: `${htmlCampoSenha("atual", "Senha atual", "current-password")}${htmlCampoSenha("nova", "Nova senha")}
        <small style="color:var(--texto-3)">Mínimo de 6 caracteres. Não use seu telefone nem sua data de nascimento.</small>
        <div class="modal-acoes"><button class="btn btn-ouro btn-bloco" data-ok>Salvar nova senha</button></div>`,
      aoAbrir: (el, fechar) => {
        ligarCampoSenha(el);
        $("[data-ok]", el).addEventListener("click", async (e) => {
          const r = await comCarregando(e.currentTarget, () => trocarSenha($("#atual", el).value, $("#nova", el).value));
          if (r === FALHA) return;
          fechar(); toast("Senha alterada!", "sucesso");
        });
      },
    });
  }

  window.addEventListener("hashchange", () => { aba = location.hash === "#perfil" ? "perfil" : aba; render(); });
  render();
}
