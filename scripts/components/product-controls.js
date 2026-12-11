const products = {
  bottle: {
    name: "Botella reparable",
    description: "Cuerpo reutilizable, tapa reemplazable y piezas separables para facilitar la reparación.",
    image: "Modelo tridimensional de una botella reutilizable y reparable",
  },
  lamp: {
    name: "Lámpara modular",
    description: "Componentes intercambiables y fuente de luz sustituible para mantener el producto en servicio.",
    image: "Modelo tridimensional de una lámpara modular y reparable",
  },
  crate: {
    name: "Envase retornable",
    description: "Envase resistente que puede recogerse, limpiarse y volver a circular en un sistema de retorno.",
    image: "Modelo tridimensional de un envase retornable",
  },
};

export function initProductControls() {
  const inspector = document.querySelector("#product-inspector");
  const name = document.querySelector("#product-name");
  const description = document.querySelector("#product-description");
  const canvas = document.querySelector("#product-canvas");
  const buttons = [...document.querySelectorAll("[data-product-select]")];
  if (!inspector || !name || !description || !buttons.length) return () => {};

  const select = (productId) => {
    const product = products[productId];
    if (!product) return;
    inspector.dataset.product = productId;
    name.textContent = product.name;
    description.textContent = product.description;
    if (canvas) canvas.setAttribute("aria-label", product.image);
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.productSelect === productId));
    });
    inspector.dispatchEvent(new CustomEvent("productchange", { detail: { productId } }));
  };
  const onClick = (event) => select(event.currentTarget.dataset.productSelect);
  buttons.forEach((button) => button.addEventListener("click", onClick));
  select(inspector.dataset.product || "bottle");

  return () => buttons.forEach((button) => button.removeEventListener("click", onClick));
}
