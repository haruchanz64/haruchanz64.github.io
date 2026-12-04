import bundledGithubProjects from "../../data/github-projects.json" with { type: "json" };
import { onDomReady } from "../core/dom.js";
import { resolveToolDetails } from "../projects/project-details.js";
import { openProjectModal } from "../projects/project-modal.js";

const PLOT_LEFT = 36;
const PLOT_RIGHT = 344;
const PLOT_TOP = 20;
const PLOT_BOTTOM = 152;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;

export function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Evaluate a parametric Utility AI response curve on [0, 1].
 * Matches the core curve families in UtilityAI (Linear, Polynomial, Logistic, Step + Invert).
 */
export function evaluateResponseCurve(
  rawX,
  { type = "polynomial", exponent = 2.2, invert = true } = {},
) {
  const x = clamp01(rawX);
  const k = Math.max(0.1, Number(exponent) || 1);
  let y = x;

  switch (type) {
    case "linear":
      y = x;
      break;
    case "polynomial":
      y = x ** k;
      break;
    case "logistic": {
      const steepness = k * 4;
      const raw = 1 / (1 + Math.exp(-steepness * (x - 0.5)));
      const min = 1 / (1 + Math.exp(steepness * 0.5));
      const max = 1 / (1 + Math.exp(-steepness * 0.5));
      y = max > min ? (raw - min) / (max - min) : raw;
      break;
    }
    case "step":
      y = x >= 0.5 ? 1 : 0;
      break;
    default:
      y = x;
      break;
  }

  return clamp01(invert ? 1 - y : y);
}

/**
 * Dave Mark compensated product scoring used by UtilityAI.
 * Prevents actions with more considerations from being unfairly penalized.
 */
export function computeCompensatedScore(considerations) {
  if (!Array.isArray(considerations) || considerations.length === 0) return 0;
  const count = considerations.length;
  const rawProduct = considerations.reduce((acc, value) => acc * clamp01(value), 1);
  const modFactor = 1 - 1 / count;
  const makeUpValue = (1 - rawProduct) * modFactor;
  return clamp01(rawProduct + makeUpValue * rawProduct);
}

