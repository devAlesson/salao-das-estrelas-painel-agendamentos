/* =====================================================================
   INÍCIO (cliente) — carrossel de ofertas, combos, serviços,
   prévia do portfólio e endereço.
   O carrossel é a "vitrine": cada arte pode levar direto ao
   agendamento do combo ou serviço anunciado.
   ===================================================================== */

import { montarLayout } from "../layout-cliente.js";
import { carrosselDaCliente, obterVitrine, listarPortfolio } from "../api.js";
import { esc, moeda, urlImagem, icone, linkWhatsApp, $, $$ } from "../ui.js";
import { duracaoTexto } from "../datas.js";

const { cliente, salao } = await montarLayout("inicio");
const [slides, vitrine, portfolio] = await Promise.all([carrosselDaCliente(), obterVitrine(), listarPortfolio()]);

const hora = new Date().getHours();
const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
const promocoesAtivas = vitrine.servicos.filter((s) => s.promocao);

$("#pagina").innerHTML = `
  <section class="saudacao">
    <h1>${saudacao}${cliente ? `, ${esc(cliente.nome.split(" ")[0])}` : ""}! ✨</h1>
    <p>${cliente ? "Que tal reservar um momento só seu?" : "Seu cabelo merece um cuidado de rainha."}</p>
    ${vitrine.aniversario ? `
      <div class="aviso-aniversario">
        <span style="font-size:1.8rem">🎉</span>
        <div><strong>Feliz mês do seu aniversário!</strong><br>
        Você tem <strong>${vitrine.descontoAniversario}% de desconto</strong> em qualquer serviço este mês.</div>
      </div>` : ""}
  </section>

  ${slides.length ? `
  <section class="carrossel" aria-roledescription="carrossel" aria-label="Ofertas e novidades">
    <button class="carrossel-seta esq" aria-label="Anterior">${icone.seta}</button>
    <div class="carrossel-trilho">
      ${slides.map((s, i) => `
        <button class="slide" ${s.link?.tipo !== "nenhum" ? `data-link="${s.link.tipo}:${s.link.id}"` : "tabindex='-1'"} aria-label="${esc(s.titulo)} (${i + 1} de ${slides.length})">
          <img src="${urlImagem(s.imagem)}" alt="${esc(s.titulo)}" loading="${i ? "lazy" : "eager"}">
          ${s.link?.tipo !== "nenhum" ? `<span class="etiqueta-slide">Toque para agendar</span>` : ""}
        </button>`).join("")}
    </div>
    <button class="carrossel-seta dir" aria-label="Próximo">${icone.seta}</button>
    <div class="carrossel-pontos">${slides.map((_, i) => `<button aria-label="Ir para o slide ${i + 1}" class="${i ? "" : "ativo"}"></button>`).join("")}</div>
  </section>` : ""}

  <div class="cta-agendar">
    <a class="btn btn-ouro btn-bloco" href="agendar.html">${icone.agendar} Agendar horário</a>
    ${cliente ? "" : `<a class="btn btn-contorno btn-bloco" style="color:var(--ouro)" href="cadastro.html">Criar meu cadastro</a>`}
  </div>

  ${vitrine.combos.length ? `
  <section class="secao">
    <div class="secao-titulo"><h2>Combos</h2><a href="agendar.html">Ver todos</a></div>
    <div class="lista-servicos">
      ${vitrine.combos.map((c) => `
        <a class="card-servico card-combo" style="text-decoration:none" href="agendar.html?combo=${c.id}">
          <span class="selo badge badge-ouro">${icone.estrela} Combo</span>
          <h3>${esc(c.nome)}</h3>
          <p>${esc(c.nomesServicos.join(" + "))}</p>
          <div class="preco"><s>${moeda(c.preco.de)}</s><strong>${vitrine.logada ? moeda(c.calculo.valorEstimado) : `a partir de ${moeda(c.preco.por)}`}</strong></div>
        </a>`).join("")}
    </div>
  </section>` : ""}

  ${promocoesAtivas.length ? `
  <section class="secao" style="padding-top:0">
    <div class="secao-titulo"><h2>Promoções</h2></div>
    <div class="lista-servicos">
      ${promocoesAtivas.map((s) => `
        <a class="card-servico card-combo" style="text-decoration:none" href="agendar.html?servico=${s.id}">
          <span class="selo badge badge-ouro">-${s.promocao.percentual}%</span>
          <h3>${esc(s.nome)}</h3>
          <p>${esc(s.descricao)}</p>
          <div class="meta">${s.promocao.vagas ? "Vagas limitadas" : ""}${s.promocao.fim ? ` · até ${s.promocao.fim.slice(8, 10)}/${s.promocao.fim.slice(5, 7)}` : ""}</div>
        </a>`).join("")}
    </div>
  </section>` : ""}

  <section class="secao" style="padding-top:0">
    <div class="secao-titulo"><h2>Serviços</h2><a href="agendar.html">Agendar</a></div>
    ${vitrine.logada ? "" : `<p class="texto-p" style="color:#9d947f;margin-top:-0.5rem">Os valores variam de acordo com o seu cabelo. <a class="link-ouro" href="entrar.html">Entre</a> para ver o valor estimado para você.</p>`}
    <div class="lista-servicos">
      ${vitrine.servicos.map((s) => `
        <a class="card-servico" style="text-decoration:none" href="agendar.html?servico=${s.id}">
          <h3>${esc(s.nome)}</h3>
          <p>${esc(s.descricao)}</p>
          <div class="preco">
            ${vitrine.logada
              ? `${s.calculo.descontos.length ? `<s>${moeda(s.calculo.valorEstimado + s.calculo.descontos.reduce((a, d) => a + d.valor, 0))}</s>` : ""}<strong>${moeda(s.calculo.valorEstimado)}</strong><small style="color:#8f8778">estimado</small>`
              : `<small style="color:#8f8778">a partir de</small><strong>${moeda(s.valorInicial)}</strong>`}
          </div>
          <div class="meta">${icone.relogio} ${duracaoTexto(vitrine.logada ? s.calculo.duracao : s.duracao)}${vitrine.logada ? "" : " (aprox.)"}</div>
        </a>`).join("")}
    </div>
  </section>

  ${portfolio.length ? `
  <section class="secao" style="padding-top:0">
    <div class="secao-titulo"><h2>Portfólio</h2><a href="portfolio.html">Ver tudo</a></div>
    <div class="grade-portfolio">
      ${portfolio.slice(0, 4).map((p) => `<a class="item-portfolio" href="portfolio.html"><img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" loading="lazy"><span>${esc(p.titulo)}</span></a>`).join("")}
    </div>
  </section>` : ""}

  <section class="secao" style="padding-top:0" id="contato">
    <div class="secao-titulo"><h2>Onde estamos</h2></div>
    <div class="card-contato">
      <div class="linha-contato">${icone.mapa}<div><strong>${esc(salao.endereco)}</strong><small>${esc(salao.cidade)}</small><small>${esc(salao.referencia)}</small></div></div>
      ${salao.mapaUrl ? `<a class="btn btn-contorno" style="color:var(--ouro)" href="${esc(salao.mapaUrl)}" target="_blank" rel="noopener">${icone.mapa} Abrir no mapa</a>` : ""}
      <a class="btn btn-whatsapp" href="${linkWhatsApp(salao.whatsapp, "Olá! Vim pelo site do Salão das Estrelas.")}" target="_blank" rel="noopener">${icone.whatsapp} Falar no WhatsApp</a>
    </div>
  </section>`;

