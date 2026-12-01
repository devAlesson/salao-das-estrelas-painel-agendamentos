/* =====================================================================
   API.JS — A ÚNICA porta de entrada para os dados
   ---------------------------------------------------------------------
   Todas as telas conversam com os dados SOMENTE por aqui.

   HOJE (protótipo): as funções leem e gravam no localStorage.
   DEPOIS (sistema real): cada função vira um fetch() para o back-end
   Node.js. Exemplo:

     // hoje
     export async function listarServicos() { ... ler do localStorage ... }

     // depois
     export async function listarServicos() {
       const r = await fetch("/api/servicos", { credentials: "include" });
       if (!r.ok) throw new Error((await r.json()).erro);
       return r.json();
     }

   Por isso todas as funções já são "async" e devolvem cópias dos dados:
   as telas são escritas como se estivessem falando com um servidor.
   Quando trocarmos este arquivo, as telas não precisam mudar.

   As validações (lançar Error com mensagem) imitam o que o back-end
   vai fazer. No sistema real elas são OBRIGATÓRIAS no servidor.
   ===================================================================== */

import { carregar, salvar, novoId, restaurarDemonstracao, sessao } from "./armazenamento.js";
import * as R from "./regras.js";
import { hojeISO, somarDiasISO, inicioSemana, diasParaAniversario, aniversarioNoMes } from "./datas.js";

const pausa = (ms = 60) => new Promise((r) => setTimeout(r, ms)); // simula a rede
const copia = (x) => structuredClone(x);
const db = () => carregar();
const somenteDigitos = (t) => String(t || "").replace(/\D/g, "");

function exigirDona() {
  if (!sessao.dona.obter()) throw new Error("Acesso restrito à administração.");
}
function exigirCliente() {
  const id = sessao.cliente.obter();
  const c = id && db().clientes.find((x) => x.id === id);
  if (!c) throw new Error("Faça login para continuar.");
  return c;
}
function semSenha(c) { const { senha, ...resto } = c; return resto; }

/* =====================================================================
   SALÃO E CONFIGURAÇÕES
   ===================================================================== */
export async function obterSalao() { await pausa(); return copia(db().salao); }

export async function salvarSalao(dados) {
  exigirDona();
  if (!dados.nome?.trim()) throw new Error("Informe o nome do salão.");
  Object.assign(db().salao, dados, { whatsapp: somenteDigitos(dados.whatsapp) });
  salvar();
}

export async function obterConfig() { await pausa(); return copia(db().config); }

export async function salvarConfig(parcial) {
  exigirDona();
  Object.assign(db().config, parcial);
  salvar();
}

export async function restaurarDados() { restaurarDemonstracao(); }

/* =====================================================================
   LOGIN — CLIENTE
   ===================================================================== */
export async function entrarCliente(whatsapp, senha) {
  await pausa(300);
  const c = db().clientes.find((x) => x.whatsapp === somenteDigitos(whatsapp));
  // Mensagem genérica de propósito: não revelamos se o número existe.
  if (!c || c.senha !== senha) throw new Error("WhatsApp ou senha incorretos.");
  sessao.cliente.definir(c.id);
  return semSenha(copia(c));
}

export async function sairCliente() { sessao.cliente.sair(); }

export async function clienteAtual() {
  const id = sessao.cliente.obter();
  const c = id && db().clientes.find((x) => x.id === id);
  return c ? semSenha(copia(c)) : null;
}

function validarCliente(d, { exigirSenha }) {
  if (!d.nome || d.nome.trim().length < 3) throw new Error("Informe o nome completo.");
  const w = somenteDigitos(d.whatsapp);
  if (w.length < 10 || w.length > 11) throw new Error("WhatsApp inválido. Use DDD + número.");
  if (!d.nascimento) throw new Error("Informe a data de nascimento.");
  if (exigirSenha && (!d.senha || d.senha.length < 6)) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
  const c = d.caracteristicas || {};
  if (!c.tamanho || !c.volume || !c.tipo) throw new Error("Preencha todas as características do cabelo.");
  if (c.quimica?.tem && !c.quimica.qual?.trim()) throw new Error("Informe qual procedimento químico.");
  return w;
}