function initUtilityAiDemo() {
  const root = document.getElementById("utility-ai-demo");
  if (!root) return;

  const curvePath = document.getElementById("utility-curve-path");
  const crosshairX = document.getElementById("utility-crosshair-x");
  const curveDot = document.getElementById("utility-curve-dot");
  const curveReadout = document.getElementById("demo-curve-readout");
  const curveButtons = Array.from(root.querySelectorAll(".demo-curve-btn"));
  const exponentInput = document.getElementById("demo-exponent");
  const exponentVal = document.getElementById("demo-exponent-val");
  const invertBtn = document.getElementById("demo-invert");
  const invertVal = document.getElementById("demo-invert-val");

  const healthInput = document.getElementById("bb-health");
  const healthVal = document.getElementById("bb-health-val");
  const ammoInput = document.getElementById("bb-ammo");
  const ammoVal = document.getElementById("bb-ammo-val");
  const distanceInput = document.getElementById("bb-distance");
  const distanceVal = document.getElementById("bb-distance-val");
  const winnerLabel = document.getElementById("demo-winner-label");
  const inspectBtn = document.getElementById("utility-demo-inspect");

  const state = {
    type: "polynomial",
    exponent: 2.2,
    invert: true,
    health: 0.35,
    ammo: 0.6,
    distance: 0.4,
  };

  function render() {
    // 1. Draw SVG response curve across 60 sample points
    const samples = 60;
    const pathCommands = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const y = evaluateResponseCurve(t, state);
      const px = (PLOT_LEFT + t * PLOT_WIDTH).toFixed(1);
      const py = (PLOT_BOTTOM - y * PLOT_HEIGHT).toFixed(1);
      pathCommands.push(`${i === 0 ? "M" : "L"}${px},${py}`);
    }
    curvePath?.setAttribute("d", pathCommands.join(" "));

    // 2. Plot active health input on the curve
    const activeY = evaluateResponseCurve(state.health, state);
    const dotX = (PLOT_LEFT + state.health * PLOT_WIDTH).toFixed(1);
    const dotY = (PLOT_BOTTOM - activeY * PLOT_HEIGHT).toFixed(1);
    crosshairX?.setAttribute("x1", dotX);
    crosshairX?.setAttribute("x2", dotX);
    curveDot?.setAttribute("cx", dotX);
    curveDot?.setAttribute("cy", dotY);
    if (curveReadout) {
      curveReadout.textContent = `f(${state.health.toFixed(2)}) = ${activeY.toFixed(2)}`;
    }

    // 3. Evaluate 3 NPC actions using Dave Mark compensated scoring
    const scores = [
      {
        key: "heal",
        label: "Heal Self",
        score: computeCompensatedScore([activeY, 0.35 + 0.65 * state.distance]),
      },
      {
        key: "engage",
        label: "Engage Target",
        score: computeCompensatedScore([
          evaluateResponseCurve(state.ammo, { type: "polynomial", exponent: 0.7, invert: false }),
          evaluateResponseCurve(state.distance, { type: "linear", invert: true }),
          evaluateResponseCurve(state.health, { type: "polynomial", exponent: 0.6, invert: false }),
        ]),
      },
      {
        key: "cover",
        label: "Take Cover",
        score: computeCompensatedScore([
          evaluateResponseCurve(state.health, { type: "polynomial", exponent: 1.5, invert: true }),
          evaluateResponseCurve(state.distance, {
            type: "polynomial",
            exponent: 1.2,
            invert: true,
          }),
        ]),
      },
    ];

    const winner = scores.reduce(
      (best, item) => (item.score > best.score ? item : best),
      scores[0],
    );
    if (winnerLabel) {
      winnerLabel.textContent = `Winner: ${winner.label}`;
    }

    for (const item of scores) {
      const row = root.querySelector(`.demo-score-row[data-action="${item.key}"]`);
      if (!row) continue;
      const valueEl = row.querySelector(".demo-score-value");
      const barEl = row.querySelector(".demo-score-bar");
      const isWinner = item.key === winner.key;
      if (valueEl) {
        valueEl.textContent = item.score.toFixed(2);
        valueEl.className = `demo-score-value tabular-nums ${isWinner ? "text-accent font-semibold" : "text-text-secondary"}`;
      }
      if (barEl) {
        barEl.style.width = `${Math.round(item.score * 100)}%`;
        barEl.className = `demo-score-bar h-full transition-[width] duration-150 ${isWinner ? "bg-accent" : "bg-text-muted/60"}`;
      }
    }

    // 4. Sync control readouts
    const exponentUnused = state.type === "linear" || state.type === "step";
    if (exponentInput) {
      exponentInput.disabled = exponentUnused;
    }
    if (exponentVal) {
      exponentVal.textContent = exponentUnused ? "N/A" : state.exponent.toFixed(1);
      exponentVal.classList.toggle("opacity-50", exponentUnused);
    }
    if (invertVal) invertVal.textContent = state.invert ? "Inverted" : "Direct";
    if (invertBtn) {
      invertBtn.setAttribute("aria-pressed", String(state.invert));
      invertBtn.textContent = `Invert Output (1 - y): ${state.invert ? "ON" : "OFF"}`;
    }
    if (healthVal) healthVal.textContent = `${Math.round(state.health * 100)}%`;
    if (ammoVal) ammoVal.textContent = `${Math.round(state.ammo * 100)}%`;
    if (distanceVal) distanceVal.textContent = `${Math.round(state.distance * 100)}%`;

    for (const btn of curveButtons) {
      const isActive = btn.dataset.curve === state.type;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    }
  }

  for (const btn of curveButtons) {
    btn.addEventListener("click", () => {
      state.type = btn.dataset.curve || "polynomial";
      render();
    });
  }

  exponentInput?.addEventListener("input", () => {
    state.exponent = Number.parseFloat(exponentInput.value) || 1;
    render();
  });

  invertBtn?.addEventListener("click", () => {
    state.invert = !state.invert;
    render();
  });

  healthInput?.addEventListener("input", () => {
    state.health = (Number.parseFloat(healthInput.value) || 0) / 100;
    render();
  });

  ammoInput?.addEventListener("input", () => {
    state.ammo = (Number.parseFloat(ammoInput.value) || 0) / 100;
    render();
  });

  distanceInput?.addEventListener("input", () => {
    state.distance = (Number.parseFloat(distanceInput.value) || 0) / 100;
    render();
  });

  inspectBtn?.addEventListener("click", () => {
    const repo = bundledGithubProjects.find((p) => p.name === "UtilityAI");
    if (!repo) return;
    openProjectModal(resolveToolDetails(repo), inspectBtn);
  });

  render();
}

void onDomReady(initUtilityAiDemo);
