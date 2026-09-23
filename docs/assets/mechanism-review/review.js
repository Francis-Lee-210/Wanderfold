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
    ["all", "全部"],
    ["motion", "手机动作"],
    ["direction", "方向"],
    ["audio", "声音"],
    ["camera", "摄像头"],
    ["device", "设备实验"],
    ["link", "联动门"],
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
        "浏览器无法保存意见，请用「汇总我的意见」复制清单。";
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
    playing.playButton.textContent = "▶ 播放变化";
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
    film.append(frame, text("span", "当前实现", "current-label"));
    const tools = text("div", "", "film-tools");
    const time = text("span", "", "playback-time");
    const playButton = button("▶ 播放变化", () => {
      if (playing?.owner === container) {
        stopPlayback();
        return;
      }
      stopPlayback();
      if (index === data.frames.length - 1) setFrame(0);
      const session = { owner: container, playButton, timer: 0 };
      playing = session;
      playButton.textContent = "Ⅱ 暂停";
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
      tools.append(button("⤢ 放大", () => openPreview(item, index)));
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
      const label = text("label", "逐帧查看");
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
        `${item.id} ${item.name}，${phase >= 0 ? item.states[phase] : "变化过程"}，展示时间 ${seconds} 秒`,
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
      `放大 ${item.id}-${option.id} ${option.title} 示意图`,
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
      text("span", `${item.id}-${option.id} · 设计示意 · 未实现`),
      text("span", "点击放大 ↗"),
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
    phases.append(text("p", `操作：${art.input}`, "proposal-input"));
    for (const [index, caption] of [art.before, art.after].entries()) {
      const phase = text("div", "", `proposal-phase phase-${index}`);
      const phaseImage = proposalImage(item, option, true);
      phaseImage.alt = `0${index + 1} · ${caption}`;
      phase.append(phaseImage);
      phases.append(phase);
    }
    phases.append(text("p", art.footer, "proposal-footnote"));
    const original = text("a", "打开原尺寸 SVG ↗", "proposal-original");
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
    how.append(text("strong", "怎么玩"), document.createTextNode(item.action));
    const details = text("details", "", "details");
    details.append(
      text("summary", "查看效果、规则与现有关卡"),
      text("p", item.effect),
      text("p", item.note),
      text(
        "p",
        item.levels.length
          ? `现有关卡：${item.levels.join(" / ")}`
          : "当前仅在工坊中提供，尚无主线教学关卡。",
      ),
    );
    body.append(how, details);
    const review = item.review;
    if (review) {
      const observation = text("p", "", "review-observation");
      observation.append(
        text("span", "我的审阅", "review-label"),
        document.createTextNode(review.observation),
      );
      body.append(observation);
      const options = text("div", "", "options");
      options.setAttribute("role", "radiogroup");
      options.setAttribute("aria-label", `${item.id} 修改方案`);
      const proposalHead = text("div", "", "proposal-head");
      const status = text("p", "", "chosen-label");
      status.setAttribute("aria-live", "polite");
      const update = () => {
        const selected = choices[item.id]?.option;
        status.textContent =
          selected === "keep"
            ? "已记录：暂时保留现状"
            : selected
              ? `已记录：方案 ${selected}`
              : "";
        clear.hidden = !selected;
      };
      const keep = button(
        "暂时保留现状",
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
        "清除选择",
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
        text("span", "修改提案 · 点选名称，点图放大"),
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
          optionTitle.append(text("span", "推荐", "recommended"));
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
    } else body.append(text("p", "该项审阅尚未载入。", "no-review"));
    const notes = text("label", "", "notes");
    notes.append(text("span", "补充 / 混合方案"));
    const note = document.createElement("textarea");
    note.rows = 2;
    note.maxLength = 5000;
    note.placeholder = `例如：${item.id} 采用 A 的外观，保留 B 的操作……`;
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
      `显示 ${visible} / ${items.length} 类机关`;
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
      "# Swaybound 机关修改意见",
      "",
      "基于机关审阅台当前提案；未填写的项目暂不作决定。",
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
          ? "选择：暂时保留现状。"
          : option
            ? `选择：${option.id} · ${option.title}\n方案：${option.description}`
            : "选择：待讨论。",
      );
      if (choice.note?.trim()) lines.push(`补充：${choice.note.trim()}`);
      lines.push("");
    }
    if (lines.length === 4) lines.push("尚未选择方案或填写意见。");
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
          "已复制，可以粘贴回对话。";
      } catch {
        document.querySelector("#summary-text").select();
        document.querySelector("#copy-result").textContent =
          "已选中清单，请按 ⌘C / Ctrl+C 复制。";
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
