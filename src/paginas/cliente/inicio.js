/* =====================================================================
   INÍCIO (cliente) — a vitrine do salão
   Título editorial, aviso de aniversário, carrossel de ofertas
   (cada arte pode levar direto ao agendamento), combos e promoções,
   serviços com valor inicial, portfólio e endereço.
   ===================================================================== */
import { montarLayout } from "../../componentes/cliente/layout.js";
import { carrosselDaCliente, obterVitrine, listarPortfolio } from "../../servicos/api.js";
import { icone, iconeDoServico } from "../../componentes/comum/icones.js";
import { $, $$, revelar } from "../../componentes/comum/dialogos.js";
import { linkWhatsApp } from "../../componentes/comum/midia.js";
import { esc } from "../../utils/seguranca.js";
import { moedaCurta, primeiroNome } from "../../utils/formatacao.js";
import { urlImagem } from "../../utils/caminhos.js";
import { duracaoTexto, MESES, dataBR } from "../../utils/datas.js";

const { cliente, salao } = await montarLayout("inicio");
const [slides, vitrine, portfolio] = await Promise.all([carrosselDaCliente(), obterVitrine(), listarPortfolio()]);

const hora = new Date().getHours();
const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
const promocoes = vitrine.servicos.filter((s) => s.promocao);
const nomeProf = primeiroNome(salao.profissional);

$("#pagina").innerHTML = `
  <div class="inicio-topo">
    <section class="heroi">
      <p class="sobretitulo">${saudacao}${cliente ? `, ${esc(primeiroNome(cliente.nome))}` : ""}</p>
      <h1>Seu momento <em class="ouro">de rainha</em> começa aqui.</h1>
      <p class="lead">Cuidado de verdade com o seu cabelo, do jeito que ele merece. Escolha o serviço, veja os horários livres e pronto.</p>
      ${vitrine.aniversario ? `
        <div class="aviso-ouro mt-3">
          <span class="ic">${icone.presente}</span>
          <div><strong>${MESES[new Date().getMonth()].replace(/^./, (l) => l.toUpperCase())} é o seu mês!</strong><br>${vitrine.descontoAniversario}% de desconto em qualquer serviço.</div>
        </div>` : ""}
      <a class="btn btn-ouro btn-bloco mt-3" href="agendar.html" style="min-height:58px;font-size:16px">${icone.agendar} Agendar meu horário</a>
      ${cliente ? "" : `<p class="mt-2 texto-p" style="text-align:center;color:var(--texto-3)">Primeira vez? <a class="link-ouro" href="cadastro.html">Crie seu cadastro</a> em 1 minuto.</p>`}
    </section>

    ${slides.length ? `
    <section class="carrossel" aria-roledescription="carrossel" aria-label="Ofertas e novidades">
      <div class="carrossel-trilho">
        ${slides.map((s, i) => `
          <button class="slide ${i === 0 ? "atual" : ""}" ${s.link?.tipo !== "nenhum" ? `data-link="${s.link.tipo}:${s.link.id}"` : 'tabindex="-1"'} aria-label="${esc(s.titulo)} (${i + 1} de ${slides.length})">
            <img src="${urlImagem(s.imagem)}" alt="${esc(s.titulo)}" ${i ? 'loading="lazy"' : ""}>
            ${s.link?.tipo !== "nenhum" ? `<span class="slide-cta">${s.link.tipo === "combo" ? "Quero este combo" : "Quero agendar"} ${icone.setaDir}</span>` : ""}
          </button>`).join("")}
      </div>
      <div class="carrossel-pontos">${slides.map((_, i) => `<button aria-label="Ir para o slide ${i + 1}" class="${i ? "" : "ativo"}"></button>`).join("")}</div>
    </section>` : ""}
  </div>

  ${vitrine.combos.length || promocoes.length ? `
  <section class="secao">
    <div class="secao-cabecalho"><h2>Combos <em class="ouro">& promoções</em></h2><a href="agendar.html">Ver todos</a></div>
    <div class="trilho-h">
      ${vitrine.combos.map((c) => `
        <a class="card-oferta vidro-ouro revelar" href="agendar.html?combo=${c.id}">
          <span class="selo selo-ouro" style="align-self:flex-start">${icone.estrela} COMBO</span>
          <h3>${esc(c.nome)}</h3>
          <p>${esc(c.nomesServicos.join(" + "))}</p>
          <p class="preco"><s>${moedaCurta(c.preco.de)}</s>a partir de <strong>${moedaCurta(c.preco.por)}</strong></p>
        </a>`).join("")}
      ${promocoes.map((s) => `
        <a class="card-oferta vidro revelar" href="agendar.html?servico=${s.id}">
          <span class="selo" style="align-self:flex-start;border:1px solid var(--borda-forte);color:var(--ouro-claro)">−${s.promocao.percentual}%${s.promocao.vagas ? " · VAGAS LIMITADAS" : ""}</span>
          <h3>${esc(s.nome)}</h3>
          <p>${s.promocao.fim ? `Até ${dataBR(s.promocao.fim).slice(0, 5)}` : "Por tempo limitado"}</p>
          <p class="preco"><s>${moedaCurta(s.valorInicial)}</s>a partir de <strong>${moedaCurta(s.valorComPromo)}</strong></p>
        </a>`).join("")}
    </div>
  </section>` : ""}

  <section class="secao">
    <div class="secao-cabecalho"><h2>Nossos <em class="ouro">serviços</em></h2></div>
    <div class="grade-servicos">
      ${vitrine.servicos.map((s) => `
        <a class="card-servico vidro revelar" href="agendar.html?servico=${s.id}">
          <span class="icone-servico">${iconeDoServico(s.nome)}</span>
          <span class="nome">${esc(s.nome)}</span>
          <span class="rodape"><span>a partir de<strong>${moedaCurta(s.valorComPromo)}</strong></span><span>${duracaoTexto(s.duracao)}</span></span>
        </a>`).join("")}
    </div>
    <p class="mt-2 texto-p" style="color:var(--texto-3)">O valor final depende do tamanho, volume e tipo do seu cabelo. Você vê tudo detalhado antes de confirmar.</p>
  </section>

  ${portfolio.length ? `
  <section class="secao">
    <div class="secao-cabecalho"><h2>Portfólio</h2><a href="portfolio.html">Ver galeria</a></div>
    <div class="grade-portfolio">
      ${portfolio.slice(0, 4).map((p, i) => `<a class="item-portfolio revelar ${i === 3 ? "so-grande" : ""}" href="portfolio.html"><img src="${urlImagem(p.imagem)}" alt="${esc(p.titulo)}" loading="lazy"><span>${esc(p.titulo)}</span></a>`).join("")}
    </div>
  </section>` : ""}

  <section class="secao" id="contato">
    <div class="secao-cabecalho"><h2>Onde <em class="ouro">estamos</em></h2></div>
    <div class="contato-grade">
      <div class="card-contato vidro">
        <div class="linha-ic">${icone.mapa}<div><strong>${esc(salao.endereco)}</strong><small>${esc(salao.cidade)}</small><small>${esc(salao.referencia)}</small></div></div>
        ${salao.mapaUrl ? `<a class="btn btn-contorno" href="${esc(salao.mapaUrl)}" target="_blank" rel="noopener">${icone.mapa} Abrir no mapa</a>` : ""}
      </div>
      <div class="card-contato vidro">
        <div class="linha-ic">${icone.mensagem}<div><strong>Alguma dúvida?</strong><small>Fale direto com a ${esc(nomeProf)}.</small></div></div>
        <a class="btn btn-whatsapp" href="${linkWhatsApp(salao.whatsapp, "Olá! Vim pelo site do Salão das Estrelas.")}" target="_blank" rel="noopener">${icone.whatsapp} Falar no WhatsApp</a>
      </div>
    </div>
  </section>`;