/* ---------------- Comportamento do carrossel ---------------- */
const trilho = $(".carrossel-trilho");
if (trilho) {
  const pontos = $$(".carrossel-pontos button");
  const itens = $$(".slide", trilho);
  const irPara = (i) => trilho.scrollTo({ left: itens[i].offsetLeft - trilho.offsetLeft, behavior: "smooth" });
  const atual = () => Math.round(trilho.scrollLeft / (itens[0].offsetWidth + 12));

  trilho.addEventListener("scroll", () => {
    const i = Math.min(atual(), itens.length - 1);
    pontos.forEach((p, k) => p.classList.toggle("ativo", k === i));
  }, { passive: true });
  pontos.forEach((p, i) => p.addEventListener("click", () => irPara(i)));
  $(".carrossel-seta.esq").onclick = () => irPara(Math.max(0, atual() - 1));
  $(".carrossel-seta.dir").onclick = () => irPara(Math.min(itens.length - 1, atual() + 1));

  // Clique no slide leva ao agendamento do item anunciado
  itens.forEach((s) => s.addEventListener("click", () => {
    if (!s.dataset.link) return;
    const [tipo, id] = s.dataset.link.split(":");
    location.href = `agendar.html?${tipo}=${id}`;
  }));

  // Passa sozinho a cada 5s; pausa enquanto a cliente interage
  let pausado = false;
  ["pointerdown", "mouseenter", "focusin"].forEach((ev) => trilho.addEventListener(ev, () => (pausado = true)));
  ["mouseleave"].forEach((ev) => trilho.addEventListener(ev, () => (pausado = false)));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      if (pausado || document.hidden) return;
      const visiveis = Math.round(trilho.offsetWidth / itens[0].offsetWidth);
      const prox = atual() + 1;
      irPara(prox > itens.length - visiveis ? 0 : prox);
    }, 5000);
  }
}
