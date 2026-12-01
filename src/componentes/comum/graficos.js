/* =====================================================================
   GRAFICOS.JS — gráficos com Chart.js no estilo da marca
   ---------------------------------------------------------------------
   O Chart.js vem do npm (fica dentro do projeto depois do build, não
   depende de internet). Importamos só as partes usadas, o que deixa o
   arquivo final menor ("tree-shaking").
   ===================================================================== */
import {
  Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale,
  Filler, Tooltip, DoughnutController, ArcElement,
} from "chart.js";
import { moeda } from "../../utils/formatacao.js";

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, DoughnutController, ArcElement);
Chart.defaults.font.family = "Manrope, system-ui, sans-serif";
Chart.defaults.color = "#8a8070";

export const CORES_CATEGORIAS = ["#b8913c", "#0d0b08", "#e6c87c", "#8a7a5c", "#d9cfb9", "#c47f72", "#5f574a", "#f3e3b5"];

const graficos = new WeakMap();
function recriar(canvas, config) {
  graficos.get(canvas)?.destroy();
  const g = new Chart(canvas, config);
  graficos.set(canvas, g);
  return g;
}

const tooltipEscuro = {
  backgroundColor: "#0d0b08", titleColor: "#b8a67e", bodyColor: "#f0d084",
  bodyFont: { weight: "700", size: 14 }, padding: 12, cornerRadius: 12, displayColors: false,
};

/** Linha suave com área dourada em degradê */
export function graficoLinha(canvas, rotulos, valores, { titulos = rotulos } = {}) {
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.clientHeight || 260);
  grad.addColorStop(0, "rgba(203,163,78,.38)");
  grad.addColorStop(1, "rgba(203,163,78,0)");
  return recriar(canvas, {
    type: "line",
    data: { labels: rotulos, datasets: [{ data: valores, borderColor: "#b8913c", backgroundColor: grad, fill: true, tension: 0.38, cubicInterpolationMode: "monotone", borderWidth: 2.6, pointRadius: 0, pointHoverRadius: 6, pointHoverBackgroundColor: "#fff", pointHoverBorderColor: "#b8913c", pointHoverBorderWidth: 3 }] },
    options: {
      responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      animation: { duration: 900, easing: "easeOutCubic" },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { beginAtZero: true, grid: { color: "#efe8d9" }, border: { display: false }, ticks: { maxTicksLimit: 5, callback: (v) => "R$" + Number(v).toLocaleString("pt-BR") } },
      },
      plugins: { legend: { display: false }, tooltip: { ...tooltipEscuro, callbacks: { title: (it) => titulos[it[0].dataIndex], label: (it) => moeda(it.raw) } } },
    },
  });
}

/** Mini linha sem eixos (card de destaque) */
export function miniLinha(canvas, valores) {
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 90);
  grad.addColorStop(0, "rgba(232,200,119,.45)");
  grad.addColorStop(1, "rgba(232,200,119,0)");
  return recriar(canvas, {
    type: "line",
    data: { labels: valores.map((_, i) => i), datasets: [{ data: valores, borderColor: "#f0d084", backgroundColor: grad, fill: true, tension: 0.4, cubicInterpolationMode: "monotone", borderWidth: 2.4, pointRadius: 0 }] },
    options: { responsive: true, maintainAspectRatio: false, animation: { duration: 1100 }, scales: { x: { display: false }, y: { display: false, beginAtZero: true } }, plugins: { legend: { display: false }, tooltip: { enabled: false } } },
  });
}

/** Rosca (gastos por categoria) */
export function graficoRosca(canvas, rotulos, valores) {
  return recriar(canvas, {
    type: "doughnut",
    data: { labels: rotulos, datasets: [{ data: valores, backgroundColor: CORES_CATEGORIAS, borderWidth: 3, borderColor: "#fff", hoverOffset: 6 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: "72%", animation: { animateRotate: true, duration: 1000 },
      plugins: { legend: { display: false }, tooltip: { ...tooltipEscuro, callbacks: { label: (it) => `${it.label}: ${moeda(it.raw)}` } } },
    },
  });
}
