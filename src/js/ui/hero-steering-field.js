import { onDomReady } from "../core/dom.js";

const CELL_SPACING = 46;
const INFLUENCE_RADIUS = 220;
const BASE_LENGTH = 10;
const MAX_EXTRA_LENGTH = 8;

/**
 * Shortest-arc angular interpolation between two angles in radians.
 */
export function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

/**
 * Compute target angle and proximity influence [0, 1] for a steering vector cell.
 */
export function computeSteeringTarget(cellX, cellY, timeSec, pointer) {
  const ambientAngle =
    Math.sin(cellX * 0.0045 + timeSec * 0.45) * 0.65 +
    Math.cos(cellY * 0.0045 - timeSec * 0.35) * 0.65;

  if (!pointer?.active) {
    return { angle: ambientAngle, influence: 0 };
  }

  const dx = pointer.x - cellX;
  const dy = pointer.y - cellY;
  const dist = Math.hypot(dx, dy);

  if (dist >= INFLUENCE_RADIUS || dist < 1) {
    return { angle: ambientAngle, influence: 0 };
  }

  const falloff = 1 - dist / INFLUENCE_RADIUS;
  const smoothInfluence = falloff * falloff * (3 - 2 * falloff);
  const towardPointer = Math.atan2(dy, dx);

  return {
    angle: lerpAngle(ambientAngle, towardPointer, smoothInfluence),
    influence: smoothInfluence,
  };
}

function initHeroSteeringField() {
  const hero = document.getElementById("hero");
  const canvas = document.getElementById("hero-steering-canvas");
  const toggleBtn = document.getElementById("hero-field-toggle");
  if (!hero || !canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let userPaused = Boolean(reducedMotionQuery?.matches);
  let heroVisible = true;
  let rafId = null;
  let cells = [];
  let width = 0;
  let height = 0;
  let lastFrameMs = 0;
  let simTime = 0;

  const pointer = { x: 0, y: 0, active: false };

  function syncToggleUi() {
    if (!toggleBtn) return;
    toggleBtn.setAttribute("aria-pressed", String(userPaused));
    toggleBtn.setAttribute(
      "aria-label",
      userPaused ? "Resume hero steering field animation" : "Pause hero steering field animation",
    );
    toggleBtn.textContent = userPaused ? "Field: Paused" : "Field: Live";
  }

  function rebuildGrid() {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nextCells = [];
    const offsetX = (width % CELL_SPACING) * 0.5 + CELL_SPACING * 0.5;
    const offsetY = (height % CELL_SPACING) * 0.5 + CELL_SPACING * 0.5;

    for (let y = offsetY; y < height; y += CELL_SPACING) {
      for (let x = offsetX; x < width; x += CELL_SPACING) {
        const initial = computeSteeringTarget(x, y, simTime, null);
        nextCells.push({ x, y, angle: initial.angle, influence: 0 });
      }
    }
    cells = nextCells;
  }

  function readColors() {
    const styles = getComputedStyle(document.documentElement);
    const isLight = document.documentElement.classList.contains("light-theme");
    return {
      base: styles.getPropertyValue("--text-muted").trim() || (isLight ? "#595966" : "#9494a3"),
      accent: styles.getPropertyValue("--accent-primary").trim() || "#e04150",
      baseAlpha: isLight ? 0.2 : 0.16,
      accentAlpha: isLight ? 0.65 : 0.72,
    };
  }

  function drawFrame(dtSec) {
    ctx.clearRect(0, 0, width, height);
    const { base, accent, baseAlpha, accentAlpha } = readColors();
    const stepFactor = Math.min(1, dtSec * 8);

    ctx.lineWidth = 1.25;
    ctx.lineCap = "round";

    for (const cell of cells) {
      const target = computeSteeringTarget(cell.x, cell.y, simTime, pointer);
      cell.angle = dtSec > 0 ? lerpAngle(cell.angle, target.angle, stepFactor) : target.angle;
      cell.influence += (target.influence - cell.influence) * (dtSec > 0 ? stepFactor : 1);

      const len = BASE_LENGTH + cell.influence * MAX_EXTRA_LENGTH;
      const cos = Math.cos(cell.angle);
      const sin = Math.sin(cell.angle);
      const half = len * 0.5;
      const x0 = cell.x - cos * half;
      const y0 = cell.y - sin * half;
      const x1 = cell.x + cos * half;
      const y1 = cell.y + sin * half;

      ctx.strokeStyle = cell.influence > 0.12 ? accent : base;
      ctx.globalAlpha =
        cell.influence > 0.12 ? baseAlpha + (accentAlpha - baseAlpha) * cell.influence : baseAlpha;

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      // Small directional chevron head (Unity Gizmos arrow cue)
      const headLen = 3.2 + cell.influence * 1.4;
      const leftAngle = cell.angle + Math.PI * 0.78;
      const rightAngle = cell.angle - Math.PI * 0.78;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(leftAngle) * headLen, y1 + Math.sin(leftAngle) * headLen);
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(rightAngle) * headLen, y1 + Math.sin(rightAngle) * headLen);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick(nowMs) {
    if (userPaused || !heroVisible || document.hidden) {
      rafId = null;
      return;
    }
    const dtSec = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
    lastFrameMs = nowMs;
    simTime += dtSec;
    drawFrame(dtSec);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (userPaused || !heroVisible || document.hidden || rafId !== null) return;
    lastFrameMs = 0;
    rafId = requestAnimationFrame(tick);
  }

  hero.addEventListener(
    "pointermove",
    (event) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
      if (userPaused) {
        drawFrame(0);
      }
    },
    { passive: true },
  );

  hero.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  toggleBtn?.addEventListener("click", () => {
    userPaused = !userPaused;
    syncToggleUi();
    if (userPaused) {
      stopLoop();
      drawFrame(0);
    } else {
      startLoop();
    }
  });

  reducedMotionQuery?.addEventListener?.("change", (event) => {
    userPaused = event.matches;
    syncToggleUi();
    if (userPaused) {
      stopLoop();
      drawFrame(0);
    } else {
      startLoop();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  });

  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(
      (entries) => {
        heroVisible = Boolean(entries[0]?.isIntersecting);
        if (heroVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(hero);
  }

  if (typeof ResizeObserver === "function") {
    const resizeObserver = new ResizeObserver(() => {
      rebuildGrid();
      drawFrame(0);
    });
    resizeObserver.observe(hero);
  }

  const themeObserver = new MutationObserver(() => {
    if (userPaused) drawFrame(0);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  rebuildGrid();
  syncToggleUi();
  drawFrame(0);
  startLoop();
}

void onDomReady(initHeroSteeringField);
