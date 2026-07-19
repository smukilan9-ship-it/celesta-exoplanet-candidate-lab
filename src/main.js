(function () {
  const data = window.CANDIDATE_ERROR_DATA;
  if (!data) throw new Error("Candidate Error Lab data was not loaded.");
  const evidence = window.SUBMISSION_EVIDENCE;
  if (!evidence) throw new Error("Shared submission evidence was not loaded.");

  const REPRO_REPO = "https://github.com/smukilan9-ship-it/celesta-exoplanet-reproducible-model/blob/main";
  const reproductionHref = (resource) => {
    const name = resource.href.split("/").at(-1);
    if (name === "final_research_paper_draft.md" || name === "judge_summary.md") return `${REPRO_REPO}/docs/${name}`;
    if (name.endsWith(".ipynb")) return `${REPRO_REPO}/notebooks/${name}`;
    if (name.endsWith(".xlsx")) return `${REPRO_REPO}/results/${name}`;
    return "https://github.com/smukilan9-ship-it/celesta-exoplanet-reproducible-model";
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const fmt = (value, digits = 3) =>
    value === null || value === undefined || Number.isNaN(Number(value))
      ? "n/a"
      : Number(value).toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
  const pct = (value, digits = 1) => `${(Number(value) * 100).toFixed(digits)}%`;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const titleCase = (value) =>
    String(value)
      .replace(/^pred_/, "")
      .replaceAll("_", " ")
      .replaceAll("-", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
  const escapeHtml = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const concepts = {
    outOfFold: {
      label: "Out-of-fold evidence",
      title: "Each prediction was made by a model that did not train on that row.",
      body: [
        "The 9,564 rows were divided into five host-star-aware folds. Each round trained on four folds and predicted the fifth.",
        "Joining those held-out predictions gives one honest result for every row. The Candidate Error Lab filters those saved results; it does not score rows with a model that already saw them.",
        "This makes the lab appropriate for error analysis, but repeated hypothesis selection on the same OOF results can still overfit the research process. New ideas need a locked or nested check.",
      ],
    },
    candidateError: {
      label: "Candidate miss",
      title: "A Candidate miss is an actual Candidate predicted as a resolved class.",
      body: [
        "There are 1,978 actual Candidate rows. The final ensemble correctly called 1,395 of them Candidate and missed 583.",
        "Of those misses, 243 were called Confirmed and 340 were called False Positive. Those directions may arise from different physical or catalog patterns, so the lab keeps them separate.",
        "Candidate recall is 1,395 divided by 1,978, or about 70.5%.",
      ],
    },
    falseCandidate: {
      label: "False Candidate call",
      title: "A false Candidate call is a resolved object incorrectly pulled into Candidate.",
      body: [
        "The model predicted Candidate for 649 resolved rows: 160 actual Confirmed objects and 489 actual False Positives.",
        "These false alarms lower Candidate precision. They matter even when Candidate recall rises, which is why class weighting cannot be judged by recall alone.",
        "The two Candidate problems are therefore different: missing real Candidates and overusing Candidate as a safe middle label.",
      ],
    },
    highConfidence: {
      label: "High-confidence error",
      title: "A high-confidence error is both wrong and unusually certain.",
      body: [
        "This lab labels a Candidate error high-confidence when the model's largest class probability is at least 90%.",
        `There are ${data.summary.highConfidenceCandidateErrors} such Candidate misses. They are especially valuable for label audits and missing-feature hypotheses because uncertainty alone does not explain them.`,
        "Confidence is model confidence, not a physical probability that the signal truly belongs to a class.",
      ],
    },
    binaryLean: {
      label: "Binary lean",
      title: "Binary lean asks how Candidate looks to models trained only on resolved outcomes.",
      body: [
        "Four binary models were trained on Confirmed versus False Positive after removing Candidate rows. They then scored every Candidate.",
        "A Candidate can look Confirmed-like, False-Positive-like, or ambiguous when the binary models disagree or their average probabilities stay close.",
        "This is diagnostic evidence, not a new true label. The binary models answer an easier, different question.",
      ],
    },
    modelDisagreement: {
      label: "Model disagreement",
      title: "Model disagreement shows that reasonable algorithms read the same evidence differently.",
      body: [
        "The lab includes predictions from eight baseline families: dummy, linear, bagged trees, and boosted trees.",
        "When several families choose different labels, the row may sit near a decision boundary or contain conflicting measurements.",
        `When all eight baselines are wrong—as happened for ${data.summary.allBaselinesWrongCandidateRows} Candidate rows—the problem looks more like a shared evidence or label limitation than one weak algorithm.`,
      ],
    },
    cohort: {
      label: "Error cohort",
      title: "An error cohort is a group of rows sharing one clearly defined outcome or condition.",
      body: [
        "The main cohorts here are Correct Candidate, Missed as Confirmed, and Missed as False Positive.",
        "Cohorts make it possible to compare measurements and failure rates without averaging opposite error directions together.",
        "A useful cohort must keep its row count visible. A dramatic rate from a tiny group is a clue, not a dependable conclusion.",
      ],
    },
    iqr: {
      label: "Median and middle 50%",
      title: "The median is the middle value; the middle 50% shows the typical spread around it.",
      body: [
        "The median is less distorted by extreme astronomical values than a simple average.",
        "The middle-50% range runs from the 25th percentile to the 75th percentile. Half of the non-missing cohort values fall inside it.",
        "Different cohort medians can suggest a feature hypothesis, but overlap and confounding mean the chart does not prove causation.",
      ],
    },
    errorRate: {
      label: "Slice error rate",
      title: "A slice error rate is the fraction of Candidate rows in that subgroup that were missed.",
      body: [
        "For example, if a radius band contains 100 Candidate rows and 40 are predicted as resolved classes, its Candidate error rate is 40%.",
        "The lab also splits those errors into Confirmed and False Positive directions.",
        "Slices are exploratory. Choosing the most dramatic slice and tuning directly against it can overfit the same OOF evidence.",
      ],
    },
    ablation: {
      label: "Ablation test",
      title: "An ablation test changes one evidence source while keeping the rest of the experiment fixed.",
      body: [
        "To test a derived feature from the organizer table, train the same baseline with and without that feature using identical host-aware folds.",
        "The difference isolates the contribution of the new combination more cleanly than changing the table, model family, and validation at once.",
        "A successful Candidate feature should improve its intended cohort without quietly damaging macro F1 elsewhere.",
      ],
    },
    nestedValidation: {
      label: "Nested validation",
      title: "Nested validation chooses rules inside an outer training set, then tests them once outside it.",
      body: [
        "Thresholds can look helpful when selected on the same OOF predictions used to report the result.",
        "The nested rescue experiment selected thresholds using inner folds, then applied the chosen rule to an untouched outer fold.",
        "Its macro-F1 gain was only about 0.00014, which is why the simpler base ensemble remains the headline.",
      ],
    },
    negativeResult: {
      label: "Useful negative result",
      title: "A failed approach is useful when it rules out a plausible explanation.",
      body: [
        "Hierarchy showed that Candidate is not separated by one clean front-door detector. Tuning showed the baseline was not obviously under-optimized.",
        "Pruning showed that simplicity helps explanation more than score. Nested validation showed the rescue gain was not meaningfully better than the base ensemble.",
        "Together, those results redirect effort toward targeted tests on the permitted table and honest label-structure analysis instead of repeating generic tuning.",
      ],
    },
  };

  let previousFocus = null;

  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function openDrawer({ eyebrow, title, html, body }) {
    const drawer = $("#detailDrawer");
    previousFocus = document.activeElement;
    $("#drawerEyebrow").textContent = eyebrow || "Research detail";
    $("#drawerTitle").textContent = title;
    const drawerBody = $("#drawerBody");
    drawerBody.innerHTML = html || "";
    if (!html) {
      (Array.isArray(body) ? body : [body]).filter(Boolean).forEach((paragraph) => {
        const p = el("p");
        p.textContent = paragraph;
        drawerBody.appendChild(p);
      });
    }
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    $(".close-drawer").focus();
  }

  function closeDrawer() {
    const drawer = $("#detailDrawer");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
  }

  function conceptChip(key) {
    const concept = concepts[key];
    const button = el(
      "button",
      "concept-chip",
      `${escapeHtml(concept.label)} <i aria-hidden="true">?</i>`,
    );
    button.type = "button";
    button.setAttribute("aria-label", `Learn about ${concept.label}`);
    button.addEventListener("click", () =>
      openDrawer({ eyebrow: concept.label, title: concept.title, body: concept.body }),
    );
    return button;
  }

  function renderConcepts(selector, keys) {
    const root = $(selector);
    keys.forEach((key) => root.appendChild(conceptChip(key)));
  }

  function renderDecisionBrief() {
    const root = $("#candidateDecisionBrief");
    if (!root) return;
    const comparison = el("div", "candidate-score-comparison");
    evidence.scoreComparisons.forEach((row) => {
      const card = el(
        "button",
        `candidate-score-card ${row.id === "native-three-class" ? "active" : ""}`,
        `<span>${escapeHtml(row.label)}</span><strong>${fmt(row.macroF1, 4)}</strong><div><i style="width:${row.macroF1 * 100}%"></i></div><small>${row.rows.toLocaleString()} rows · ${row.classes} labels</small>`,
      );
      card.type = "button";
      card.addEventListener("click", () => {
        openDrawer({
          eyebrow: row.status.replaceAll("-", " "),
          title: row.question,
          body: [row.whySelected || row.whyNotSelected, `Candidate rows included: ${row.candidateRowsIncluded.toLocaleString()}. Macro F1: ${fmt(row.macroF1, 4)}.`],
        });
      });
      comparison.appendChild(card);
    });

    const circularity = el(
      "button",
      "candidate-circularity-card",
      `<span class="card-tag">Why leakage is not the answer</span><strong>The goal is prediction, not reconstruction of a later verdict.</strong><p>${escapeHtml(evidence.coreQuestion.circularity)}</p><small>Click to inspect the rule</small>`,
    );
    circularity.type = "button";
    circularity.addEventListener("click", () => openDrawer({
      eyebrow: "Leakage conservative",
      title: "Why later vetting fields are excluded",
      body: [
        evidence.coreQuestion.goal,
        evidence.coreQuestion.circularity,
        "Identifiers, links, comments, false-positive flags, koi_pdisposition, koi_score, constants, and all-missing fields are removed before fitting. kepid is retained only as a grouping key for validation, not as a predictive input.",
      ],
    }));

    const twoStage = el("div", "candidate-two-stage");
    twoStage.appendChild(el("h3", "", "Why the binary idea was not used twice"));
    twoStage.appendChild(el("p", "supporting-text", "The 0.9775 benchmark removes Candidate. Thresholding, hierarchy, and rescue then tested whether the binary decision could be converted back into the original three-label task."));
    evidence.twoStageComparison.forEach((row) => {
      const line = el("button", `candidate-approach-line status-${row.status}`, `<span>${escapeHtml(row.approach)}</span><strong>${fmt(row.macroF1, 4)}</strong><small>${escapeHtml(row.status.replaceAll("-", " "))}</small>`);
      line.type = "button";
      line.addEventListener("click", () => openDrawer({ eyebrow: row.status, title: row.approach, body: row.lesson }));
      twoStage.appendChild(line);
    });

    root.append(comparison, circularity, twoStage);
  }

  const journeySteps = [
    ["inventory", "01", "What counts as a Candidate error?", "Separate missed Candidates from resolved objects pulled into Candidate.", "Two different precision–recall problems become visible."],
    ["cohorts", "02", "Which real objects fail?", "Filter all 1,978 held-out Candidate rows and open an evidence card.", "Error directions, confidence, and model agreement stay inspectable."],
    ["features", "03", "Which measurements differ?", "Compare medians and middle-50% ranges across error cohorts.", "A feature difference becomes a hypothesis, not a causal claim."],
    ["slices", "04", "Where is error concentrated?", "Test radius, period, signal, centroid, multiplicity, and missingness slices.", "Row counts prevent a tiny dramatic slice from looking universal."],
    ["approaches", "05", "What already failed?", "Inspect every major modeling branch and the lesson it produced.", "Negative results prevent repeated effort and cherry-picking."],
    ["research", "06", "What is the next defensible test?", "Convert one observed pattern into a bounded grouped-fold experiment.", "Progress requires a success rule and a leakage warning before training."],
  ];

  function renderGuidedFlow() {
    const journey = $("#candidateJourney");
    journeySteps.forEach(([target, number, question, action, conclusion]) => {
      const button = el(
        "button",
        "journey-step",
        `<span>${number}</span><strong>${escapeHtml(question)}</strong><p>${escapeHtml(action)}</p><small>${escapeHtml(conclusion)}</small><i>Open chapter →</i>`,
      );
      button.type = "button";
      button.dataset.target = target;
      button.addEventListener("click", () => document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      journey.appendChild(button);
    });

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      $$(".journey-step", journey).forEach((button) => button.classList.toggle("active", button.dataset.target === visible.target.id));
    }, { rootMargin: "-28% 0px -58%", threshold: [0.05, 0.25, 0.5] });
    journeySteps.forEach(([target]) => {
      const section = document.getElementById(target);
      if (section) observer.observe(section);
    });
  }

  function cohortClass(cohort) {
    if (cohort === "Correct Candidate") return "correct";
    if (cohort === "Missed as Confirmed") return "confirmed";
    return "fp";
  }

  function renderInventory() {
    const summary = data.summary;
    $("#heroErrors").textContent = summary.candidateErrors.toLocaleString();
    $("#heroConfirmed").textContent = summary.missedAsConfirmed.toLocaleString();
    $("#heroFp").textContent = summary.missedAsFalsePositive.toLocaleString();

    const metrics = [
      ["Actual Candidates", summary.candidateRows, "The complete Candidate class."],
      ["Candidate recall", pct(summary.candidateRecall), `${summary.candidateCorrect.toLocaleString()} correctly recovered.`],
      ["Candidate misses", summary.candidateErrors, "Actual Candidates called a resolved class."],
      ["False Candidate calls", summary.falseCandidateCalls, "Resolved objects incorrectly called Candidate."],
    ];
    const grid = $("#inventoryMetrics");
    metrics.forEach(([label, value, note]) => {
      grid.appendChild(
        el(
          "div",
          "metric-card",
          `<span class="mini-label">${escapeHtml(label)}</span><strong>${typeof value === "number" ? value.toLocaleString() : value}</strong><p>${escapeHtml(note)}</p>`,
        ),
      );
    });

    const board = $("#inventoryBoard");
    const misses = el("div", "panel");
    misses.innerHTML = `
      <span class="card-tag">Problem A · missed Candidates</span>
      <h3>${summary.candidateErrors.toLocaleString()} actual Candidates were sent to a resolved class.</h3>
      <div class="flow-row">
        <div class="flow-card confirmed"><span class="mini-label">Missed as Confirmed</span><strong>${summary.missedAsConfirmed.toLocaleString()}</strong><p>Planet-like evidence outweighed the unresolved label.</p></div>
        <span class="flow-arrow" aria-hidden="true">↔</span>
        <div class="flow-card fp"><span class="mini-label">Missed as False Positive</span><strong>${summary.missedAsFalsePositive.toLocaleString()}</strong><p>Rejection-like evidence outweighed the unresolved label.</p></div>
      </div>`;
    board.appendChild(misses);

    const falseCalls = el("div", "panel");
    falseCalls.innerHTML = `
      <span class="card-tag">Problem B · false Candidate calls</span>
      <h3>${summary.falseCandidateCalls.toLocaleString()} resolved objects were pulled into Candidate.</h3>
      <div class="flow-row">
        <div class="flow-card confirmed"><span class="mini-label">Actual Confirmed</span><strong>${summary.confirmedCalledCandidate.toLocaleString()}</strong><p>Correct planet-like evidence was softened into uncertainty.</p></div>
        <span class="flow-arrow" aria-hidden="true">+</span>
        <div class="flow-card fp"><span class="mini-label">Actual False Positive</span><strong>${summary.falsePositiveCalledCandidate.toLocaleString()}</strong><p>Rejected signals were treated as unresolved instead.</p></div>
      </div>`;
    board.appendChild(falseCalls);

    const binary = el("div", "panel wide");
    binary.innerHTML = `<span class="card-tag">Binary diagnostic</span><h3>Candidates are a mixture, not one clean physical island.</h3>`;
    const rows = el("div", "binary-bucket-grid");
    data.binaryBuckets.forEach((bucket) => {
      rows.appendChild(
        el(
          "div",
          "truth-note",
          `<span class="mini-label">${escapeHtml(bucket.binary_bucket)}</span><strong>${bucket.rows.toLocaleString()} rows</strong><p>${bucket.errors.toLocaleString()} final-ensemble misses · ${pct(bucket.error_rate)} error rate</p>`,
        ),
      );
    });
    binary.appendChild(rows);
    board.appendChild(binary);
  }

  const explorerState = {
    query: "",
    cohort: "ALL",
    confidence: "ALL",
    binary: "ALL",
    agreement: "ALL",
    sort: "confidence_desc",
    page: 0,
    perPage: 14,
  };

  function filteredCandidates() {
    let rows = [...data.candidates];
    const query = explorerState.query.trim().toLowerCase();
    if (query) {
      rows = rows.filter(
        (row) =>
          row.kepoi_name.toLowerCase().includes(query) ||
          String(row.rowid).includes(query) ||
          String(row.kepid).includes(query),
      );
    }
    if (explorerState.cohort !== "ALL") {
      rows = rows.filter((row) => row.cohort === explorerState.cohort);
    }
    if (explorerState.confidence !== "ALL") {
      rows = rows.filter((row) => row.confidence_band === explorerState.confidence);
    }
    if (explorerState.binary !== "ALL") {
      rows = rows.filter((row) => row.binary_bucket === explorerState.binary);
    }
    if (explorerState.agreement === "ALL_WRONG") {
      rows = rows.filter((row) => row.all_baselines_wrong);
    }
    if (explorerState.agreement === "DISAGREE") {
      rows = rows.filter((row) => row.baseline_unique_predictions > 1);
    }
    if (explorerState.agreement === "HIGH_CONF_ERROR") {
      rows = rows.filter((row) => row.high_confidence_error);
    }
    const sorters = {
      confidence_desc: (a, b) => b.max_probability - a.max_probability,
      uncertainty_desc: (a, b) => b.uncertainty - a.uncertainty,
      models_wrong_desc: (a, b) => b.baseline_models_wrong - a.baseline_models_wrong,
      rowid_asc: (a, b) => a.rowid - b.rowid,
    };
    return rows.sort(sorters[explorerState.sort]);
  }

  function candidateResearchSignal(row) {
    if (row.high_confidence_error) {
      return "Priority label/data audit: the ensemble was wrong with at least 90% confidence, so simple uncertainty triage does not explain this miss.";
    }
    if (row.all_baselines_wrong) {
      return "Shared evidence gap: all eight baseline families missed this Candidate, pointing away from one weak algorithm and toward label ambiguity or missing measurements.";
    }
    if (row.baseline_unique_predictions > 1) {
      return "Boundary case: baseline families disagree on the label. Compare this row with physically similar correct Candidates before proposing a new feature.";
    }
    if (row.correct && row.max_probability < 0.55) {
      return "Useful near-boundary success: the final ensemble recovered Candidate despite low certainty. This can serve as a counterexample when studying nearby misses.";
    }
    return "Reference case: use this row inside its cohort when comparing features, model votes, and new-data hypotheses.";
  }

  function openCandidate(row) {
    const modelKeys = Object.keys(row).filter((key) => key.startsWith("pred_"));
    const featureKeys = [
      "koi_model_snr",
      "koi_prad",
      "koi_period",
      "koi_depth",
      "koi_count",
      "centroid_offset_max",
      "koi_bin_oedp_sig",
      "missing_feature_count",
    ];
    const modelVotes = modelKeys
      .map(
        (key) =>
          `<div class="model-vote"><span>${escapeHtml(titleCase(key))}</span><strong>${escapeHtml(row[key])}</strong></div>`,
      )
      .join("");
    const featureCards = featureKeys
      .map((key) => {
        const feature = data.featureProfiles.find((item) => item.key === key);
        return `<div class="drawer-feature"><span>${escapeHtml(feature?.label || titleCase(key))}</span><strong>${fmt(row[key], 3)}</strong></div>`;
      })
      .join("");
    const nestedNote = row.nested_changed_label
      ? `The nested rescue changed this row from ${row.base_ensemble_predicted || row.predicted} to ${row.nested_selected_rule_predicted || "another label"}.`
      : "The nested rescue left this row's base label unchanged.";
    openDrawer({
      eyebrow: `${row.cohort} · row ${row.rowid}`,
      title: row.kepoi_name,
      html: `
        <p>${escapeHtml(candidateResearchSignal(row))}</p>
        <div class="drawer-metrics">
          <div class="drawer-metric"><span>Final prediction</span><strong>${escapeHtml(row.predicted)}</strong></div>
          <div class="drawer-metric"><span>Max probability</span><strong>${pct(row.max_probability)}</strong></div>
          <div class="drawer-metric"><span>Candidate probability</span><strong>${pct(row.probability_candidate)}</strong></div>
          <div class="drawer-metric"><span>Baselines wrong</span><strong>${row.baseline_models_wrong} / 8</strong></div>
        </div>
        <div class="drawer-section"><h4>Binary-model diagnostic</h4>
          <p>${escapeHtml(row.binary_bucket)}. Mean Confirmed probability ${pct(row.mean_confirmed_probability)}; model spread ${pct(row.binary_model_spread)}.</p>
          <p>${row.confirmed_like_votes} Confirmed-like votes and ${row.false_positive_like_votes} False-Positive-like votes.</p>
        </div>
        <div class="drawer-section"><h4>Baseline family votes</h4><div class="model-vote-grid">${modelVotes}</div></div>
        <div class="drawer-section"><h4>Selected measurements</h4><div class="drawer-feature-grid">${featureCards}</div></div>
        <div class="drawer-section"><h4>Nested rescue check</h4><p>${escapeHtml(nestedNote)}</p></div>
        <div class="drawer-section"><h4>Research use</h4><div class="research-signal">${escapeHtml(candidateResearchSignal(row))}</div></div>`,
    });
  }

  function renderScatter(rows) {
    const root = $("#candidateScatter");
    root.innerHTML = "";
    if (!rows.length) {
      root.appendChild(el("div", "scatter-empty", "No rows match these filters."));
      return;
    }
    const step = Math.max(1, Math.ceil(rows.length / 220));
    rows.filter((_, index) => index % step === 0).slice(0, 220).forEach((row) => {
      const point = el("button", `scatter-point ${cohortClass(row.cohort)}`);
      point.type = "button";
      point.style.left = `${clamp(5 + row.mean_confirmed_probability * 90, 4, 96)}%`;
      point.style.top = `${clamp(92 - row.binary_model_spread * 82, 5, 94)}%`;
      point.setAttribute(
        "aria-label",
        `${row.kepoi_name}, ${row.cohort}, ${pct(row.max_probability)} confidence`,
      );
      point.title = `${row.kepoi_name} · ${row.cohort}`;
      point.addEventListener("click", () => openCandidate(row));
      root.appendChild(point);
    });
  }

  function renderCandidateList() {
    const rows = filteredCandidates();
    const pages = Math.max(1, Math.ceil(rows.length / explorerState.perPage));
    explorerState.page = clamp(explorerState.page, 0, pages - 1);
    const start = explorerState.page * explorerState.perPage;
    const visible = rows.slice(start, start + explorerState.perPage);
    const table = $("#candidateTable");
    table.innerHTML = "";
    table.appendChild(
      el(
        "div",
        "candidate-row candidate-header",
        "<strong>KOI</strong><strong>Outcome</strong><strong>Confidence</strong>",
      ),
    );
    visible.forEach((row) => {
      const button = el(
        "button",
        "candidate-row",
        `<span><strong>${escapeHtml(row.kepoi_name)}</strong><small> row ${row.rowid}</small></span><span class="cohort-pill ${cohortClass(row.cohort)}">${escapeHtml(row.cohort)}</span><span class="row-confidence">${pct(row.max_probability, 0)}</span>`,
      );
      button.type = "button";
      button.addEventListener("click", () => openCandidate(row));
      table.appendChild(button);
    });
    $("#filterSummary").textContent = `${rows.length.toLocaleString()} Candidate rows match · ${rows.filter((row) => !row.correct).length.toLocaleString()} misses`;
    $("#candidatePage").textContent = `Page ${explorerState.page + 1} of ${pages}`;
    $("#prevCandidates").disabled = explorerState.page === 0;
    $("#nextCandidates").disabled = explorerState.page >= pages - 1;
    renderScatter(rows);
  }

  function wireExplorer() {
    const controls = [
      ["#cohortFilter", "cohort"],
      ["#confidenceFilter", "confidence"],
      ["#binaryFilter", "binary"],
      ["#agreementFilter", "agreement"],
      ["#candidateSort", "sort"],
    ];
    controls.forEach(([selector, key]) => {
      $(selector).addEventListener("change", (event) => {
        explorerState[key] = event.target.value;
        explorerState.page = 0;
        renderCandidateList();
      });
    });
    $("#candidateSearch").addEventListener("input", (event) => {
      explorerState.query = event.target.value;
      explorerState.page = 0;
      renderCandidateList();
    });
    $("#prevCandidates").addEventListener("click", () => {
      explorerState.page -= 1;
      renderCandidateList();
    });
    $("#nextCandidates").addEventListener("click", () => {
      explorerState.page += 1;
      renderCandidateList();
    });
    renderCandidateList();
  }

  function openLinkedCandidate() {
    const objectId = new URLSearchParams(window.location.search).get("koi")?.trim();
    if (!objectId) return;
    const row = data.candidates.find(
      (candidate) => candidate.kepoi_name.toLowerCase() === objectId.toLowerCase(),
    );
    if (!row) return;
    explorerState.query = row.kepoi_name;
    explorerState.page = 0;
    $("#candidateSearch").value = row.kepoi_name;
    renderCandidateList();
    window.setTimeout(() => openCandidate(row), 120);
  }

  let selectedFeature = "koi_model_snr";

  function renderFeatureTabs() {
    const root = $("#featureTabs");
    data.featureProfiles.forEach((feature) => {
      const button = el(
        "button",
        `feature-tab ${feature.key === selectedFeature ? "active" : ""}`,
        escapeHtml(feature.label),
      );
      button.type = "button";
      button.addEventListener("click", () => {
        selectedFeature = feature.key;
        $$(".feature-tab", root).forEach((item) => item.classList.toggle("active", item === button));
        renderFeatureWorkbench();
      });
      root.appendChild(button);
    });
  }

  function renderFeatureWorkbench() {
    const feature = data.featureProfiles.find((item) => item.key === selectedFeature);
    const root = $("#featureWorkbench");
    const range = Math.max(1e-9, feature.display_max - feature.display_min);
    root.innerHTML = `
      <div class="feature-heading"><div><span class="card-tag">${escapeHtml(feature.unit)}</span><h3>${escapeHtml(feature.label)}</h3><p class="supporting-text">${escapeHtml(feature.plain)}</p></div><strong>${escapeHtml(feature.key)}</strong></div>`;
    const cohorts = el("div", "feature-cohorts");
    feature.cohorts.forEach((cohort) => {
      const width = cohort.median === null ? 0 : clamp(((cohort.median - feature.display_min) / range) * 100, 3, 100);
      cohorts.appendChild(
        el(
          "div",
          `feature-cohort ${cohortClass(cohort.name)}`,
          `<span class="mini-label">${escapeHtml(cohort.name)}</span><div><strong>${fmt(cohort.median, 3)}</strong><p>Median · ${cohort.rows.toLocaleString()} rows</p></div><div class="range-track"><div class="range-fill" style="--w:${width}%; --fill:${cohortClass(cohort.name) === "correct" ? "var(--teal)" : cohortClass(cohort.name) === "confirmed" ? "var(--blue)" : "var(--coral)"}"></div></div><p>Middle 50%: ${fmt(cohort.q25, 3)} to ${fmt(cohort.q75, 3)}<br>Missing: ${fmt(cohort.missing_pct, 1)}%</p>`,
        ),
      );
    });
    root.appendChild(cohorts);
    root.appendChild(
      el(
        "p",
        "feature-footnote",
        "The bars share this feature's 5th-to-95th percentile display range. Compare the printed medians and middle-50% ranges; bar length is not a model importance score.",
      ),
    );
  }

  let selectedSlice = "Transit signal strength";

  function renderSlices() {
    const dimensions = [...new Set(data.errorSlices.map((row) => row.dimension))];
    const tabs = $("#sliceTabs");
    dimensions.forEach((dimension) => {
      const button = el(
        "button",
        `slice-tab ${dimension === selectedSlice ? "active" : ""}`,
        escapeHtml(dimension),
      );
      button.type = "button";
      button.addEventListener("click", () => {
        selectedSlice = dimension;
        $$(".slice-tab", tabs).forEach((item) => item.classList.toggle("active", item === button));
        renderSliceGrid();
      });
      tabs.appendChild(button);
    });
    renderSliceGrid();
  }

  function renderSliceGrid() {
    const root = $("#sliceGrid");
    root.innerHTML = "";
    data.errorSlices
      .filter((row) => row.dimension === selectedSlice)
      .sort((a, b) => b.error_rate - a.error_rate)
      .forEach((row) => {
        root.appendChild(
          el(
            "article",
            "slice-card",
            `<span class="card-tag">${escapeHtml(row.slice)}</span><div><strong>${pct(row.error_rate)}</strong><p>Candidate error rate · ${row.errors.toLocaleString()} of ${row.rows.toLocaleString()} rows missed</p></div><div class="error-track"><div class="error-fill" style="--w:${row.error_rate * 100}%; --fill:${row.error_rate >= 0.5 ? "var(--coral)" : "var(--amber)"}"></div></div><div class="slice-split"><span>${row.missed_as_confirmed.toLocaleString()} → Confirmed</span><span>${row.missed_as_false_positive.toLocaleString()} → False Positive</span></div>`,
          ),
        );
      });
  }

  let approachGroup = "ALL";
  const approachGroups = {
    ALL: () => true,
    REFERENCE: (row) => ["Final model", "Strong baseline"].includes(row.category),
    SMALL: (row) => ["Small gain", "Near miss", "Interpretability win", "Tradeoff"].includes(row.category),
    FAILED: (row) => ["No breakthrough", "Failed formulation", "Useful clue"].includes(row.category),
    CAVEAT: (row) => ["Essential negative result", "Probability cleanup", "Audit only", "Different task"].includes(row.category),
  };

  function openApproach(row) {
    openDrawer({
      eyebrow: row.category,
      title: row.name,
      html: `
        <div class="drawer-metrics"><div class="drawer-metric"><span>Macro F1</span><strong>${fmt(row.macro_f1, 4)}</strong></div><div class="drawer-metric"><span>Candidate recall</span><strong>${row.candidate_recall === null ? "n/a" : fmt(row.candidate_recall, 4)}</strong></div></div>
        <div class="drawer-section"><h4>Hypothesis</h4><p>${escapeHtml(row.hypothesis)}</p></div>
        <div class="drawer-section"><h4>Measured outcome</h4><p>${escapeHtml(row.outcome)}</p></div>
        <div class="drawer-section"><h4>Why it did not replace the final model</h4><p>${escapeHtml(row.why)}</p></div>
        <div class="drawer-section"><h4>What the result established</h4><div class="research-signal">${escapeHtml(row.lesson)}</div></div>
        <div class="drawer-section"><h4>Evidence source</h4><p>${escapeHtml(row.source)}</p></div>`,
    });
  }

  function renderApproaches() {
    const filters = [
      ["ALL", "All approaches"],
      ["REFERENCE", "Final + reference"],
      ["SMALL", "Small gains"],
      ["FAILED", "Did not win"],
      ["CAVEAT", "Different task + audits + strict checks"],
    ];
    const filterRoot = $("#approachFilter");
    filters.forEach(([key, label]) => {
      const button = el("button", key === approachGroup ? "active" : "", label);
      button.type = "button";
      button.addEventListener("click", () => {
        approachGroup = key;
        $$("button", filterRoot).forEach((item) => item.classList.toggle("active", item === button));
        renderApproachGrid();
      });
      filterRoot.appendChild(button);
    });
    renderApproachGrid();
  }

  function renderApproachGrid() {
    const root = $("#approachGrid");
    root.innerHTML = "";
    data.approaches.filter(approachGroups[approachGroup]).forEach((row) => {
      const cardClass = row.category === "Final model" ? "final" : row.category === "Failed formulation" || row.category === "No breakthrough" ? "failed" : row.category === "Different task" || row.category === "Audit only" ? "different" : "";
      const delta = row.delta_from_final;
      const card = el(
        "button",
        `approach-card ${cardClass}`,
        `<span class="card-tag">${escapeHtml(row.category)}</span><div><h3>${escapeHtml(row.name)}</h3><p>${escapeHtml(row.outcome)}</p></div><div class="approach-score"><span class="mini-label">Macro F1</span><strong>${fmt(row.macro_f1, 4)}</strong><div class="score-track"><div class="score-fill" style="--w:${row.macro_f1 * 100}%; --fill:${row.category === "Final model" ? "var(--teal)" : "var(--blue)"}"></div></div><span class="delta">${delta > 0 ? "+" : ""}${fmt(delta, 4)} vs final · open full lesson</span></div>`,
      );
      card.type = "button";
      card.addEventListener("click", () => openApproach(row));
      root.appendChild(card);
    });
  }

  function renderResearch() {
    const root = $("#researchGrid");
    data.researchPriorities.forEach((item) => {
      const card = el(
          "button",
          "research-card",
          `<div class="rank">${item.rank}</div><div><span class="card-tag">Priority ${item.rank}</span><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.case)}</p><small>Open experiment plan →</small></div>`,
        );
      card.type = "button";
      card.addEventListener("click", () => openDrawer({
        eyebrow: `Priority ${item.rank}`,
        title: item.name,
        html: `<div class="drawer-section"><h4>Why test it</h4><p>${escapeHtml(item.case)}</p></div><div class="drawer-section"><h4>First bounded test</h4><p>${escapeHtml(item.firstTest)}</p></div><div class="drawer-section"><h4>Success means</h4><p>${escapeHtml(item.success)}</p></div><div class="drawer-section"><h4>Main risk</h4><p>${escapeHtml(item.risk)}</p></div>`,
      }));
      root.appendChild(card);
    });
  }

  function renderResources() {
    const root = $("#candidateResources");
    if (!root) return;
    root.appendChild(el("div", "candidate-resource-heading", `<span class="card-tag">Continue the evidence trail</span><h3>Read the paper for the complete methods, or reproduce the model directly.</h3>`));
    const links = el("div", "candidate-resource-links");
    evidence.downloads.forEach((resource) => {
      const link = el("a", "candidate-resource-link", `<strong>${escapeHtml(resource.label)}</strong><span>Open or download →</span>`);
      link.href = reproductionHref(resource);
      if (resource.href.endsWith(".ipynb") || resource.href.endsWith(".xlsx")) link.download = "";
      links.appendChild(link);
    });
    root.appendChild(links);
  }

  function wireGuide() {
    const guide = $("#guideBar");
    const reopen = $("#guideReopen");
    const collapse = () => {
      guide.classList.add("collapsed");
      reopen.classList.add("show");
    };
    const expand = () => {
      guide.classList.remove("collapsed");
      reopen.classList.remove("show");
    };
    $("#collapseGuide").addEventListener("click", collapse);
    reopen.addEventListener("click", expand);
    let autoCollapsed = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!autoCollapsed && window.scrollY > 240) {
          autoCollapsed = true;
          collapse();
        }
      },
      { passive: true },
    );

    const sections = $$('[data-chapter]');
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        $$("a", $("#chapterNav")).forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`);
        });
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: [0.05, 0.2, 0.5] },
    );
    sections.forEach((section) => observer.observe(section));
  }

  function wireDeploymentLinks() {
    const learnerLink = $(".learner-link");
    const configuredUrl = window.CANDIDATE_LAB_CONFIG?.learnerUrl?.trim();
    const integratedRoute = window.location.pathname.includes("/candidate-error-lab/");
    const learnerUrl = configuredUrl || (integratedRoute ? "../" : "");
    if (learnerUrl) learnerLink.href = learnerUrl;
    else learnerLink.hidden = true;
  }

  function drawSky() {
    const canvas = $("#skyCanvas");
    const context = canvas.getContext("2d");
    const rows = data.candidates.filter((_, index) => index % 45 === 0).slice(0, 64);
    const points = rows.map((row, index) => ({
      x: (index * 67) % 100,
      y: (row.max_probability * 74 + index * 13) % 100,
      r: 2 + row.max_probability * 4,
      color: row.correct ? "#4f7c4a" : row.predicted === "CONFIRMED" ? "#a9c095" : "#e78245",
      phase: index / 4,
    }));
    let frame = 0;
    let animation;

    function resize() {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function tick() {
      frame += 0.006;
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      context.fillStyle = "rgba(246, 247, 251, 0.82)";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
      points.forEach((point) => {
        const x = (point.x / 100) * window.innerWidth + Math.sin(frame + point.phase) * 12;
        const y = (point.y / 100) * window.innerHeight + Math.cos(frame + point.phase) * 8;
        context.beginPath();
        context.arc(x, y, point.r, 0, Math.PI * 2);
        context.fillStyle = point.color;
        context.globalAlpha = 0.27;
        context.fill();
      });
      context.globalAlpha = 1;
      animation = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) tick();
    else {
      context.fillStyle = "rgba(246, 247, 251, 0.82)";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }
    window.addEventListener("pagehide", () => cancelAnimationFrame(animation), { once: true });
  }

  function init() {
    renderDecisionBrief();
    renderConcepts("#inventoryConcepts", ["outOfFold", "candidateError", "falseCandidate", "highConfidence"]);
    renderConcepts("#cohortConcepts", ["cohort", "binaryLean", "modelDisagreement", "highConfidence"]);
    renderConcepts("#featureConcepts", ["iqr", "cohort", "ablation"]);
    renderConcepts("#sliceConcepts", ["errorRate", "cohort", "ablation"]);
    renderConcepts("#approachConcepts", ["negativeResult", "nestedValidation", "ablation"]);
    renderInventory();
    renderGuidedFlow();
    wireExplorer();
    openLinkedCandidate();
    renderFeatureTabs();
    renderFeatureWorkbench();
    renderSlices();
    renderApproaches();
    renderResearch();
    renderResources();
    wireDeploymentLinks();
    wireGuide();
    drawSky();
    $$('[data-close-drawer]').forEach((node) => node.addEventListener("click", closeDrawer));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeDrawer();
    });
  }

  init();
})();
