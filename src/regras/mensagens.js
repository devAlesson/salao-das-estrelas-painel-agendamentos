/* =====================================================================
   MENSAGENS.JS — modelos das mensagens do WhatsApp
   ---------------------------------------------------------------------
   No banco a mensagem fica guardada com marcadores: "Olá, {nome}!".
   A dona NUNCA vê as chaves: no editor cada marcador aparece como uma
   etiqueta dourada ("Nome da cliente"), e na hora de enviar o sistema
   troca pelo dado real ("Olá, Ana!").
   ===================================================================== */

export const VARIAVEIS = {
  nome: "Nome da cliente",
  servicos: "Serviço",
  data: "Data",
  hora: "Horário",
  desconto: "Desconto",
  link: "Link",
};

/** Dados de exemplo usados na prévia */
export const EXEMPLO = { nome: "Ana", servicos: "Escova", data: "05/12", hora: "14:00", desconto: "15", link: "salaodasestrelas.com.br/nova-senha" };

export const MODELOS_MENSAGEM = {
  confirmacao: {
    titulo: "Confirmação", quando: "ao confirmar um horário", variaveis: ["nome", "servicos", "data", "hora"],
    estilos: {
      carinhosa: "Olá, {nome}! ✨ Seu horário no Salão das Estrelas está confirmado: {servicos}, dia {data} às {hora}. Te espero com muito carinho! 💛",
      profissional: "Olá, {nome}. Confirmamos seu atendimento de {servicos} no dia {data}, às {hora}. Salão das Estrelas.",
      curta: "Confirmado, {nome}! {servicos} · {data} às {hora} ✨",
    },
  },
  remarcacao: {
    titulo: "Remarcação", quando: "ao mudar o horário", variaveis: ["nome", "servicos", "data", "hora"],
    estilos: {
      carinhosa: "Oi, {nome}! 💛 Seu horário foi remarcado para {data} às {hora} ({servicos}). Qualquer coisa é só me chamar!",
      profissional: "Olá, {nome}. Seu atendimento de {servicos} foi remarcado para {data}, às {hora}.",
      curta: "{nome}, remarcado: {data} às {hora} ✨",
    },
  },
  cancelamento: {
    titulo: "Cancelamento", quando: "ao cancelar", variaveis: ["nome", "servicos", "data", "hora"],
    estilos: {
      carinhosa: "Oi, {nome}. Seu horário de {data} às {hora} ({servicos}) foi cancelado. Quando quiser, é só agendar de novo pelo site. Um beijo! 💛",
      profissional: "Olá, {nome}. Informamos que o atendimento de {data}, às {hora} ({servicos}), foi cancelado.",
      curta: "{nome}, seu horário de {data} às {hora} foi cancelado.",
    },
  },
  recusa: {
    titulo: "Recusa", quando: "quando não dá para atender", variaveis: ["nome", "data", "hora"],
    estilos: {
      carinhosa: "Oi, {nome}! Infelizmente não consigo te atender em {data} às {hora} 😔 Escolhe outro horário no site? Vou adorar te receber! 💛",
      profissional: "Olá, {nome}. Não temos disponibilidade em {data}, às {hora}. Por favor, escolha outro horário pelo site.",
      curta: "{nome}, {data} às {hora} não vai dar 😔 Pode escolher outro horário no site?",
    },
  },
  lembrete: {
    titulo: "Lembrete", quando: "um dia antes", variaveis: ["nome", "servicos", "data", "hora"],
    estilos: {
      carinhosa: "Oi, {nome}! ✨ Passando para lembrar do seu horário amanhã, {data} às {hora} ({servicos}). Te espero!",
      profissional: "Olá, {nome}. Lembrete: seu atendimento de {servicos} é amanhã, {data}, às {hora}.",
      curta: "Lembrete: amanhã às {hora}, {nome} ✨",
    },
  },
  aniversario: {
    titulo: "Aniversário", quando: "no aniversário da cliente", variaveis: ["nome", "desconto"],
    estilos: {
      carinhosa: "Feliz aniversário, {nome}! 🎉👑 Neste mês você tem {desconto}% de desconto em qualquer serviço. Vem se cuidar comigo!",
      profissional: "Feliz aniversário, {nome}! Neste mês você tem {desconto}% de desconto nos serviços do Salão das Estrelas.",
      curta: "Parabéns, {nome}! 🎉 {desconto}% off no seu mês!",
    },
  },
  linkSenha: {
    titulo: "Link de nova senha", quando: "quando a cliente esquece a senha", variaveis: ["nome", "link"],
    estilos: {
      carinhosa: "Oi, {nome}! 💛 Aqui está o link para você criar sua nova senha: {link} (vale por 24 horas).",
      profissional: "Olá, {nome}. Para criar uma nova senha, acesse: {link}. O link vale por 24 horas e pode ser usado uma vez.",
      curta: "{nome}, sua nova senha: {link}",
    },
  },
};

export const ESTILOS = [
  { id: "carinhosa", nome: "Carinhosa" },
  { id: "profissional", nome: "Profissional" },
  { id: "curta", nome: "Curta" },
];

/** Troca {nome}, {data}... pelos valores */
export function preencherMensagem(modelo, dados) {
  return String(modelo || "").replace(/\{(\w+)\}/g, (_, k) => dados[k] ?? `{${k}}`);
}