revelar();

/* ---------------- Carrossel ---------------- */
const trilho = $(".carrossel-trilho");
if (trilho) {
  const pontos = $$(".carrossel-pontos button");
  const itens = $$(".slide", trilho);
  const largura = () => itens[0].offsetWidth + 14;
  const atual = () => Math.round(trilho.scrollLeft / largura());
  const irPara = (i) => trilho.scrollTo({ left: i * largura(), behavior: "smooth" });

  trilho.addEventListener("scroll", () => {
    const i = Math.min(atual(), itens.length - 1);
    pontos.forEach((p, k) => p.classList.toggle("ativo", k === i));
    itens.forEach((s, k) => s.classList.toggle("atual", k === i));
  }, { passive: true });
  pontos.forEach((p, i) => p.addEventListener("click", () => irPara(i)));
  itens.forEach((s) => s.addEventListener("click", () => {
    if (!s.dataset.link) return;
    const [tipo, id] = s.dataset.link.split(":");
    location.href = `agendar.html?${tipo}=${id}`;
  }));

  // Passa sozinho a cada 5s e pausa quando a cliente toca
  let pausado = false;
  ["pointerdown", "mouseenter", "focusin"].forEach((ev) => trilho.addEventListener(ev, () => (pausado = true)));
  trilho.addEventListener("mouseleave", () => (pausado = false));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      if (pausado || document.hidden) return;
      const visiveis = Math.max(1, Math.round(trilho.offsetWidth / largura()));
      const prox = atual() + 1;
      irPara(prox > itens.length - visiveis ? 0 : prox);
    }, 5000);
  }
}
