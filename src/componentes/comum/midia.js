/* =====================================================================
   MIDIA.JS — fotos e WhatsApp
   ===================================================================== */
import { somenteDigitos } from "../../utils/formatacao.js";

/**
 * Reduz uma foto antes de salvar/enviar (no celular as fotos têm 3–8 MB).
 * Desenha a imagem num <canvas> menor e exporta como JPEG.
 */
export function comprimirImagem(arquivo, ladoMaximo = 1080, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) return reject(new Error("Escolha um arquivo de imagem."));
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const escala = Math.min(1, ladoMaximo / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", qualidade));
      };
      img.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
  });
}

/** Link oficial wa.me: abre o WhatsApp com a mensagem pronta. Sem API, sem custo. */
export function linkWhatsApp(numero, texto = "") {
  const n = somenteDigitos(numero);
  const comPais = n.startsWith("55") ? n : `55${n}`;
  return `https://wa.me/${comPais}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}
