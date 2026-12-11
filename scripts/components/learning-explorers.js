function initTabs(rootSelector, tabSelector, panelSelector, dataKey) {
  const roots = [...document.querySelectorAll(rootSelector)];
  roots.forEach((root) => {
    const tabs = [...root.querySelectorAll(tabSelector)];
    const panels = [...root.querySelectorAll(panelSelector)];
    if (!tabs.length || !panels.length) return;

    const activate = (tab, moveFocus = false) => {
      const selectedValue = tab.dataset[dataKey];
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset[`${dataKey}Panel`] !== selectedValue;
      });
      if (moveFocus) tab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        let nextIndex;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[nextIndex], true);
      });
    });

    activate(tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ?? tabs[0]);
  });
}

export function initLearningExplorers() {
  initTabs("#ods-explorer", "[role='tab']", "[role='tabpanel']", "ods");
  initTabs("#pestel-explorer", "[role='tab']", "[role='tabpanel']", "pestel");
}
