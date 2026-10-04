/* Local review UI. Production mechanics and artwork are captured separately. */
(() => {
  "use strict";
  const items = window.SWAYBOUND_MECHANISMS;
  const capture = window.SWAYBOUND_MECHANISM_CAPTURE;
  const proposalArt = window.SWAYBOUND_MECHANISM_PROPOSALS;
  const base = "assets/mechanism-review/";
  const byKind = new Map(capture.captures.map((item) => [item.kind, item]));
  const storageKey = "swaybound-mechanism-review-v1";
  const groups = [
    ["all", "All"],
    ["motion", "Phone motion"],
    ["direction", "Direction"],
    ["audio", "Sound"],
    ["camera", "Camera"],
    ["device", "Device labs"],
    ["link", "Linked gates"],
  ];
  const grid = document.querySelector("#mechanisms");
  const preview = document.querySelector("#preview-dialog");
  const proposalPreview = document.querySelector("#proposal-dialog");
  const summary = document.querySelector("#summary-dialog");
  let choices = {},
    group = "all",
    playing = null;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    for (const item of items) {
      const record = saved?.[item.id];
      if (!record || typeof record !== "object") continue;
      const validChoice = [
        "keep",
        ...(item.review?.options || []).map((o) => o.id),
      ];
      choices[item.id] = {
        option: validChoice.includes(record.option) ? record.option : null,
        note: typeof record.note === "string" ? record.note.slice(0, 5000) : "",
      };
    }
  } catch {
    /* An unavailable store must not prevent viewing the gallery. */
  }

  const text = (tag, value, cls) => {
    const el = document.createElement(tag);
    el.textContent = value;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, action, cls) => {
    const el = text("button", label, cls);
    el.type = "button";
    el.addEventListener("click", action);
    return el;
  };
  function store() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(choices));
    } catch {
      const message = document.querySelector("#storage-status");
      message.hidden = false;
      message.textContent =
        "This browser cannot save feedback. Use Summarise my feedback to copy it.";
    }
    refreshSelectionCount();
  }
  function refreshSelectionCount() {
    const count = items.filter(
      (item) => choices[item.id]?.option || choices[item.id]?.note?.trim(),
    ).length;
    document.querySelector("#selection-count").textContent =
      `${count} / ${items.length}`;
  }
  function stopPlayback() {
    if (!playing) return;
    clearTimeout(playing.timer);
    playing.playButton.textContent = "▶ Play changes";
    playing.playButton.setAttribute("aria-pressed", "false");
    playing = null;
  }

  function makeFilm(item, expanded = false) {
    const data = byKind.get(item.kind);
    const container = document.createElement("div");
    const film = text("div", "", "film");
    const frame = text("div", "", "frame");
    frame.setAttribute("role", "img");
    frame.style.backgroundImage = `url("${base}${data.file}")`;
    frame.style.backgroundSize = `${data.columns * 100}% ${data.rows * 100}%`;
    film.append(frame, text("span", "Historical runtime", "current-label"));
    const tools = text("div", "", "film-tools");
    const time = text("span", "", "playback-time");
    const playButton = button("▶ Play changes", () => {
      if (playing?.owner === container) {
        stopPlayback();
        return;
      }
      stopPlayback();
      if (index === data.frames.length - 1) setFrame(0);
      const session = { owner: container, playButton, timer: 0 };
      playing = session;
      playButton.textContent = "Ⅱ Pause";
      playButton.setAttribute("aria-pressed", "true");
      function advance() {
        if (playing !== session) return;
        if (index >= data.frames.length - 1) {
          stopPlayback();
          return;
        }
        const delay =
          ((data.frames[index + 1].tick - data.frames[index].tick) / 120) *
          1000;
        session.timer = setTimeout(() => {
          setFrame(index + 1);
          advance();
        }, delay);
      }
      advance();
    });
    playButton.setAttribute("aria-pressed", "false");
    tools.append(playButton);
    if (!expanded)
      tools.append(button("⤢ Enlarge", () => openPreview(item, index)));
    film.append(tools, time);
    container.append(film);
    const phases = text("div", "", "phase-controls");
    const phaseButtons = item.states.map((label, phase) => {
      const el = button("", () => {
        stopPlayback();
        setFrame(data.anchors[phase]);
      });
      el.append(
        text("span", String(phase + 1).padStart(2, "0"), "phase-step"),
        document.createTextNode(label),
      );
      phases.append(el);
      return el;
    });
    container.append(phases);
    let index = 0,
      range = null,
      readout = null;
    if (expanded) {
      const row = text("div", "", "timeline");
      const label = text("label", "Inspect frames");
      label.htmlFor = "preview-timeline";
      range = document.createElement("input");
      range.type = "range";
      range.id = "preview-timeline";
      range.min = "0";
      range.max = String(data.frames.length - 1);
      range.step = "1";
      range.addEventListener("input", () => {
        stopPlayback();
        setFrame(Number(range.value));
      });
      readout = document.createElement("output");
      readout.htmlFor = range.id;
      row.append(label, range, readout);
      container.append(row);
    }
    function setFrame(next) {
      index = Math.max(0, Math.min(data.frames.length - 1, next));
      const x = index % data.columns,
        y = Math.floor(index / data.columns);
      frame.style.backgroundPosition = `${(x / (data.columns - 1)) * 100}% ${data.rows === 1 ? 0 : (y / (data.rows - 1)) * 100}%`;
      const seconds = (data.frames[index].tick / 120).toFixed(1);
      time.textContent = `${seconds} s`;
      const phase = data.anchors.indexOf(index);
      frame.setAttribute(
        "aria-label",
        `${item.id} ${item.name}, ${phase >= 0 ? item.states[phase] : "transition"}, preview time ${seconds} seconds`,
      );
      phaseButtons.forEach((el, i) =>
        el.setAttribute("aria-pressed", String(i === phase)),
      );
      if (range) {
        range.value = String(index);
        readout.textContent = `${index + 1} / ${data.frames.length}`;
      }
    }
    setFrame(0);
    return { element: container, setFrame };
  }

  function proposalImage(item, option, expanded = false) {
    const art = proposalArt[`${item.id}-${option.id}`];
    const img = document.createElement("img");
    img.src = base + art.file;
    img.alt = art.alt;
    img.width = 900;
    img.height = 440;
    img.loading = expanded ? "eager" : "lazy";
    img.decoding = "async";
    return img;
  }

  function makeProposalFigure(item, option) {
    const figure = text("figure", "", "proposal-figure");
    const zoom = button("", () => openProposal(item, option), "proposal-art");
    zoom.setAttribute(
      "aria-label",
      `Enlarge ${item.id}-${option.id} ${option.title} concept`,
    );
    const description = text(
      "span",
      proposalArt[`${item.id}-${option.id}`].alt,
      "sr-only",
    );
    description.id = `${item.id}-${option.id}-sketch-description`;
    zoom.setAttribute("aria-describedby", description.id);
    zoom.append(proposalImage(item, option));
    const caption = text("figcaption", "", "proposal-caption");
    caption.append(
      text("span", `${item.id}-${option.id} · Historical concept · Unimplemented at review time`),
      text("span", "Click to enlarge ↗"),
    );
    figure.append(zoom, caption, description);
    return figure;
  }

  function openProposal(item, option) {
    stopPlayback();
    document.querySelector("#proposal-title").textContent =
      `${item.id} · ${item.name}`;
    const tabs = document.querySelector("#proposal-tabs");
    tabs.replaceChildren();
    for (const candidate of item.review.options) {
      const tab = button(`${candidate.id} · ${candidate.title}`, () =>
        openProposal(item, candidate),
      );
      tab.setAttribute("aria-pressed", String(candidate.id === option.id));
      tabs.append(tab);
    }
    const art = proposalArt[`${item.id}-${option.id}`];
    const image = proposalImage(item, option, true);
    image.className = "proposal-expanded";
    const phases = text("div", "", "proposal-phases");
    phases.append(text("p", `Action: ${art.input}`, "proposal-input"));
    for (const [index, caption] of [art.before, art.after].entries()) {
      const phase = text("div", "", `proposal-phase phase-${index}`);
      const phaseImage = proposalImage(item, option, true);
      phaseImage.alt = `0${index + 1} · ${caption}`;
      phase.append(phaseImage);
      phases.append(phase);
    }
    phases.append(text("p", art.footer, "proposal-footnote"));
    const original = text("a", "Open full-size SVG ↗", "proposal-original");
    original.href = base + art.file;
    original.target = "_blank";
    original.rel = "noopener";
    document
      .querySelector("#proposal-content")
      .replaceChildren(
        image,
        phases,
        text("h3", `${option.id} · ${option.title}`, "proposal-detail-title"),
        text("p", option.description, "dialog-caption"),
        text("p", option.tradeoff, "tradeoff"),
        original,
      );
    if (!proposalPreview.open) proposalPreview.showModal();
    else
      tabs
        .querySelector('[aria-pressed="true"]')
        .focus({ preventScroll: true });
  }

  function makeCard(item) {
    const card = text("article", "", "mechanism-card");
    card.id = item.id;
    card.dataset.kind = item.kind;
    const heading = text("header", "", "card-heading");
    const title = text("div", "", "card-title");
    const name = text("h3", item.name);
    name.id = `${item.id}-title`;
    card.setAttribute("aria-labelledby", name.id);
    title.append(
      text("span", item.id, "item-id"),
      name,
      text("span", item.availability, "availability"),
    );
    heading.append(title, text("p", item.source, "source"));
    card.append(heading, makeFilm(item).element);
    const body = text("div", "", "card-body");
    const how = text("p", "", "how");
    how.append(text("strong", "How to play: "), document.createTextNode(item.action));
    const details = text("details", "", "details");
    details.append(
      text("summary", "Show effects, rules and historical levels"),
      text("p", item.effect),
      text("p", item.note),
      text(
        "p",
        item.levels.length
          ? `Historical levels: ${item.levels.join(" / ")}`
          : "Workshop only at review time; no campaign tutorial yet.",
      ),
    );
    body.append(how, details);
    const review = item.review;
    if (review) {
      const observation = text("p", "", "review-observation");
      observation.append(
        text("span", "My review", "review-label"),
        document.createTextNode(review.observation),
      );
      body.append(observation);
      const options = text("div", "", "options");
      options.setAttribute("role", "radiogroup");
      options.setAttribute("aria-label", `${item.id} Change options`);
      const proposalHead = text("div", "", "proposal-head");
      const status = text("p", "", "chosen-label");
      status.setAttribute("aria-live", "polite");
      const update = () => {
        const selected = choices[item.id]?.option;
        status.textContent =
          selected === "keep"
            ? "Recorded: keep for now"
            : selected
              ? `Recorded: option ${selected}`
              : "";
        clear.hidden = !selected;
      };
      const keep = button(
        "Keep for now",
        () => {
          choices[item.id] = { ...choices[item.id], option: "keep" };
          options.querySelectorAll("input").forEach((input) => {
            input.checked = false;
          });
          store();
          update();
        },
        "keep",
      );
      const clear = button(
        "Clear selection",
        () => {
          choices[item.id] = { ...choices[item.id], option: null };
          options.querySelectorAll("input").forEach((input) => {
            input.checked = false;
          });
          store();
          update();
        },
        "keep",
      );
      const choiceActions = text("span", "", "choice-actions");
      choiceActions.append(keep, clear);
      proposalHead.append(
        text("span", "Proposals · Select a name; enlarge an image"),
        choiceActions,
      );
      for (const option of review.options) {
        const container = text("div", "", "option");
        const label = text("label", "", "option-choice");
        const input = document.createElement("input");
        input.type = "radio";
        input.name = `choice-${item.id}`;
        input.value = option.id;
        input.checked = choices[item.id]?.option === option.id;
        input.addEventListener("change", () => {
          choices[item.id] = { ...choices[item.id], option: option.id };
          store();
          update();
        });
        const optionTitle = text("span", "", "option-title");
        optionTitle.append(
          input,
          text("strong", `${option.id} · ${option.title}`),
        );
        if (review.recommendation === option.id)
          optionTitle.append(text("span", "Recommended", "recommended"));
        label.append(
          optionTitle,
          text("span", option.description, "option-desc"),
          text("span", option.tradeoff, "tradeoff"),
        );
        container.append(label, makeProposalFigure(item, option));
        options.append(container);
      }
      body.append(proposalHead, options, status);
      update();
    } else body.append(text("p", "This review entry has not loaded.", "no-review"));
    const notes = text("label", "", "notes");
    notes.append(text("span", "Notes / combined proposal"));
    const note = document.createElement("textarea");
    note.rows = 2;
    note.maxLength = 5000;
    note.placeholder = `For example: ${item.id} uses the appearance of A and the action of B...`;
    note.value = choices[item.id]?.note || "";
    note.addEventListener("input", () => {
      choices[item.id] = { ...choices[item.id], note: note.value };
      store();
    });
    notes.append(note);
    body.append(notes);
    card.append(body);
    return card;
  }

  function openPreview(item, index) {
    stopPlayback();
    document.querySelector("#preview-title").textContent =
      `${item.id} · ${item.name}`;
    const film = makeFilm(item, true);
    film.setFrame(index);
    const content = document.querySelector("#preview-content");
    content.replaceChildren(
      film.element,
      text("p", item.action, "dialog-caption"),
      text("p", item.note, "details"),
    );
    preview.showModal();
  }
  function applyFilter() {
    stopPlayback();
    const query = document
      .querySelector("#search")
      .value.trim()
      .toLocaleLowerCase();
    let visible = 0;
    for (const item of items) {
      const match =
        (group === "all" || item.group === group) &&
        [item.id, item.kind, item.name, item.source, ...item.levels]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query);
      document.getElementById(item.id).hidden = !match;
      if (match) visible++;
    }
    document.querySelector("#showing").textContent =
      `Showing ${visible} / ${items.length} mechanisms`;
    document.querySelector("#no-results").hidden = visible !== 0;
    document
      .querySelectorAll("[data-filter]")
      .forEach((el) =>
        el.setAttribute("aria-pressed", String(el.dataset.filter === group)),
      );
  }
  for (const [key, name] of groups) {
    const count = items.filter(
      (item) => key === "all" || item.group === key,
    ).length;
    const filter = button("", () => {
      group = key;
      applyFilter();
    });
    filter.dataset.filter = key;
    filter.append(
      document.createTextNode(name),
      text("span", String(count), "filter-count"),
    );
    document.querySelector("#filters").append(filter);
  }
  items.forEach((item) => grid.append(makeCard(item)));
  document.querySelector("#search").addEventListener("input", applyFilter);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPlayback();
  });
  for (const dialog of [preview, proposalPreview, summary]) {
    dialog
      .querySelector(".close-dialog")
      .addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", stopPlayback);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          dialog.close();
      }
    });
  }
  function summaryText() {
    const lines = [
      "# Swaybound mechanism feedback",
      "",
      "Based on the historical mechanism review proposals. Unfilled entries remain undecided.",
      "",
    ];
    for (const item of items) {
      const choice = choices[item.id];
      if (!choice?.option && !choice?.note?.trim()) continue;
      const option = item.review?.options.find((o) => o.id === choice.option);
      lines.push(
        `## ${item.id} ${item.name}`,
        "",
        choice.option === "keep"
          ? "Choice: keep for now."
          : option
            ? `Choice: ${option.id} · ${option.title}\nProposal: ${option.description}`
            : "Choice: Discuss.",
      );
      if (choice.note?.trim()) lines.push(`Notes: ${choice.note.trim()}`);
      lines.push("");
    }
    if (lines.length === 4) lines.push("No options or notes entered yet.");
    return lines.join("\n");
  }
  document.querySelector("#summary-open").addEventListener("click", () => {
    stopPlayback();
    document.querySelector("#summary-text").value = summaryText();
    document.querySelector("#copy-result").textContent = "";
    summary.showModal();
  });
  document
    .querySelector("#copy-summary")
    .addEventListener("click", async () => {
      const value = document.querySelector("#summary-text").value;
      try {
        await navigator.clipboard.writeText(value);
        document.querySelector("#copy-result").textContent =
          "Copied. You can paste it into the conversation.";
      } catch {
        document.querySelector("#summary-text").select();
        document.querySelector("#copy-result").textContent =
          "List selected. Press Cmd+C / Ctrl+C to copy.";
      }
    });
  document.querySelector("#download-summary").addEventListener("click", () => {
    const blob = new Blob([summaryText()], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = "swaybound-mechanism-feedback.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  refreshSelectionCount();
  applyFilter();
})();
