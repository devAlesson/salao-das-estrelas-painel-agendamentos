/* =====================================================================
   CALENDARIO.JS — calendário próprio (substitui o do navegador)
   ---------------------------------------------------------------------
   criarCalendario(container, opcoes) desenha um mês e devolve
   { irPara(iso), selecionar(iso), atualizar() }.

   opcoes:
     selecionada    "AAAA-MM-DD" escolhida (ou null)
     mesInicial     "AAAA-MM" mostrado primeiro
     min / max      limites de navegação e de escolha
     estadoDoDia    async (anoMes) => { "AAAA-MM-DD": { estado, desabilitado } }
                    estado: "livre" | "quase" | "lotado" | "fechado" | "indisponivel"
     aoEscolher     (iso) => void
     legenda        true para mostrar a legenda de disponibilidade

   campoData(container, opcoes) é a versão "campo de formulário":
   um botão que mostra a data e abre o calendário num balão.
   ===================================================================== */
import { icone } from "./icones.js";
import { MESES, dataISO, lerData, hojeISO, dataBR } from "../../utils/datas.js";

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

export function criarCalendario(container, opcoes = {}) {
  let selecionada = opcoes.selecionada || null;
  let mes = (opcoes.mesInicial || selecionada || hojeISO()).slice(0, 7);
  const { min, max } = opcoes;

  async function desenhar() {
    const [a, m] = mes.split("-").map(Number);
    const primeiroDia = new Date(a, m - 1, 1).getDay();
    const total = new Date(a, m, 0).getDate();
    const estados = opcoes.estadoDoDia ? await opcoes.estadoDoDia(mes) : {};
    const hoje = hojeISO();
    const podeVoltar = !min || mes > min.slice(0, 7);
    const podeAvancar = !max || mes < max.slice(0, 7);

    let dias = "";
    for (let i = 0; i < primeiroDia; i++) dias += "<span></span>";
    for (let d = 1; d <= total; d++) {
      const iso = `${mes}-${String(d).padStart(2, "0")}`;
      const est = estados[iso] || {};
      const foraDoLimite = (min && iso < min) || (max && iso > max);
      const desabilitado = foraDoLimite || est.desabilitado || ["fechado", "lotado", "indisponivel"].includes(est.estado);
      const classes = ["cal-dia", est.estado || "", iso === hoje ? "hoje" : "", iso === selecionada ? "selecionado" : ""].join(" ");
      const rotulo = `${d} de ${MESES[m - 1]}${est.estado === "fechado" ? ", fechado" : est.estado === "lotado" ? ", sem horários" : ""}`;
      dias += `<button type="button" class="${classes}" data-dia="${iso}" ${desabilitado ? "disabled" : ""} aria-label="${rotulo}" ${iso === selecionada ? 'aria-pressed="true"' : ""}>${d}</button>`;
    }

    container.innerHTML = `
      <div class="calendario">
        <div class="cal-topo">
          <button type="button" class="cal-nav" data-nav="-1" ${podeVoltar ? "" : "disabled"} aria-label="Mês anterior">${icone.voltar}</button>
          <strong>${MESES[m - 1]} <span>${a}</span></strong>
          <button type="button" class="cal-nav" data-nav="1" ${podeAvancar ? "" : "disabled"} aria-label="Próximo mês">${icone.seta}</button>
        </div>
        <div class="cal-semana" aria-hidden="true">${SEMANA.map((s) => `<span>${s}</span>`).join("")}</div>
        <div class="cal-dias">${dias}</div>
        ${opcoes.legenda ? `<div class="cal-legenda">
          <span><i style="background:var(--ouro)"></i>Horários livres</span>
          <span><i style="background:#c47f72"></i>Quase lotado</span>
          <span><i style="background:var(--texto-4);width:12px;height:1px;border-radius:0"></i>Fechado</span></div>` : ""}
      </div>`;

    container.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => {
      const d = lerData(`${mes}-01`);
      d.setMonth(d.getMonth() + Number(b.dataset.nav));
      mes = dataISO(d).slice(0, 7);
      desenhar();
    }));
    container.querySelectorAll("[data-dia]").forEach((b) => b.addEventListener("click", () => {
      selecionada = b.dataset.dia;
      container.querySelectorAll(".cal-dia.selecionado").forEach((x) => { x.classList.remove("selecionado"); x.removeAttribute("aria-pressed"); });
      b.classList.add("selecionado"); b.setAttribute("aria-pressed", "true");
      opcoes.aoEscolher?.(selecionada);
    }));
  }

  desenhar();
  return {
    irPara: (iso) => { mes = iso.slice(0, 7); desenhar(); },
    selecionar: (iso) => { selecionada = iso; mes = iso.slice(0, 7); desenhar(); },
    atualizar: desenhar,
  };
}

/** Campo de data com calendário num balão */
export function campoData(container, { valor = hojeISO(), min, max, aoMudar, rotulo = "Data", opcional = false } = {}) {
  let atual = valor;
  container.classList.add("campo-data");
  container.innerHTML = `<button type="button" class="input" aria-haspopup="dialog" aria-label="${rotulo}"><span></span>${icone.calendario}</button>`;
  const botao = container.querySelector("button");
  const texto = () => { botao.querySelector("span").textContent = atual ? dataBR(atual) : opcional ? "Sem data" : "Escolher data"; };
  texto();

  function fecharBalao() {
    container.querySelector(".popover-cal")?.remove();
    document.removeEventListener("mousedown", foraDoBalao);
  }
  function foraDoBalao(e) { if (!container.contains(e.target)) fecharBalao(); }

  botao.addEventListener("click", () => {
    if (container.querySelector(".popover-cal")) return fecharBalao();
    const balao = document.createElement("div");
    balao.className = "popover-cal";
    container.append(balao);
    criarCalendario(balao, { selecionada: atual, min, max, aoEscolher: (iso) => { atual = iso; texto(); fecharBalao(); aoMudar?.(iso); } });
    if (opcional) {
      const limpar = document.createElement("button");
      limpar.type = "button"; limpar.className = "btn btn-texto btn-bloco mt-1"; limpar.textContent = "Sem data";
      limpar.onclick = () => { atual = ""; texto(); fecharBalao(); aoMudar?.(""); };
      balao.append(limpar);
    }
    setTimeout(() => document.addEventListener("mousedown", foraDoBalao));
  });
  return { valor: () => atual, definir: (iso) => { atual = iso; texto(); } };
}
