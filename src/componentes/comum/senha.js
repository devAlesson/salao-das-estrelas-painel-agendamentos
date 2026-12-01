/* =====================================================================
   SENHA.JS — campo de senha com "olho" e medidor de força
   ===================================================================== */
import { icone } from "./icones.js";

/** HTML do campo. Depois chame ligarCampoSenha(container). */
export const htmlCampoSenha = (id, rotulo, autocomplete = "new-password") => `
  <div class="campo"><label for="${id}">${rotulo}</label>
    <div class="campo-senha">
      <input class="input" id="${id}" type="password" autocomplete="${autocomplete}">
      <button type="button" data-olho="${id}" aria-label="Mostrar senha">${icone.olho}</button>
    </div>
  </div>`;

export function ligarCampoSenha(raiz) {
  raiz.querySelectorAll("[data-olho]").forEach((b) => b.addEventListener("click", () => {
    const input = raiz.querySelector(`#${b.dataset.olho}`);
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    b.innerHTML = mostrar ? icone.olhoFechado : icone.olho;
    b.setAttribute("aria-label", mostrar ? "Esconder senha" : "Mostrar senha");
  }));
}

/** 0 a 4: comprimento, letras + números, maiúscula/símbolo */
export function forcaSenha(s) {
  let p = 0;
  if (s.length >= 6) p++;
  if (s.length >= 9) p++;
  if (/[a-zA-Z]/.test(s) && /\d/.test(s)) p++;
  if (/[A-Z]/.test(s) || /[^a-zA-Z0-9]/.test(s)) p++;
  return p;
}

export const TEXTO_FORCA = ["", "Fraca", "Razoável", "Boa senha!", "Ótima senha!"];
