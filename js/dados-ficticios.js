/* =====================================================================
   DADOS-FICTICIOS.JS — Dados de demonstração do protótipo
   ---------------------------------------------------------------------
   Gera um "banco de dados" falso, com datas calculadas a partir de HOJE.
   Assim a demonstração sempre parece atual: há atendimentos na semana,
   solicitações pendentes, histórico e financeiro dos últimos meses.

   No sistema real este arquivo deixa de existir: os dados virão do
   MySQL, através do back-end em Node.js.

   A estrutura de cada lista abaixo é praticamente a mesma das tabelas
   que vamos criar no banco. Por isso ela já serve de rascunho da
   modelagem.
   ===================================================================== */

import { dataISO, adicionarDias } from "./datas.js";

/* Gerador de números "aleatórios" com semente fixa.
   Com a mesma semente, os dados gerados são sempre os mesmos,
   o que deixa a demonstração previsível. */
function criarAleatorio(semente) {
  return function () {
    semente |= 0; semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Tabela de adicionais vazia: usada como modelo para cada serviço */
export function adicionaisVazios() {
  const zero = () => ({ valor: 0, minutos: 0 });
  return {
    tamanho: { curto: zero(), medio: zero(), longo: zero(), extraLongo: zero() },
    volume: { pouco: zero(), medio: zero(), muito: zero() },
    tipo: { liso: zero(), ondulado: zero(), cacheado: zero(), crespo: zero() },
  };
}

function adicionais(def) {
  const a = adicionaisVazios();
  for (const grupo in def) for (const op in def[grupo]) {
    const [valor, minutos = 0] = def[grupo][op];
    a[grupo][op] = { valor, minutos };
  }
  return a;
}

export const MENSAGENS_PADRAO = {
  confirmacao: "Olá, {nome}! ✨ Seu horário no Salão das Estrelas está CONFIRMADO: {servicos}, dia {data} às {hora}. Te espero!",
  remarcacao: "Olá, {nome}! Seu horário foi REMARCADO para {data} às {hora} ({servicos}). Qualquer dúvida é só chamar. ✨",
  cancelamento: "Olá, {nome}. Seu horário de {data} às {hora} ({servicos}) foi CANCELADO. Quando quiser, é só agendar de novo pelo site. 💛",
  recusa: "Olá, {nome}! Infelizmente não consigo te atender em {data} às {hora}. Pode escolher outro horário no site? 💛",
  lembrete: "Oi, {nome}! Passando para lembrar do seu horário amanhã, {data} às {hora} ({servicos}). Até lá! ✨",
  aniversario: "Feliz aniversário, {nome}! 🎉👑 Neste mês você tem {desconto}% de desconto em qualquer serviço do Salão das Estrelas. Agende pelo site!",
};

export function gerarDadosIniciais() {
  const rnd = criarAleatorio(20261130);
  const escolher = (lista) => lista[Math.floor(rnd() * lista.length)];
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  let proximoId = 1;
  const id = () => proximoId++;

  /* ---------------- Dados do salão ---------------- */
  const salao = {
    nome: "Salão das Estrelas",
    profissional: "Alda Sidonio",
    subtitulo: "Cabeleireira e terapeuta capilar",
    whatsapp: "91900000000", // FICTÍCIO: trocar pelo número real
    endereco: "Endereço a confirmar",
    cidade: "Muaná – PA",
    referencia: "Ponto de referência a confirmar",
    instagram: "@salaodasestrelas",
    mapaUrl: "",
  };

  /* ---------------- Configurações ---------------- */
  const diaUtil = { ativo: true, inicio: "08:00", fim: "18:00", pausaInicio: "12:00", pausaFim: "13:00" };
  const config = {
    // 0 = domingo ... 6 = sábado
    horarios: {
      0: { ativo: false, inicio: "08:00", fim: "12:00", pausaInicio: "", pausaFim: "" },
      1: { ativo: false, inicio: "08:00", fim: "18:00", pausaInicio: "12:00", pausaFim: "13:00" },
      2: { ...diaUtil }, 3: { ...diaUtil }, 4: { ...diaUtil }, 5: { ...diaUtil },
      6: { ativo: true, inicio: "08:00", fim: "16:00", pausaInicio: "12:00", pausaFim: "13:00" },
    },
    intervaloSlots: 30,       // de quantos em quantos minutos aparecem os horários
    antecedenciaHoras: 2,     // cliente não pode pedir horário com menos de X horas
    diasMaximos: 30,          // até quantos dias à frente pode agendar
    prazoPendenteHoras: 24,   // solicitação pendente segura o horário por X horas
    descontoAniversario: 15,  // % no mês do aniversário
    financeiro: {
      reservaModo: "media",   // "media" (média dos gastos com produtos) ou "fixo"
      reservaFixa: 300,
      percentualRetirada: 70, // % do disponível que a dona pode tirar
    },
    mensagens: { ...MENSAGENS_PADRAO },
    tiposCabelo: {
      liso: "img/cabelos/liso.svg",
      ondulado: "img/cabelos/ondulado.svg",
      cacheado: "img/cabelos/cacheado.svg",
      crespo: "img/cabelos/crespo.svg",
    },
    notificacaoUltimaVista: 0,
  };

  /* ---------------- Serviços ---------------- */
  const servicos = [
    { nome: "Escova", descricao: "Escova lisa ou modelada, com finalização e brilho.", valorInicial: 40, duracao: 50,
      adicionais: adicionais({ tamanho: { medio: [10, 10], longo: [20, 20], extraLongo: [35, 30] }, volume: { medio: [5], muito: [15, 10] }, tipo: { cacheado: [10, 10], crespo: [15, 15] } }) },
    { nome: "Corte feminino", descricao: "Corte personalizado de acordo com o formato do rosto.", valorInicial: 50, duracao: 40,
      adicionais: adicionais({ tamanho: { longo: [10], extraLongo: [20, 10] }, volume: { muito: [10, 10] }, tipo: { cacheado: [10, 10], crespo: [10, 10] } }) },
    { nome: "Hidratação", descricao: "Hidratação profunda com máscara e finalização.", valorInicial: 60, duracao: 60,
      adicionais: adicionais({ tamanho: { medio: [10], longo: [20, 10], extraLongo: [35, 20] }, volume: { muito: [15, 10] } }) },
    { nome: "Cauterização", descricao: "Reconstrução dos fios danificados, devolvendo força e brilho.", valorInicial: 120, duracao: 90,
      adicionais: adicionais({ tamanho: { medio: [20, 10], longo: [40, 20], extraLongo: [60, 30] }, volume: { muito: [20, 15] } }) },
    { nome: "Progressiva", descricao: "Alisamento com redução de volume e frizz.", valorInicial: 180, duracao: 180,
      adicionais: adicionais({ tamanho: { medio: [40, 20], longo: [80, 40], extraLongo: [120, 60] }, volume: { medio: [20, 10], muito: [50, 30] }, tipo: { cacheado: [30, 20], crespo: [50, 30] } }) },
    { nome: "Coloração", descricao: "Coloração completa com produtos profissionais.", valorInicial: 120, duracao: 120,
      adicionais: adicionais({ tamanho: { medio: [30], longo: [60, 20], extraLongo: [90, 30] }, volume: { muito: [30, 15] } }) },
    { nome: "Mechas / Luzes", descricao: "Mechas, luzes ou morena iluminada.", valorInicial: 250, duracao: 240,
      adicionais: adicionais({ tamanho: { medio: [50, 30], longo: [100, 60], extraLongo: [150, 90] }, volume: { muito: [50, 30] } }) },
    { nome: "Terapia capilar", descricao: "Avaliação do couro cabeludo e tratamento para queda, oleosidade ou caspa.", valorInicial: 90, duracao: 60,
      adicionais: adicionais({}) },
    { nome: "Definição de cachos", descricao: "Fitagem e definição para cachos marcados e sem frizz.", valorInicial: 70, duracao: 60,
      adicionais: adicionais({ tamanho: { medio: [15, 10], longo: [30, 20], extraLongo: [45, 30] }, volume: { muito: [15, 15] } }) },
  ].map((s) => ({ id: id(), ativo: true, ...s }));
  const sv = (nome) => servicos.find((s) => s.nome === nome);

  /* ---------------- Combos e promoções ---------------- */
  const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  const combos = [
    { id: id(), nome: "Combo Rainha", descricao: "Escova + Hidratação + Corte. O cuidado completo.",
      servicos: [sv("Escova").id, sv("Hidratação").id, sv("Corte feminino").id], tipo: "fixo", valor: 125,
      inicio: dataISO(inicioMes), fim: dataISO(adicionarDias(fimMes, 31)), ativo: true },
    { id: id(), nome: "Combo Brilho", descricao: "Hidratação + Escova com 10% de desconto.",
      servicos: [sv("Hidratação").id, sv("Escova").id], tipo: "percentual", valor: 10,
      inicio: dataISO(inicioMes), fim: "", ativo: true },
  ];
  const promocoes = [
    { id: id(), servicoId: sv("Cauterização").id, percentual: 20, inicio: dataISO(inicioMes), fim: dataISO(fimMes), vagas: 10, ativo: true },
  ];

  /* ---------------- Clientes ---------------- */
  const nomes = [
    "Ana Beatriz Costa", "Juliana Ferreira", "Camila Rodrigues", "Fernanda Alves", "Patrícia Souza",
    "Larissa Gomes", "Bruna Martins", "Aline Pereira", "Débora Lima", "Raquel Nascimento",
    "Tatiane Moraes", "Priscila Cardoso", "Vanessa Ribeiro", "Gabriela Pinheiro",
  ];
  const tamanhos = ["curto", "medio", "longo", "extraLongo"];
  const volumes = ["pouco", "medio", "muito"];
  const tipos = ["liso", "ondulado", "cacheado", "crespo"];
  const quimicas = ["Progressiva", "Coloração", "Luzes / mechas", "Relaxamento"];
  const clientes = nomes.map((nome, i) => {
    // Algumas aniversariantes nesta semana e neste mês, para a demonstração
    let nasc;
    if (i === 1) nasc = adicionarDias(hoje, 2);
    else if (i === 4) nasc = adicionarDias(hoje, 9);
    else nasc = new Date(hoje.getFullYear(), Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27));
    nasc.setFullYear(1975 + Math.floor(rnd() * 30));
    const temQuimica = rnd() < 0.45;
    return {
      id: id(),
      nome,
      whatsapp: `9199${String(1000000 + i * 7311).slice(0, 7)}`,
      nascimento: dataISO(nasc),
      senha: "123456", // PROTÓTIPO! No sistema real a senha é guardada como hash (bcrypt).
      caracteristicas: {
        tamanho: escolher(tamanhos),
        volume: escolher(volumes),
        tipo: escolher(tipos),
        quimica: { tem: temQuimica, qual: temQuimica ? escolher(quimicas) : "" },
      },
      foto: "",
      observacoes: i === 2 ? "Couro cabeludo sensível — evitar produtos com amônia." : "",
      aceiteLgpd: true,
      criadoEm: dataISO(adicionarDias(hoje, -120 + i * 3)),
    };
  });
  // Cliente de demonstração para entrar na área da cliente
  clientes[0].whatsapp = "91999990001";
  clientes[0].caracteristicas = { tamanho: "longo", volume: "medio", tipo: "ondulado", quimica: { tem: true, qual: "Coloração" } };

  /* ---------------- Agendamentos ---------------- */
  const agendamentos = [];
  const comuns = ["Escova", "Escova", "Hidratação", "Corte feminino", "Cauterização", "Terapia capilar",
    "Definição de cachos", "Coloração", "Progressiva", "Mechas / Luzes"].map(sv);
  const formas = ["Pix", "Pix", "Dinheiro", "Cartão"];
  const paraMin = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const paraHora = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  function estimar(servico, c) {
    const a = servico.adicionais;
    const partes = [a.tamanho[c.tamanho], a.volume[c.volume], a.tipo[c.tipo]];
    return {
      valor: servico.valorInicial + partes.reduce((s, p) => s + p.valor, 0),
      duracao: servico.duracao + partes.reduce((s, p) => s + p.minutos, 0),
    };
  }

  for (let d = -63; d <= 7; d++) {
    const dia = adicionarDias(hoje, d);
    const h = config.horarios[dia.getDay()];
    if (!h.ativo) continue;
    let minuto = paraMin(h.inicio) + (rnd() < 0.5 ? 0 : 30);
    const fim = paraMin(h.fim);
    const qtd = d > 0 ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < qtd; k++) {
      const cliente = escolher(clientes);
      const servico = escolher(comuns);
      const est = estimar(servico, cliente.caracteristicas);
      // pula a pausa do almoço
      if (h.pausaInicio && minuto < paraMin(h.pausaFim) && minuto + est.duracao > paraMin(h.pausaInicio)) minuto = paraMin(h.pausaFim);
      if (minuto + est.duracao > fim) continue; // não coube: tenta outro serviço
      let status;
      if (d < 0) status = rnd() < 0.08 ? "cancelado" : "concluido";
      else if (d === 0) status = minuto < 12 * 60 ? "concluido" : "confirmado";
      else status = rnd() < 0.3 ? "solicitado" : "confirmado";
      const valorFinal = status === "concluido" ? Math.round((est.valor + (rnd() < 0.3 ? 10 : 0)) / 5) * 5 : null;
      agendamentos.push({
        id: id(),
        clienteId: cliente.id,
        itens: [{ tipo: "servico", refId: servico.id, nome: servico.nome, valorEstimado: est.valor, servicos: [servico.id] }],
        data: dataISO(dia),
        inicio: paraHora(minuto),
        duracao: est.duracao,
        valorEstimado: est.valor,
        status,
        encaixe: false,
        valorFinal,
        formaPagamento: status === "concluido" ? escolher(formas) : "",
        observacao: status === "concluido" && rnd() < 0.2 ? "Cliente pediu para usar menos finalizador." : "",
        caracteristicasNoDia: status === "concluido" ? structuredClone(cliente.caracteristicas) : null,
        criadoEm: adicionarDias(dia, -3).getTime(),
        concluidoEm: status === "concluido" ? dia.getTime() : null,
      });
      minuto += est.duracao + (rnd() < 0.5 ? 0 : 30);
      minuto = Math.ceil(minuto / 30) * 30;
    }
  }
  // Uma solicitação "recém-chegada" para o painel mostrar como nova
  const pend = agendamentos.filter((a) => a.status === "solicitado");
  if (pend.length) pend[pend.length - 1].criadoEm = Date.now() - 20 * 60 * 1000;

  /* ---------------- Gastos ---------------- */
  const gastos = [];
  for (let semana = 0; semana < 10; semana++) {
    const dia = adicionarDias(hoje, -semana * 7 - 1);
    gastos.push({ id: id(), data: dataISO(dia), categoria: "Produtos", descricao: "Reposição semanal de produtos", valor: 220 + Math.round(rnd() * 16) * 10 });
  }
  for (let m = 0; m < 3; m++) {
    const base = new Date(hoje.getFullYear(), hoje.getMonth() - m, 5);
    if (base > hoje) continue;
    gastos.push({ id: id(), data: dataISO(base), categoria: "Aluguel", descricao: "Aluguel do espaço", valor: 600 });
    gastos.push({ id: id(), data: dataISO(adicionarDias(base, 5)), categoria: "Funcionária", descricao: "Pagamento da auxiliar", valor: 1200 });
    gastos.push({ id: id(), data: dataISO(adicionarDias(base, 7)), categoria: "Energia / Água", descricao: "Conta de energia", valor: 160 + Math.round(rnd() * 6) * 10 });
    gastos.push({ id: id(), data: dataISO(adicionarDias(base, 8)), categoria: "Internet / Telefone", descricao: "Internet", valor: 99 });
  }
  gastos.push({ id: id(), data: dataISO(adicionarDias(hoje, -20)), categoria: "Equipamentos", descricao: "Secador novo", valor: 389 });
  gastos.push({ id: id(), data: dataISO(adicionarDias(hoje, -12)), categoria: "Marketing", descricao: "Impulsionamento Instagram", valor: 50 });

  /* ---------------- Carrossel ---------------- */
  const carrossel = [
    { id: id(), imagem: "img/carrossel/combo-rainha.svg", titulo: "Combo Rainha", link: { tipo: "combo", id: combos[0].id }, publico: "todas", inicio: "", fim: "", ativo: true },
    { id: id(), imagem: "img/carrossel/aniversario.svg", titulo: "Promoção de aniversário", link: { tipo: "nenhum", id: null }, publico: "aniversariantes", inicio: "", fim: "", ativo: true },
    { id: id(), imagem: "img/carrossel/cauterizacao.svg", titulo: "Cauterização 20% OFF", link: { tipo: "servico", id: sv("Cauterização").id }, publico: "todas", inicio: dataISO(inicioMes), fim: dataISO(fimMes), ativo: true },
    { id: id(), imagem: "img/carrossel/autoestima.svg", titulo: "Frase de autoestima", link: { tipo: "nenhum", id: null }, publico: "todas", inicio: "", fim: "", ativo: true },
  ];

  /* ---------------- Portfólio ---------------- */
  const portfolio = [
    ["escova-modelada", "Escova modelada", "Escova"],
    ["mechas-douradas", "Mechas douradas", "Mechas / Luzes"],
    ["hidratacao", "Hidratação profunda", "Hidratação"],
    ["corte-camadas", "Corte em camadas", "Corte feminino"],
    ["cachos-definidos", "Cachos definidos", "Definição de cachos"],
    ["progressiva", "Progressiva", "Progressiva"],
  ].map(([arq, titulo, servico]) => ({ id: id(), imagem: `img/portfolio/${arq}.svg`, titulo, servicoId: sv(servico).id }));

  return {
    versao: 1,
    proximoId,
    salao, config, servicos, combos, promocoes, clientes,
    agendamentos, gastos, bloqueios: [], carrossel, portfolio,
    pushInscricoes: [],
  };
}
