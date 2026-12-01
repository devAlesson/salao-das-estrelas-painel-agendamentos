/* =====================================================================
   REGRAS.JS — Regras de negócio do salão
   ---------------------------------------------------------------------
   Aqui ficam os CÁLCULOS: preço estimado, duração, horários livres,
   promoções e o resumo financeiro.

   Estas funções são "puras": recebem dados e devolvem um resultado,
   sem mexer na tela nem no banco. Isso facilita testar e, principalmente,
   MOVER para o back-end depois.

   IMPORTANTE (segurança): no sistema real estes cálculos rodam também
   NO SERVIDOR. O navegador pode mostrar o preço estimado, mas quem
   decide o valor gravado e se o horário está livre é o back-end,
   porque qualquer código que roda no navegador pode ser alterado.
   ===================================================================== */

import { lerData, paraMinutos, paraHora, aniversarioNoMes, somarDiasISO, hojeISO, inicioSemana, dataISO } from "./datas.js";

/* ---------------- Rótulos das características ---------------- */
export const ROTULOS = {
  tamanho: { curto: "Curto", medio: "Médio", longo: "Longo", extraLongo: "Extra longo" },
  tamanhoDescricao: { curto: "Acima dos ombros", medio: "Acima do busto", longo: "Até a cintura", extraLongo: "Abaixo da cintura" },
  volume: { pouco: "Pouco volume", medio: "Volume médio", muito: "Muito volume" },
  tipo: { liso: "Liso", ondulado: "Ondulado", cacheado: "Cacheado", crespo: "Crespo" },
};
export const GRUPOS_ADICIONAIS = [
  { chave: "tamanho", titulo: "Tamanho" },
  { chave: "volume", titulo: "Volume" },
  { chave: "tipo", titulo: "Tipo de cabelo" },
];

export const STATUS = {
  solicitado: "Aguardando confirmação",
  confirmado: "Confirmado",
  concluido: "Concluído",
  cancelado: "Cancelado",
  recusado: "Recusado",
};

export const CATEGORIAS_GASTO = ["Produtos", "Funcionária", "Aluguel", "Energia / Água", "Internet / Telefone", "Equipamentos", "Marketing", "Outros"];
export const FORMAS_PAGAMENTO = ["Pix", "Dinheiro", "Cartão", "Outro"];

/* Status que ocupam a agenda */
const OCUPA = ["solicitado", "confirmado"];

/* ---------------- Vigência (datas de início/fim opcionais) ---------------- */
export function vigente(item, data = hojeISO()) {
  if (!item.ativo) return false;
  if (item.inicio && data < item.inicio) return false;
  if (item.fim && data > item.fim) return false;
  return true;
}

/* ---------------- Promoções ---------------- */
export function vagasUsadas(db, promoId) {
  return db.agendamentos.filter((a) => !["cancelado", "recusado"].includes(a.status)
    && a.itens.some((i) => i.promocaoId === promoId)).length;
}

export function promocaoDoServico(db, servicoId, data = hojeISO()) {
  return db.promocoes.find((p) => p.servicoId === servicoId && vigente(p, data)
    && (!p.vagas || vagasUsadas(db, p.id) < p.vagas)) || null;
}

/* ---------------- Preço e duração ---------------- */
function adicionaisDoCliente(servico, caract) {
  if (!caract) return { valor: 0, minutos: 0, linhas: [] };
  const linhas = [];
  let valor = 0, minutos = 0;
  for (const { chave } of GRUPOS_ADICIONAIS) {
    const op = caract[chave];
    const ad = servico.adicionais?.[chave]?.[op];
    if (ad && (ad.valor || ad.minutos)) {
      valor += ad.valor; minutos += ad.minutos;
      linhas.push({ rotulo: ROTULOS[chave][op], valor: ad.valor, minutos: ad.minutos });
    }
  }
  return { valor, minutos, linhas };
}

/**
 * Calcula um serviço avulso para uma cliente.
 * Regras combinadas com a dona:
 *  - adicionais em R$ conforme as características do cabelo;
 *  - desconto de promoção incide SOMENTE sobre o valor inicial;
 *  - desconto de aniversário pode se somar à promoção.
 */
export function calcularServico(db, servico, caract, { data = hojeISO(), aniversario = false } = {}) {
  const ad = adicionaisDoCliente(servico, caract);
  const promo = promocaoDoServico(db, servico.id, data);
  let base = servico.valorInicial;
  const descontos = [];
  if (promo) {
    const d = round2(base * promo.percentual / 100);
    descontos.push({ rotulo: `Promoção ${promo.percentual}%`, valor: d });
    base -= d;
  }
  if (aniversario && db.config.descontoAniversario) {
    const d = round2(base * db.config.descontoAniversario / 100);
    descontos.push({ rotulo: `Aniversário ${db.config.descontoAniversario}%`, valor: d });
    base -= d;
  }
  return {
    tipo: "servico", refId: servico.id, nome: servico.nome,
    valorInicial: servico.valorInicial, adicionais: ad.linhas, descontos,
    valorEstimado: round2(base + ad.valor),
    duracao: servico.duracao + ad.minutos,
    servicos: [servico.id],
    promocaoId: promo?.id ?? null,
  };
}

