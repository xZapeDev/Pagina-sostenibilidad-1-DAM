const impactBands = [
  { max: 30, title: "Escenario de menor índice", detail: "Las opciones seleccionadas suman menos puntos en este ejercicio; no equivalen a una huella calculada." },
  { max: 60, title: "Hay margen de mejora", detail: "Pequeños cambios en transporte, alimentación o energía pueden abrir alternativas. El contexto también importa." },
  { max: 100, title: "Escenario de mayor índice", detail: "Este conjunto de opciones acumula más puntos en el modelo; considera también infraestructura y decisiones colectivas." },
];
const MAX_SCORE = 105;

export function initHabitSimulator() {
  const form = document.querySelector("#habit-form");
  const scoreElement = document.querySelector("#impact-score");
  const messageElement = document.querySelector("#impact-message");
  const detailElement = document.querySelector("#impact-detail");
  const gauge = document.querySelector(".impact-gauge__value");
  const gaugeLabel = document.querySelector(".impact-gauge");
  if (!form || !scoreElement || !messageElement || !detailElement || !gauge || !gaugeLabel) return;

  const update = () => {
    const values = [...new FormData(form).values()].map(Number);
    const score = Math.round((values.reduce((sum, value) => sum + value, 0) / MAX_SCORE) * 100);
    const band = impactBands.find((item) => score <= item.max) ?? impactBands[impactBands.length - 1];

    scoreElement.textContent = String(score);
    messageElement.textContent = band.title;
    detailElement.textContent = band.detail;
    gauge.style.strokeDashoffset = String(477.5 * (1 - score / 100));
    gaugeLabel.setAttribute("aria-label", `Índice didáctico de impacto: ${score} sobre 100`);
  };

  form.addEventListener("change", update);
  update();
}