export async function cadastrarCliente(dados) {
  await pausa(300);
  const w = validarCliente(dados, { exigirSenha: true });
  if (!dados.aceiteLgpd) throw new Error("É preciso autorizar o uso dos dados para concluir o cadastro.");
  if (db().clientes.some((c) => c.whatsapp === w)) throw new Error("Este WhatsApp já tem cadastro. Faça login.");
  const nova = {
    id: novoId(), nome: dados.nome.trim(), whatsapp: w, nascimento: dados.nascimento,
    senha: dados.senha, caracteristicas: dados.caracteristicas, foto: dados.foto || "",
    observacoes: "", aceiteLgpd: true, criadoEm: hojeISO(),
  };
  db().clientes.push(nova);
  salvar();
  sessao.cliente.definir(nova.id);
  return semSenha(copia(nova));
}

/* =====================================================================
   LOGIN — DONA
   ===================================================================== */
export const LOGIN_DEMO_DONA = { usuario: "alda", senha: "estrelas" };

export async function entrarDona(usuario, senha) {
  await pausa(300);
  if (usuario.trim().toLowerCase() !== LOGIN_DEMO_DONA.usuario || senha !== LOGIN_DEMO_DONA.senha)
    throw new Error("Usuário ou senha incorretos.");
  sessao.dona.definir();
}
export async function sairDona() { sessao.dona.sair(); }
export function donaLogada() { return sessao.dona.obter(); }

/* =====================================================================
   SERVIÇOS, COMBOS E PROMOÇÕES
   ===================================================================== */
export async function listarServicos({ somenteAtivos = false } = {}) {
  await pausa();
  return copia(db().servicos.filter((s) => !somenteAtivos || s.ativo));
}

export async function salvarServico(s) {
  exigirDona();
  if (!s.nome?.trim()) throw new Error("Informe o nome do serviço.");
  if (!(s.valorInicial >= 0)) throw new Error("Valor inicial inválido.");
  if (!(s.duracao > 0)) throw new Error("Informe a duração em minutos.");
  const lista = db().servicos;
  if (s.id) Object.assign(lista.find((x) => x.id === s.id), s);
  else lista.push({ ...s, id: novoId() });
  salvar();
}

export async function excluirServico(id) {
  exigirDona();
  const usado = db().agendamentos.some((a) => a.itens.some((i) => i.servicos.includes(id)));
  if (usado) {
    // Não apagamos para não quebrar o histórico: apenas desativamos.
    db().servicos.find((s) => s.id === id).ativo = false;
    salvar();
    return "desativado";
  }
  db().servicos = db().servicos.filter((s) => s.id !== id);
  salvar();
  return "excluido";
}

export async function listarCombos() {
  await pausa();
  return copia(db().combos).map((c) => ({ ...c, preco: R.precoBaseCombo(db(), c) }));
}

export async function salvarCombo(c) {
  exigirDona();
  if (!c.nome?.trim()) throw new Error("Informe o nome do combo.");
  if (!c.servicos?.length || c.servicos.length < 2) throw new Error("Escolha pelo menos 2 serviços.");
  if (!(c.valor > 0)) throw new Error("Informe o valor ou o percentual do combo.");
  if (c.tipo === "percentual" && c.valor >= 100) throw new Error("O percentual precisa ser menor que 100.");
  const lista = db().combos;
  if (c.id) Object.assign(lista.find((x) => x.id === c.id), c);
  else lista.push({ ...c, id: novoId() });
  salvar();
}

export async function excluirCombo(id) {
  exigirDona();
  db().combos = db().combos.filter((c) => c.id !== id);
  salvar();
}

export async function listarPromocoes() {
  await pausa();
  return copia(db().promocoes).map((p) => ({ ...p, usadas: R.vagasUsadas(db(), p.id) }));
}

export async function salvarPromocao(p) {
  exigirDona();
  if (!p.servicoId) throw new Error("Escolha o serviço.");
  if (!(p.percentual > 0 && p.percentual < 100)) throw new Error("O desconto deve estar entre 1% e 99%.");
  if (p.inicio && p.fim && p.fim < p.inicio) throw new Error("A data final é antes da inicial.");
  const lista = db().promocoes;
  if (p.id) Object.assign(lista.find((x) => x.id === p.id), p);
  else lista.push({ ...p, id: novoId() });
  salvar();
}

