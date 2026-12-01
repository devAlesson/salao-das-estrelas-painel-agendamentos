/* =====================================================================
   FINANCEIRO.JS — faturamento, gastos, lucro e divisão do lucro
   ---------------------------------------------------------------------
     Lucro líquido = faturamento − gastos
     Disponível    = lucro − reserva para os produtos da próxima semana
     Retirada      = X% do disponível (para a dona)
     Caixa         = o restante (fica no salão)
   ===================================================================== */
import { lerData, dataISO, somarDiasISO, inicioSemana } from "../utils/datas.js";
import { round2 } from "./precos.js";

export function reservaProdutos(db, fim) {
  const f = db.config.financeiro;
  if (f.reservaModo === "fixo") return Number(f.reservaFixa) || 0;
  const ini = somarDiasISO(fim, -27); // média das 4 semanas que terminam em `fim`
  const soma = db.gastos.filter((g) => g.categoria === "Produtos" && g.data >= ini && g.data <= fim).reduce((s, g) => s + g.valor, 0);
  return round2(soma / 4);
}

export function resumoFinanceiro(db, inicio, fim) {
  const atend = db.agendamentos.filter((a) => a.status === "concluido" && a.data >= inicio && a.data <= fim);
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
  const somar = (lista, chave, valor) => {
    const m = {};
    lista.forEach((x) => { m[chave(x)] = (m[chave(x)] || 0) + valor(x); });
    return Object.entries(m).map(([nome, v]) => ({ nome, valor: round2(v) })).sort((a, b) => b.valor - a.valor);
  };

  const reserva = reservaProdutos(db, fim);
  const disponivel = Math.max(0, round2(lucro - reserva));
  const pct = Number(db.config.financeiro.percentualRetirada) || 0;
  const retirada = round2(disponivel * pct / 100);

  return {
    inicio, fim, faturamento, totalGastos, lucro,
    margem: faturamento ? round2(lucro / faturamento * 100) : 0,
    atendimentos: atend.length,
    clientesAtendidas: new Set(atend.map((a) => a.clienteId)).size,
    ticketMedio: atend.length ? round2(faturamento / atend.length) : 0,
    maisFeitos: [...servicos].sort((a, b) => b.qtd - a.qtd),
    maisFaturam: [...servicos].sort((a, b) => b.faturamento - a.faturamento),
    porCategoria: somar(gastos, (g) => g.categoria, (g) => g.valor),
    formas: somar(atend, (a) => a.formaPagamento || "Não informado", (a) => a.valorFinal || 0),
    serie: serieDoPeriodo(atend, inicio, fim),
    reserva, disponivel, percentualRetirada: pct, retirada,
    caixa: round2(disponivel - retirada),
  };
}

/** Série para o gráfico: por dia (até 62 dias) ou por mês */
function serieDoPeriodo(atend, inicio, fim) {
  const dias = Math.round((lerData(fim) - lerData(inicio)) / 86400000) + 1;
  const porDia = {};
  atend.forEach((a) => { porDia[a.data] = (porDia[a.data] || 0) + (a.valorFinal || 0); });
  if (dias <= 62) {
    return { tipo: "dia", pontos: Array.from({ length: dias }, (_, i) => { const d = somarDiasISO(inicio, i); return { chave: d, valor: porDia[d] || 0 }; }) };
  }
  const meses = {};
  for (let d = inicio; d <= fim; d = somarDiasISO(d, 1)) meses[d.slice(0, 7)] = meses[d.slice(0, 7)] || 0;
  Object.entries(porDia).forEach(([d, v]) => { meses[d.slice(0, 7)] += v; });
  return { tipo: "mes", pontos: Object.keys(meses).sort().map((m) => ({ chave: m, valor: meses[m] })) };
}

/** Período a partir de um filtro rápido */
export function periodoDoFiltro(tipo, ref) {
  const d = lerData(ref);
  if (tipo === "dia") return [ref, ref];
  if (tipo === "semana") { const i = inicioSemana(ref); return [i, somarDiasISO(i, 6)]; }
  if (tipo === "mes") return [dataISO(new Date(d.getFullYear(), d.getMonth(), 1)), dataISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
  if (tipo === "ano") return [`${ref.slice(0, 4)}-01-01`, `${ref.slice(0, 4)}-12-31`];
  return [ref, ref];
}

/** Período anterior de mesmo tamanho (para comparar) */
export function periodoAnterior(tipo, inicio, fim) {
  if (tipo === "mes") return periodoDoFiltro("mes", somarDiasISO(inicio, -1));
  if (tipo === "ano") return periodoDoFiltro("ano", somarDiasISO(inicio, -1));
  const dias = Math.round((lerData(fim) - lerData(inicio)) / 86400000) + 1;
  return [somarDiasISO(inicio, -dias), somarDiasISO(inicio, -1)];
}
