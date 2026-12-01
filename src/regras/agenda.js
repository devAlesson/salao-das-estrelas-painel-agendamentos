/* =====================================================================
   AGENDA.JS — horários livres, conflitos e encaixes
   ===================================================================== */
import { lerData, paraMinutos, paraHora, somarDiasISO, hojeISO } from "../utils/datas.js";

const OCUPA = ["solicitado", "confirmado"];

export function solicitacaoExpirada(db, ag, agora = Date.now()) {
  return ag.status === "solicitado" && agora - ag.criadoEm > db.config.prazoPendenteHoras * 3600 * 1000;
}

function ocupaAgenda(db, ag) {
  return OCUPA.includes(ag.status) && !solicitacaoExpirada(db, ag);
}

/** Agendamentos que se sobrepõem ao intervalo informado */
export function conflitos(db, data, inicio, duracao, ignorarId = null) {
  const ini = paraMinutos(inicio), fim = ini + duracao;
  return db.agendamentos.filter((a) => a.data === data && a.id !== ignorarId && ocupaAgenda(db, a)
    && paraMinutos(a.inicio) < fim && paraMinutos(a.inicio) + a.duracao > ini);
}

/** Expediente do dia (null se fechado ou bloqueado o dia inteiro) */
export function expedienteDoDia(db, data) {
  const h = db.config.horarios[lerData(data).getDay()];
  if (!h?.ativo) return null;
  if (db.bloqueios.some((b) => b.data === data && !b.inicio)) return null;
  return h;
}

/**
 * Horários em que um atendimento de `duracao` minutos cabe inteiro.
 * paraCliente = true aplica antecedência mínima e limite de dias.
 */
export function horariosLivres(db, data, duracao, { paraCliente = true, ignorarId = null } = {}) {
  const cfg = db.config;
  const hoje = hojeISO();
  if (paraCliente && (data < hoje || data > somarDiasISO(hoje, cfg.diasMaximos))) return [];
  const h = expedienteDoDia(db, data);
  if (!h || !duracao) return [];
  const ini = paraMinutos(h.inicio), fim = paraMinutos(h.fim);
  const pIni = paraMinutos(h.pausaInicio), pFim = paraMinutos(h.pausaFim);
  const ocupados = db.agendamentos.filter((a) => a.data === data && a.id !== ignorarId && ocupaAgenda(db, a))
    .map((a) => [paraMinutos(a.inicio), paraMinutos(a.inicio) + a.duracao]);
  if (pIni != null && pFim != null && pFim > pIni) ocupados.push([pIni, pFim]);
  db.bloqueios.filter((b) => b.data === data && b.inicio).forEach((b) => ocupados.push([paraMinutos(b.inicio), paraMinutos(b.fim)]));

  let minimo = -1;
  if (paraCliente && data === hoje) {
    const agora = new Date();
    minimo = agora.getHours() * 60 + agora.getMinutes() + cfg.antecedenciaHoras * 60;
  }
  const livres = [];
  for (let t = ini; t + duracao <= fim; t += cfg.intervaloSlots) {
    if (t < minimo) continue;
    if (!ocupados.some(([a, b]) => t < b && t + duracao > a)) livres.push(paraHora(t));
  }
  return livres;
}

/** Situação de cada dia de um mês para o calendário da cliente */
export function disponibilidadeDoMes(db, anoMes, duracao) {
  const [a, m] = anoMes.split("-").map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  const hoje = hojeISO(), limite = somarDiasISO(hoje, db.config.diasMaximos);
  const dias = {};
  for (let d = 1; d <= ultimo; d++) {
    const iso = `${anoMes}-${String(d).padStart(2, "0")}`;
    if (iso < hoje || iso > limite) { dias[iso] = { estado: "indisponivel", livres: 0 }; continue; }
    if (!expedienteDoDia(db, iso)) { dias[iso] = { estado: "fechado", livres: 0 }; continue; }
    const livres = horariosLivres(db, iso, duracao).length;
    dias[iso] = { estado: livres === 0 ? "lotado" : livres <= 3 ? "quase" : "livre", livres };
  }
  return dias;
}