export async function excluirPromocao(id) {
  exigirDona();
  db().promocoes = db().promocoes.filter((p) => p.id !== id);
  salvar();
}

/* Vitrine da cliente: serviços, combos e promoções vigentes,
   já com o valor estimado para a cliente logada (se houver). */
export async function obterVitrine() {
  await pausa();
  const d = db();
  const cliente = await clienteAtual();
  const hoje = hojeISO();
  const aniversario = cliente ? aniversarioNoMes(cliente.nascimento, hoje) : false;
  const servicos = d.servicos.filter((s) => s.ativo).map((s) => ({
    ...copia(s),
    calculo: R.calcularServico(d, s, cliente?.caracteristicas, { aniversario }),
    promocao: R.promocaoDoServico(d, s.id),
  }));
  const combos = d.combos.filter((c) => R.vigente(c, hoje)).map((c) => ({
    ...copia(c),
    preco: R.precoBaseCombo(d, c),
    nomesServicos: c.servicos.map((id) => d.servicos.find((s) => s.id === id)?.nome).filter(Boolean),
    calculo: R.calcularCombo(d, c, cliente?.caracteristicas, { aniversario }),
  }));
  return { servicos, combos, aniversario, descontoAniversario: d.config.descontoAniversario, logada: !!cliente };
}

export async function calcularPedido(selecao, clienteId = null, data = hojeISO()) {
  const d = db();
  const cliente = clienteId ? d.clientes.find((c) => c.id === clienteId) : await clienteAtual();
  return R.calcularPedido(d, selecao, cliente, data);
}

/* =====================================================================
   AGENDA
   ===================================================================== */
export async function horariosLivres(data, duracao, opcoes = {}) {
  await pausa(80);
  return R.horariosLivres(db(), data, duracao, opcoes);
}

export async function proximosDias(duracao) {
  await pausa(80);
  return R.proximosDiasDisponiveis(db(), duracao);
}

export async function verificarConflitos(data, inicio, duracao, ignorarId = null) {
  return copia(R.conflitos(db(), data, inicio, duracao, ignorarId)).map(comCliente);
}

function comCliente(a) {
  const c = db().clientes.find((x) => x.id === a.clienteId);
  return { ...a, cliente: c ? { id: c.id, nome: c.nome, whatsapp: c.whatsapp, nascimento: c.nascimento } : null,
    expirada: R.solicitacaoExpirada(db(), a) };
}

/** Cliente solicita um horário. O status nasce como "solicitado". */
export async function solicitarAgendamento({ selecao, data, inicio }) {
  await pausa(400);
  const cliente = exigirCliente();
  if (!selecao?.length) throw new Error("Escolha pelo menos um serviço.");
  const pedido = R.calcularPedido(db(), selecao, cliente, data);
  // Revalida o horário NO MOMENTO de gravar: outra cliente pode ter
  // pedido o mesmo horário enquanto esta escolhia.
  const livres = R.horariosLivres(db(), data, pedido.duracao);
  if (!livres.includes(inicio)) throw new Error("Esse horário acabou de ser ocupado. Escolha outro, por favor.");
  const ag = novoAgendamento(cliente, pedido, data, inicio, "solicitado");
  db().agendamentos.push(ag);
  salvar();
  return copia(ag);
}

function novoAgendamento(cliente, pedido, data, inicio, status, encaixe = false) {
  return {
    id: novoId(), clienteId: cliente.id,
    itens: pedido.itens.map((i) => ({ tipo: i.tipo, refId: i.refId, nome: i.nome, valorEstimado: i.valorEstimado, servicos: i.servicos, promocaoId: i.promocaoId })),
    data, inicio, duracao: pedido.duracao, valorEstimado: pedido.total,
    status, encaixe, valorFinal: null, formaPagamento: "", observacao: "",
    caracteristicasNoDia: null, criadoEm: Date.now(), concluidoEm: null,
  };
}

export async function meusAgendamentos() {
  await pausa();
  const c = exigirCliente();
  return copia(db().agendamentos.filter((a) => a.clienteId === c.id))
    .map((a) => ({ ...a, expirada: R.solicitacaoExpirada(db(), a) }))
    .sort((a, b) => (b.data + b.inicio).localeCompare(a.data + a.inicio));
}

