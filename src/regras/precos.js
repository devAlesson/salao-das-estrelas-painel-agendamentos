/* =====================================================================
   PRECOS.JS — valor e duração de serviços, combos e promoções
   ---------------------------------------------------------------------
   Regras combinadas com a dona:
   - cada serviço tem valor inicial + adicionais por característica
     (tamanho, volume, tipo). Química NÃO gera adicional;
   - na escolha a cliente vê só o VALOR INICIAL; no resumo aparece
     uma linha por característica (inclusive as de R$ 0,00);
   - promoção: % sobre o valor inicial;
   - desconto de aniversário pode se somar à promoção.

   Funções "puras": recebem dados e devolvem resultado. No sistema real
   elas rodam também no BACK-END, que é quem decide o valor gravado.
   ===================================================================== */
import { ROTULOS, GRUPOS_ADICIONAIS } from "./rotulos.js";
import { hojeISO, aniversarioNoMes } from "../utils/datas.js";

export const round2 = (n) => Math.round(n * 100) / 100;

/** Item ativo e dentro das datas de início/fim (opcionais) */
export function vigente(item, data = hojeISO()) {
  if (!item.ativo) return false;
  if (item.inicio && data < item.inicio) return false;
  if (item.fim && data > item.fim) return false;
  return true;
}

export function vagasUsadas(db, promoId) {
  return db.agendamentos.filter((a) => !["cancelado", "recusado"].includes(a.status)
    && a.itens.some((i) => i.promocaoId === promoId)).length;
}

export function promocaoDoServico(db, servicoId, data = hojeISO()) {
  return db.promocoes.find((p) => p.servicoId === servicoId && vigente(p, data)
    && (!p.vagas || vagasUsadas(db, p.id) < p.vagas)) || null;
}

/** Uma linha por característica, inclusive as que somam R$ 0 */
function adicionaisDoCliente(servico, caract, prefixo = "") {
  const linhas = [];
  let valor = 0, minutos = 0;
  if (!caract) return { valor, minutos, linhas };
  for (const { chave, titulo } of GRUPOS_ADICIONAIS) {
    const op = caract[chave];
    const ad = servico.adicionais?.[chave]?.[op] || { valor: 0, minutos: 0 };
    valor += ad.valor; minutos += ad.minutos;
    const nomeOp = chave === "volume" ? ROTULOS.volumeCurto[op] : ROTULOS[chave][op];
    linhas.push({ rotulo: `${prefixo}${titulo} · ${nomeOp}`, valor: ad.valor, minutos: ad.minutos });
  }
  return { valor, minutos, linhas };
}

export function calcularServico(db, servico, caract, { data = hojeISO(), aniversario = false } = {}) {
  const ad = adicionaisDoCliente(servico, caract);
  const promo = promocaoDoServico(db, servico.id, data);
  let base = servico.valorInicial;
  const descontos = [];
  if (promo) {
    const d = round2(base * promo.percentual / 100);
    descontos.push({ rotulo: `Promoção · ${promo.percentual}% no valor inicial`, valor: d });
    base -= d;
  }
  if (aniversario && db.config.descontoAniversario) {
    const d = round2(base * db.config.descontoAniversario / 100);
    descontos.push({ rotulo: `Aniversário · ${db.config.descontoAniversario}% no valor inicial`, valor: d, aniversario: true });
    base -= d;
  }
  return {
    tipo: "servico", refId: servico.id, nome: servico.nome,
    valorInicial: servico.valorInicial, adicionais: ad.linhas, descontos,
    subtotal: round2(servico.valorInicial + ad.valor),
    valorEstimado: round2(base + ad.valor),
    duracao: servico.duracao + ad.minutos,
    servicos: [servico.id], promocaoId: promo?.id ?? null, promocao: promo,
  };
}

export function calcularCombo(db, combo, caract, { aniversario = false } = {}) {
  const lista = combo.servicos.map((id) => db.servicos.find((s) => s.id === id)).filter(Boolean);
  const somaInicial = lista.reduce((s, x) => s + x.valorInicial, 0);
  const precoCombo = round2(combo.tipo === "fixo" ? combo.valor : somaInicial * (1 - combo.valor / 100));
  let base = precoCombo;
  const descontos = [];
  if (aniversario && db.config.descontoAniversario) {
    const d = round2(base * db.config.descontoAniversario / 100);
    descontos.push({ rotulo: `Aniversário · ${db.config.descontoAniversario}% no valor inicial`, valor: d, aniversario: true });
    base -= d;
  }
  let adValor = 0, adMin = 0;
  const adicionais = [];
  for (const s of lista) {
    const ad = adicionaisDoCliente(s, caract, `${s.nome} · `);
    adValor += ad.valor; adMin += ad.minutos;
    adicionais.push(...ad.linhas);
  }
  return {
    tipo: "combo", refId: combo.id, nome: combo.nome,
    valorInicial: precoCombo, valorSeparado: somaInicial, adicionais, descontos,
    subtotal: round2(precoCombo + adValor),
    valorEstimado: round2(base + adValor),
    duracao: lista.reduce((s, x) => s + x.duracao, 0) + adMin,
    servicos: lista.map((s) => s.id), promocaoId: null,
  };
}

/** "De R$ X por R$ Y" de um combo, sem adicionais */
export function precoBaseCombo(db, combo) {
  const soma = combo.servicos.reduce((s, id) => s + (db.servicos.find((x) => x.id === id)?.valorInicial || 0), 0);
  return { de: soma, por: round2(combo.tipo === "fixo" ? combo.valor : soma * (1 - combo.valor / 100)) };
}

/** Pedido inteiro. selecao = [{ tipo: "servico" | "combo", id }] */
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
