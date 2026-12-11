const descriptions = {
  circular: {
    label: "Ciclo regenerativo",
    text: "Diseñar para durar y reparar reduce residuos antes de que se generen. Reciclar ayuda, pero es preferible evitar y reutilizar primero.",
  },
  linear: {
    label: "Recorrido de una sola vía",
    text: "En un modelo lineal se extraen recursos, se fabrica, se consume y se desecha. Parte de los materiales termina como residuo y se pierde su valor.",
  },
};

export function initCircularDiagram() {
  const diagram = document.querySelector(".cycle-diagram");
  const explanation = document.querySelector(".cycle-explanation");
  const stateLabel = document.querySelector(".cycle-state-label");
  const buttons = document.querySelectorAll(".model-button");
  if (!diagram || !explanation || !stateLabel || !buttons.length) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const model = button.dataset.model;
      const content = descriptions[model];
      if (!content) return;

      diagram.dataset.diagram = model;
      explanation.textContent = content.text;
      stateLabel.textContent = content.label;
      buttons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      diagram.dispatchEvent(new CustomEvent("diagramchange", { detail: { model } }));
    });
  });
}