/* ---------- Painel ---------- */
export async function listarAgendamentos({ inicio, fim, status } = {}) {
  exigirDona();
  await pausa();
  return db().agendamentos
    .filter((a) => (!inicio || a.data >= inicio) && (!fim || a.data <= fim) && (!status || [].concat(status).includes(a.status)))
    .map((a) => comCliente(copia(a)))
    .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio));
}

export async function obterAgendamento(id) {
  exigirDona();
  const a = db().agendamentos.find((x) => x.id === id);
  if (!a) throw new Error("Agendamento não encontrado.");
  return comCliente(copia(a));
}

export async function criarAgendamentoDona({ clienteId, selecao, data, inicio, permitirEncaixe = false }) {
  exigirDona();
  const cliente = db().clientes.find((c) => c.id === clienteId);
  if (!cliente) throw new Error("Escolha a cliente.");
  if (!selecao?.length) throw new Error("Escolha pelo menos um serviço.");
  if (!data || !inicio) throw new Error("Informe data e horário.");
  const pedido = R.calcularPedido(db(), selecao, cliente, data);
  const choques = R.conflitos(db(), data, inicio, pedido.duracao);
  if (choques.length && !permitirEncaixe) throw new Error("CONFLITO");
  const ag = novoAgendamento(cliente, pedido, data, inicio, "confirmado", choques.length > 0);
  db().agendamentos.push(ag);
  salvar();
  return comCliente(copia(ag));
}

function alterarAgendamento(id, fn) {
  exigirDona();
  const a = db().agendamentos.find((x) => x.id === id);
  if (!a) throw new Error("Agendamento não encontrado.");
  fn(a);
  salvar();
  return comCliente(copia(a));
}

export async function confirmarAgendamento(id) {
  return alterarAgendamento(id, (a) => {
    if (a.status !== "solicitado") throw new Error("Este agendamento não está pendente.");
    const choques = R.conflitos(db(), a.data, a.inicio, a.duracao, a.id).filter((x) => x.status === "confirmado");
    a.encaixe = choques.length > 0;
    a.status = "confirmado";
  });
}
export async function recusarAgendamento(id) {
  return alterarAgendamento(id, (a) => { a.status = "recusado"; });
}
export async function cancelarAgendamento(id) {
  return alterarAgendamento(id, (a) => {
    if (a.status === "concluido") throw new Error("Atendimento já concluído não pode ser cancelado.");
    a.status = "cancelado";
  });
}
export async function remarcarAgendamento(id, data, inicio, permitirEncaixe = false) {
  return alterarAgendamento(id, (a) => {
    const choques = R.conflitos(db(), data, inicio, a.duracao, a.id);
    if (choques.length && !permitirEncaixe) throw new Error("CONFLITO");
    a.data = data; a.inicio = inicio; a.encaixe = choques.length > 0;
    a.status = "confirmado"; a.remarcado = true;
  });
}

/** Finaliza: confirma o valor real, grava no histórico e vira receita. */
export async function finalizarAgendamento(id, { valorFinal, formaPagamento, observacao, caracteristicas }) {
  if (!(valorFinal >= 0)) throw new Error("Informe o valor final.");
  return alterarAgendamento(id, (a) => {
    const cliente = db().clientes.find((c) => c.id === a.clienteId);
    if (caracteristicas) cliente.caracteristicas = caracteristicas;
    a.status = "concluido";
    a.valorFinal = Number(valorFinal);
    a.formaPagamento = formaPagamento || "";
    a.observacao = observacao || "";
    a.caracteristicasNoDia = copia(cliente.caracteristicas);
    a.concluidoEm = Date.now();
  });
}

/** Solicitações pendentes (para o contador e a notificação) */
export async function pendentes() {
  exigirDona();
  return db().agendamentos.filter((a) => a.status === "solicitado").map((a) => comCliente(copia(a)))
    .sort((a, b) => b.criadoEm - a.criadoEm);
}

