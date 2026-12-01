/* =====================================================================
   FORMATACAO.JS — dinheiro, porcentagem, telefone, iniciais
   ===================================================================== */
const fmtMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const moeda = (v) => fmtMoeda.format(Number(v) || 0);
export const moedaCurta = (v) => "R$ " + Math.round(Number(v) || 0).toLocaleString("pt-BR");
export const porcento = (v) => `${(Number(v) || 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
export const somenteDigitos = (t) => String(t || "").replace(/\D/g, "");

export function telefone(dig) {
  const d = somenteDigitos(dig);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

export function iniciais(nome) {
  return String(nome || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

export const primeiroNome = (nome) => String(nome || "").split(" ")[0];

/* ---------- Máscaras enquanto digita ---------- */
export function mascararTelefone(input) {
  input.addEventListener("input", () => {
    const d = somenteDigitos(input.value).slice(0, 11);
    let r = d;
    if (d.length > 2) r = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) r = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    input.value = r;
  });
}

/** dd/mm/aaaa — mais fácil que calendário para data de nascimento */
export function mascararData(input) {
  input.addEventListener("input", () => {
    const d = somenteDigitos(input.value).slice(0, 8);
    input.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  });
}