export function calcularCombo(db, combo, caract, { aniversario = false } = {}) {
  const lista = combo.servicos.map((id) => db.servicos.find((s) => s.id === id)).filter(Boolean);
  const somaInicial = lista.reduce((s, x) => s + x.valorInicial, 0);
  let base = combo.tipo === "fixo" ? combo.valor : somaInicial * (1 - combo.valor / 100);
  const descontos = [{ rotulo: "Desconto do combo", valor: round2(somaInicial - base) }];
  if (aniversario && db.config.descontoAniversario) {
    const d = round2(base * db.config.descontoAniversario / 100);
    descontos.push({ rotulo: `Aniversário ${db.config.descontoAniversario}%`, valor: d });
    base -= d;
  }
  let adValor = 0, adMin = 0;
  const adicionais = [];
  for (const s of lista) {
    const ad = adicionaisDoCliente(s, caract);
    adValor += ad.valor; adMin += ad.minutos;
    ad.linhas.forEach((l) => adicionais.push({ ...l, rotulo: `${s.nome}: ${l.rotulo}` }));
  }
  return {
    tipo: "combo", refId: combo.id, nome: combo.nome,
    valorInicial: somaInicial, adicionais, descontos,
    valorEstimado: round2(base + adValor),
    duracao: lista.reduce((s, x) => s + x.duracao, 0) + adMin,
    servicos: lista.map((s) => s.id),
    promocaoId: null,
  };
}

/** Valor "a partir de" de um combo (sem adicionais) */
export function precoBaseCombo(db, combo) {
  const soma = combo.servicos.reduce((s, id) => s + (db.servicos.find((x) => x.id === id)?.valorInicial || 0), 0);
  return { de: soma, por: round2(combo.tipo === "fixo" ? combo.valor : soma * (1 - combo.valor / 100)) };
}

/**
 * Calcula o pedido inteiro: vários serviços e/ou combos.
 * selecao = [{ tipo: "servico" | "combo", id }]
 */
export function calcularPedido(db, selecao, cliente, data = hojeISO()) {
  const caract = cliente?.caracteristicas || null;
  const aniversario = cliente ? aniversarioNoMes(cliente.nascimento, data) : false;
  const itens = selecao.map((s) => {
    if (s.tipo === "combo") {
      const c = db.combos.find((x) => x.id === s.id);
      return c ? calcularCombo(db, c, caract, { aniversario }) : null;
    }
    const sv = db.servicos.find((x) => x.id === s.id);
    return sv ? calcularServico(db, sv, caract, { data, aniversario }) : null;
  }).filter(Boolean);
  return {
    itens,
    total: round2(itens.reduce((s, i) => s + i.valorEstimado, 0)),
    duracao: itens.reduce((s, i) => s + i.duracao, 0),
    aniversario,
  };
}

/* ---------------- Agenda e horários livres ---------------- */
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

/** Expediente do dia (considerando bloqueio de dia inteiro) */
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
  if (paraCliente) {
    if (data < hoje || data > somarDiasISO(hoje, cfg.diasMaximos)) return [];
  }
  const h = expedienteDoDia(db, data);
  if (!h || !duracao) return [];
  const ini = paraMinutos(h.inicio), fim = paraMinutos(h.fim);
  const pIni = paraMinutos(h.pausaInicio), pFim = paraMinutos(h.pausaFim);
  const bloqueiosParciais = db.bloqueios.filter((b) => b.data === data && b.inicio)
    .map((b) => [paraMinutos(b.inicio), paraMinutos(b.fim)]);
  const ocupados = db.agendamentos.filter((a) => a.data === data && a.id !== ignorarId && ocupaAgenda(db, a))
    .map((a) => [paraMinutos(a.inicio), paraMinutos(a.inicio) + a.duracao]);
  if (pIni != null && pFim != null && pFim > pIni) ocupados.push([pIni, pFim]);
  ocupados.push(...bloqueiosParciais);

  let minimo = -1;
  if (paraCliente && data === hoje) {
    const agora = new Date();
    minimo = agora.getHours() * 60 + agora.getMinutes() + cfg.antecedenciaHoras * 60;
  }
  const livres = [];
  for (let t = ini; t + duracao <= fim; t += cfg.intervaloSlots) {
    if (t < minimo) continue;
    const choca = ocupados.some(([a, b]) => t < b && t + duracao > a);
    if (!choca) livres.push(paraHora(t));
  }
  return livres;
}

