/* =====================================================================
   SELOS.JS — etiqueta colorida do status de um agendamento
   ===================================================================== */
const NOMES = { solicitado: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado", recusado: "Recusado" };

export const selo = (status, expirada = false) =>
  `<span class="selo selo-${status}">${expirada ? "Pendente · expirada" : NOMES[status] || status}</span>`;
