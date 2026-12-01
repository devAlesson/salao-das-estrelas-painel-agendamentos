/* =====================================================================
   ROTULOS.JS — nomes exibidos para cada código guardado no banco
   (no banco guardamos "extraLongo"; na tela mostramos "Extra longo")
   ===================================================================== */
export const ROTULOS = {
  tamanho: { curto: "Curto", medio: "Médio", longo: "Longo", extraLongo: "Extra longo" },
  tamanhoDescricao: { curto: "Acima dos ombros", medio: "Acima do busto", longo: "Até a cintura", extraLongo: "Abaixo da cintura" },
  volume: { pouco: "Pouco volume", medio: "Volume médio", muito: "Muito volume" },
  volumeCurto: { pouco: "Pouco", medio: "Médio", muito: "Muito" },
  tipo: { liso: "Liso", ondulado: "Ondulado", cacheado: "Cacheado", crespo: "Crespo" },
};

export const GRUPOS_ADICIONAIS = [
  { chave: "tamanho", titulo: "Tamanho" },
  { chave: "volume", titulo: "Volume" },
  { chave: "tipo", titulo: "Tipo" },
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