/* ---------- Bloqueios de agenda ---------- */
export async function listarBloqueios() {
  exigirDona();
  return copia(db().bloqueios).filter((b) => b.data >= hojeISO()).sort((a, b) => a.data.localeCompare(b.data));
}
export async function salvarBloqueio(b) {
  exigirDona();
  if (!b.data) throw new Error("Informe a data.");
  if ((b.inicio && !b.fim) || (!b.inicio && b.fim)) throw new Error("Informe início e fim, ou deixe os dois vazios para bloquear o dia todo.");
  if (b.inicio && b.fim <= b.inicio) throw new Error("O fim precisa ser depois do início.");
  db().bloqueios.push({ ...b, id: novoId() });
  salvar();
}
export async function excluirBloqueio(id) {
  exigirDona();
  db().bloqueios = db().bloqueios.filter((b) => b.id !== id);
  salvar();
}

/* =====================================================================
   CLIENTES
   ===================================================================== */
function estatisticasCliente(id) {
  const ags = db().agendamentos.filter((a) => a.clienteId === id);
  const concl = ags.filter((a) => a.status === "concluido");
  const ultima = concl.map((a) => a.data).sort().pop() || null;
  return {
    atendimentos: concl.length,
    totalGasto: R.round2(concl.reduce((s, a) => s + (a.valorFinal || 0), 0)),
    ultimaVisita: ultima,
    proximo: ags.filter((a) => ["solicitado", "confirmado"].includes(a.status) && a.data >= hojeISO())
      .sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio))[0] || null,
  };
}

