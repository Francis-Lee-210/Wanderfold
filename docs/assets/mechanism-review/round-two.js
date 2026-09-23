(() => {
  "use strict";
  const review = window.SWAYBOUND_MECHANISM_ROUND_TWO;
  const sketches = window.SWAYBOUND_ROUND_TWO_SKETCHES;
  const base = "assets/mechanism-review/";
  const dialog = document.querySelector("#round-art-dialog");
  const text = (tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const image = (sketch, expanded = false) => {
    const node = document.createElement("img");
    node.src = base + sketch.file;
    node.alt = sketch.alt;
    node.width = 1260;
    node.height = 500;
    node.loading = expanded ? "eager" : "lazy";
    return node;
  };
  function enlarge(sketch) {
    document.querySelector("#round-art-title").textContent =
      `${sketch.id} · ${sketch.title}`;
    const large = image(sketch, true);
    large.className = "round-expanded";
    const states = text("div", "", "round-states");
    sketch.labels.forEach((label, index) => {
      const state = text("div", "", `round-state phase-${index}`);
      const crop = image(sketch, true);
      crop.alt = `${index + 1} · ${label}`;
      state.append(crop);
      states.append(state);
    });
    const original = text("a", "打开原尺寸 SVG ↗", "proposal-original");
    original.href = base + sketch.file;
    original.target = "_blank";
    original.rel = "noopener";
    document
      .querySelector("#round-art-content")
      .replaceChildren(
        large,
        states,
        text("p", sketch.note, "round-note"),
        original,
      );
    dialog.showModal();
  }
  for (const sketch of sketches) {
    const figure = text("figure", "", "storyboard");
    figure.id = `sketch-${sketch.id}`;
    const zoom = text("button", "", "proposal-art");
    zoom.type = "button";
    zoom.setAttribute("aria-label", `放大 ${sketch.id} ${sketch.title}`);
    zoom.append(image(sketch));
    zoom.addEventListener("click", () => enlarge(sketch));
    figure.append(
      text("h3", `${sketch.id} · ${sketch.title}`),
      zoom,
      text("figcaption", `${sketch.note} 点图可放大。`),
    );
    document.querySelector("#storyboard-list").append(figure);
  }
  for (const item of review.items) {
    const section = text("article", "", "review-response");
    section.id = item.id;
    const marker = text("div", "", "response-marker");
    marker.append(
      text("span", item.id, "response-id"),
      text("span", item.statusLabel, `response-status ${item.status}`),
    );
    const content = text("div", "");
    const feedback = text("blockquote", "", "user-feedback");
    feedback.append(
      text("span", "你的本轮意见", "response-label"),
      text("p", item.userNote),
    );
    const previous = text("a", "查看上一轮画面 ↗", "previous-link");
    previous.href = `SWAYBOUND_MECHANISM_REVIEW.html#${item.id}`;
    content.append(
      text("h3", item.userChoice),
      feedback,
      text("span", "我的回应与建议", "response-label"),
      text("p", item.proposedAction, "response-proposal"),
      previous,
    );
    section.append(marker, content);
    document.querySelector("#feedback-list").append(section);
  }
  document
    .querySelector(".close-dialog")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
})();
