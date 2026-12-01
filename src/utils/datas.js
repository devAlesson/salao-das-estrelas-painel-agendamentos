/* =====================================================================
   DATAS.JS — Funções para trabalhar com datas e horários
   ---------------------------------------------------------------------
   Por que existe: datas em JavaScript têm armadilhas. A principal é
   que new Date("2026-12-05") é interpretado em UTC (fuso de Londres)
   e, no Brasil (UTC-3), vira o dia 04 às 21h. Aqui todas as datas são
   tratadas no horário LOCAL, no formato "AAAA-MM-DD", que é o mesmo
   formato que o MySQL usa no tipo DATE.
   ===================================================================== */

export const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
  "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Date → "AAAA-MM-DD" (no fuso local) */
export function dataISO(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "AAAA-MM-DD" → Date à meia-noite LOCAL */
export function lerData(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function hojeISO() { return dataISO(new Date()); }

export function adicionarDias(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function somarDiasISO(iso, n) { return dataISO(adicionarDias(lerData(iso), n)); }

/** "AAAA-MM-DD" → "05/12/2026" */
export function dataBR(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/** "AAAA-MM-DD" → "sáb, 05/12" */
export function dataCurta(iso) {
  const d = lerData(iso);
  return `${DIAS_CURTOS[d.getDay()].toLowerCase()}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** "AAAA-MM-DD" → "Sábado, 5 de dezembro" */
export function dataExtenso(iso) {
  const d = lerData(iso);
  return `${DIAS_SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "HH:MM" → minutos desde meia-noite */
export function paraMinutos(hhmm) {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** minutos → "HH:MM" */
export function paraHora(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** 90 → "1h30" */
export function duracaoTexto(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

/** Segunda-feira da semana de uma data (semana de segunda a domingo) */
export function inicioSemana(iso) {
  const d = lerData(iso);
  const diff = (d.getDay() + 6) % 7; // segunda = 0
  return dataISO(adicionarDias(d, -diff));
}

export function inicioMes(iso) { return iso.slice(0, 8) + "01"; }
export function fimMes(iso) {
  const d = lerData(iso);
  return dataISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function nomeMes(iso) {
  const d = lerData(iso);
  return `${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

/** A pessoa faz aniversário no mesmo mês da data informada? */
export function aniversarioNoMes(nascimentoISO, dataRefISO) {
  if (!nascimentoISO) return false;
  return nascimentoISO.slice(5, 7) === dataRefISO.slice(5, 7);
}

/** Quantos dias faltam para o próximo aniversário (0 = hoje) */
export function diasParaAniversario(nascimentoISO, dataRefISO = hojeISO()) {
  const ref = lerData(dataRefISO);
  const [, m, d] = nascimentoISO.split("-").map(Number);
  let prox = new Date(ref.getFullYear(), m - 1, d);
  if (prox < ref) prox = new Date(ref.getFullYear() + 1, m - 1, d);
  return Math.round((prox - ref) / 86400000);
}

export function idade(nascimentoISO) {
  const hoje = new Date();
  const n = lerData(nascimentoISO);
  let i = hoje.getFullYear() - n.getFullYear();
  if (hoje.getMonth() < n.getMonth() || (hoje.getMonth() === n.getMonth() && hoje.getDate() < n.getDate())) i--;
  return i;
}

/** "05/12/1990" → "1990-12-05" (ou "" se inválida) */
export function dataBRparaISO(texto) {
  const m = String(texto || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return "";
  const [, d, mes, a] = m;
  const dt = new Date(Number(a), Number(mes) - 1, Number(d));
  if (dt.getDate() !== Number(d) || dt.getMonth() !== Number(mes) - 1) return "";
  return `${a}-${mes}-${d}`;
}