export async function listarClientes(busca = "") {
  exigirDona();
  await pausa();
  const t = busca.trim().toLowerCase();
  const dig = somenteDigitos(busca);
  return db().clientes
    .filter((c) => !t || c.nome.toLowerCase().includes(t) || (dig && c.whatsapp.includes(dig)))
    .map((c) => ({ ...semSenha(copia(c)), estatisticas: estatisticasCliente(c.id) }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function obterFichaCliente(id) {
  exigirDona();
  await pausa();
  const c = db().clientes.find((x) => x.id === id);
  if (!c) throw new Error("Cliente não encontrada.");
  const ags = db().agendamentos.filter((a) => a.clienteId === id)
    .sort((a, b) => (b.data + b.inicio).localeCompare(a.data + a.inicio));
  return {
    cliente: semSenha(copia(c)),
    estatisticas: estatisticasCliente(id),
    historico: copia(ags.filter((a) => a.status === "concluido")),
    outros: copia(ags.filter((a) => a.status !== "concluido")),
  };
}

export async function salvarCliente(dados) {
  exigirDona();
  const w = validarCliente(dados, { exigirSenha: false });
  const lista = db().clientes;
  if (lista.some((c) => c.whatsapp === w && c.id !== dados.id)) throw new Error("Já existe uma cliente com este WhatsApp.");
  if (dados.id) {
    const c = lista.find((x) => x.id === dados.id);
    Object.assign(c, { ...dados, whatsapp: w, senha: c.senha });
  } else {
    const senha = gerarSenha();
    lista.push({ ...dados, id: novoId(), whatsapp: w, senha, aceiteLgpd: true, criadoEm: hojeISO(), foto: dados.foto || "", observacoes: dados.observacoes || "" });
    salvar();
    return { senhaTemporaria: senha };
  }
  salvar();
  return {};
}

function gerarSenha() {
  const c = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 6 }, () => c[Math.floor(Math.random() * c.length)]).join("");
}

export async function gerarSenhaTemporaria(id) {
  exigirDona();
  const c = db().clientes.find((x) => x.id === id);
  c.senha = gerarSenha();
  salvar();
  return c.senha;
}

/* =====================================================================
   FINANCEIRO
   ===================================================================== */
export async function listarGastos({ inicio, fim } = {}) {
  exigirDona();
  await pausa();
  return copia(db().gastos.filter((g) => (!inicio || g.data >= inicio) && (!fim || g.data <= fim)))
    .sort((a, b) => b.data.localeCompare(a.data));
}

export async function salvarGasto(g) {
  exigirDona();
  if (!g.data) throw new Error("Informe a data.");
  if (!g.categoria) throw new Error("Escolha a categoria.");
  if (!(g.valor > 0)) throw new Error("Informe um valor maior que zero.");
  const lista = db().gastos;
  if (g.id) Object.assign(lista.find((x) => x.id === g.id), g);
  else lista.push({ ...g, id: novoId() });
  salvar();
}

export async function excluirGasto(id) {
  exigirDona();
  db().gastos = db().gastos.filter((g) => g.id !== id);
  salvar();
}

export async function resumoFinanceiro(inicio, fim) {
  exigirDona();
  await pausa();
  return R.resumoFinanceiro(db(), inicio, fim);
}

/* =====================================================================
   RESUMO DA SEMANA (tela inicial do painel)
   ===================================================================== */
export async function resumoSemana(ref = hojeISO()) {
  exigirDona();
  await pausa();
  const ini = inicioSemana(ref), fim = somarDiasISO(ini, 6);
  const ags = db().agendamentos.filter((a) => a.data >= ini && a.data <= fim).map((a) => comCliente(copia(a)));
  const ativos = ags.filter((a) => ["solicitado", "confirmado", "concluido"].includes(a.status));
  const amanha = somarDiasISO(hojeISO(), 1);
  return {
    inicio: ini, fim,
    confirmados: ags.filter((a) => a.status === "confirmado").length,
    concluidos: ags.filter((a) => a.status === "concluido").length,
    pendentes: db().agendamentos.filter((a) => a.status === "solicitado").length,
    previsto: R.round2(ativos.reduce((s, a) => s + (a.status === "concluido" ? a.valorFinal : a.valorEstimado), 0)),
    agendamentos: ativos.sort((a, b) => (a.data + a.inicio).localeCompare(b.data + b.inicio)),
    expedientes: Object.fromEntries(Array.from({ length: 7 }, (_, i) => { const d = somarDiasISO(ini, i); return [d, !!R.expedienteDoDia(db(), d)]; })),
    lembretesAmanha: db().agendamentos.filter((a) => a.data === amanha && a.status === "confirmado").map((a) => comCliente(copia(a))),
    aniversariantes: db().clientes.filter((c) => diasParaAniversario(c.nascimento) <= 7)
      .map((c) => ({ ...semSenha(copia(c)), dias: diasParaAniversario(c.nascimento) })).sort((a, b) => a.dias - b.dias),
  };
}

/* =====================================================================
   CARROSSEL
   ===================================================================== */
export async function listarCarrossel() {
  exigirDona();
  await pausa();
  return copia(db().carrossel);
}

/** Slides que a cliente vê: ativos, dentro da validade e do público certo */
export async function carrosselDaCliente() {
  await pausa();
  const cliente = await clienteAtual();
  const hoje = hojeISO();
  const aniversariante = cliente && aniversarioNoMes(cliente.nascimento, hoje);
  return copia(db().carrossel.filter((s) => R.vigente(s, hoje) && (s.publico === "todas" || aniversariante)));
}

export async function salvarSlide(s) {
  exigirDona();
  if (!s.imagem) throw new Error("Escolha a imagem do slide.");
  const lista = db().carrossel;
  if (s.id) Object.assign(lista.find((x) => x.id === s.id), s);
  else lista.push({ ...s, id: novoId() });
  salvar();
}

export async function excluirSlide(id) {
  exigirDona();
  db().carrossel = db().carrossel.filter((s) => s.id !== id);
  salvar();
}

export async function moverSlide(id, direcao) {
  exigirDona();
  const lista = db().carrossel;
  const i = lista.findIndex((s) => s.id === id), j = i + direcao;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  salvar();
}

/* =====================================================================
   PORTFÓLIO
   ===================================================================== */
export async function listarPortfolio() {
  await pausa();
  return copia(db().portfolio).map((p) => ({ ...p, servico: db().servicos.find((s) => s.id === p.servicoId)?.nome || "" }));
}

export async function salvarItemPortfolio(p) {
  exigirDona();
  if (!p.imagem) throw new Error("Escolha a foto.");
  if (!p.titulo?.trim()) throw new Error("Dê um título para a foto.");
  const lista = db().portfolio;
  if (p.id) Object.assign(lista.find((x) => x.id === p.id), p);
  else lista.unshift({ ...p, id: novoId() });
  salvar();
}

export async function excluirItemPortfolio(id) {
  exigirDona();
  db().portfolio = db().portfolio.filter((p) => p.id !== id);
  salvar();
}