/** Datas dos próximos dias em que a cliente pode agendar (com ao menos 1 horário) */
export function proximosDiasDisponiveis(db, duracao) {
  const dias = [];
  for (let i = 0; i <= db.config.diasMaximos; i++) {
    const d = somarDiasISO(hojeISO(), i);
    dias.push({ data: d, livres: horariosLivres(db, d, duracao).length });
  }
  return dias;
}

/* ---------------- Financeiro ---------------- */
export function receitasDoPeriodo(db, inicio, fim) {
  return db.agendamentos.filter((a) => a.status === "concluido" && a.data >= inicio && a.data <= fim);
}

export function reservaProdutos(db, fim) {
  const f = db.config.financeiro;
  if (f.reservaModo === "fixo") return Number(f.reservaFixa) || 0;
  // média semanal dos gastos com produtos nas 4 semanas que terminam em `fim`
  const ini = somarDiasISO(fim, -27);
  const soma = db.gastos.filter((g) => g.categoria === "Produtos" && g.data >= ini && g.data <= fim)
    .reduce((s, g) => s + g.valor, 0);
  return round2(soma / 4);
}

export function resumoFinanceiro(db, inicio, fim) {
  const atend = receitasDoPeriodo(db, inicio, fim);
  const gastos = db.gastos.filter((g) => g.data >= inicio && g.data <= fim);
  const faturamento = round2(atend.reduce((s, a) => s + (a.valorFinal || 0), 0));
  const totalGastos = round2(gastos.reduce((s, g) => s + g.valor, 0));
  const lucro = round2(faturamento - totalGastos);

  // Faturamento por serviço: o valor final é dividido entre os itens
  // proporcionalmente ao estimado; dentro de um combo, igualmente.
  const porServico = new Map();
  for (const a of atend) {
    const somaEst = a.itens.reduce((s, i) => s + i.valorEstimado, 0) || 1;
    for (const it of a.itens) {
      const parte = (a.valorFinal || 0) * (it.valorEstimado / somaEst) / it.servicos.length;
      for (const sid of it.servicos) {
        const nome = db.servicos.find((s) => s.id === sid)?.nome || it.nome;
        const r = porServico.get(sid) || { servicoId: sid, nome, qtd: 0, faturamento: 0 };
        r.qtd += 1; r.faturamento += parte;
        porServico.set(sid, r);
      }
    }
  }
  const servicos = [...porServico.values()].map((r) => ({ ...r, faturamento: round2(r.faturamento) }));

  const porCategoria = {};
  gastos.forEach((g) => { porCategoria[g.categoria] = (porCategoria[g.categoria] || 0) + g.valor; });

  const porDia = {};
  atend.forEach((a) => { porDia[a.data] = (porDia[a.data] || 0) + (a.valorFinal || 0); });

  const formas = {};
  atend.forEach((a) => { const f = a.formaPagamento || "Não informado"; formas[f] = (formas[f] || 0) + (a.valorFinal || 0); });

  const reserva = reservaProdutos(db, fim);
  const disponivel = Math.max(0, round2(lucro - reserva));
  const pct = Number(db.config.financeiro.percentualRetirada) || 0;
  const retirada = round2(disponivel * pct / 100);

  return {
    faturamento, totalGastos, lucro,
    margem: faturamento ? round2(lucro / faturamento * 100) : 0,
    atendimentos: atend.length,
    clientesAtendidas: new Set(atend.map((a) => a.clienteId)).size,
    ticketMedio: atend.length ? round2(faturamento / atend.length) : 0,
    maisFeitos: [...servicos].sort((a, b) => b.qtd - a.qtd),
    maisFaturam: [...servicos].sort((a, b) => b.faturamento - a.faturamento),
    porCategoria: Object.entries(porCategoria).map(([categoria, valor]) => ({ categoria, valor: round2(valor) })).sort((a, b) => b.valor - a.valor),
    porDia,
    formas: Object.entries(formas).map(([forma, valor]) => ({ forma, valor: round2(valor) })).sort((a, b) => b.valor - a.valor),
    reserva, disponivel, percentualRetirada: pct, retirada,
    ficaNoSalao: round2(disponivel - retirada),
  };
}

/** Período a partir de um filtro rápido */
export function periodoDoFiltro(tipo, ref = hojeISO()) {
  if (tipo === "dia") return [ref, ref];
  if (tipo === "semana") { const i = inicioSemana(ref); return [i, somarDiasISO(i, 6)]; }
  if (tipo === "mes") { const d = lerData(ref); return [dataISO(new Date(d.getFullYear(), d.getMonth(), 1)), dataISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; }
  if (tipo === "ano") return [`${ref.slice(0, 4)}-01-01`, `${ref.slice(0, 4)}-12-31`];
  return [ref, ref];
}

export function round2(n) { return Math.round(n * 100) / 100; }
