/* =====================================================================
   ICONES.JS — ícones em traço (SVG), sem biblioteca externa
   ===================================================================== */
export const I = (d, extra = "") => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icone = {
  inicio: I('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
  calendario: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  agendar: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>'),
  lista: I('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
  foto: I('<rect x="3" y="5" width="18" height="15" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/>'),
  galeria: I('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'),
  usuario: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  usuarios: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .6 3.5 2.3 3.5 5.2"/>'),
  sino: I('<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 004 0"/>'),
  dinheiro: I('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>'),
  tesoura: I('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>'),
  imagem: I('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 16l5-5 5 5M13 14l3-3 5 5"/><circle cx="16" cy="8" r="1.5"/>'),
  engrenagem: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'),
  sair: I('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'),
  menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  whatsapp: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18s-.22-.17-.47-.29z"/></svg>`,
  mapa: I('<path d="M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  estrela: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7.1L12 17.5 5.7 21.3l1.7-7.1L2 9.5l7.1-.6z"/></svg>`,
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  lixo: I('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>'),
  editar: I('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  seta: I('<path d="M9 18l6-6-6-6"/>'),
  voltar: I('<path d="M15 18l-6-6 6-6"/>'),
  check: I('<path d="M20 6L9 17l-5-5"/>'),
  presente: I('<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z"/>'),
  relogio: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  olho: I('<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>'),
  olhoFechado: I('<path d="M17.9 17.9A10.4 10.4 0 0112 19c-7 0-11-7-11-7a19.6 19.6 0 015.1-5.9M9.9 5.2A9.7 9.7 0 0112 5c7 0 11 7 11 7a19.7 19.7 0 01-2.2 3.2M1 1l22 22"/>'),
  chave: I('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>'),
  cadeado: I('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'),
  enviar: I('<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>'),
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>'),
  sol: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  tarde: I('<path d="M17 18a5 5 0 00-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1"/>'),
  coroa: I('<path d="M3 18h18l-2-11-5 5-2-7-2 7-5-5z"/>'),
  busca: I('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  mensagem: I('<path d="M21 12a8 8 0 01-11.8 7L3 21l2-6.2A8 8 0 1121 12z"/>'),
  setaDir: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  grafico: I('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>'),
};

/* Ícones dos serviços (o serviço escolhe pelo nome; os outros usam "estrela") */
const S = (d) => I(d);
export const iconesServico = {
  escova: S('<path d="M4 20l10-10M14 4l6 6-4 4-6-6zM7 13l4 4"/>'),
  corte: S('<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>'),
  hidratacao: S('<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 002.5 2.5"/>'),
  cauterizacao: S('<path d="M12 2v4M5 5l3 3M19 5l-3 3M4 13a8 8 0 0016 0z"/>'),
  progressiva: S('<path d="M6 3v18M10 3v18M14 3v18M18 3v18"/>'),
  coloracao: S('<path d="M12 3a9 9 0 100 18c1.1 0 1.6-.9 1.2-1.8-.5-1-.1-2.2 1.1-2.2H17a4 4 0 004-4c0-5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>'),
  mechas: S('<path d="M7 3c-2 6 2 10 0 18M12 3c-2 6 2 10 0 18M17 3c-2 6 2 10 0 18"/>'),
  terapia: S('<path d="M12 21c-5-3-8-7-8-11a5 5 0 019-3 5 5 0 019 3c0 4-3 8-10 11z"/>'),
  cachos: S('<path d="M8 3c4 2-4 4 0 6s-4 4 0 6-4 4 0 6M16 3c4 2-4 4 0 6s-4 4 0 6-4 4 0 6"/>'),
  estrela: S('<path d="M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.4L12 17l-5.6 3.3 1.4-6.4L3 9.6 9.4 9z"/>'),
};
export function iconeDoServico(nome = "") {
  const n = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const mapa = [["escova", "escova"], ["corte", "corte"], ["hidrat", "hidratacao"], ["cauteriz", "cauterizacao"], ["progressiva", "progressiva"], ["alis", "progressiva"],
    ["color", "coloracao"], ["tint", "coloracao"], ["mecha", "mechas"], ["luzes", "mechas"], ["terapia", "terapia"], ["cacho", "cachos"]];
  const achado = mapa.find(([k]) => n.includes(k));
  return iconesServico[achado ? achado[1] : "estrela"];
}
