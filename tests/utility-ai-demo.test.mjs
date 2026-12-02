import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeCompensatedScore, evaluateResponseCurve } from "../src/js/ui/utility-ai-demo.js";

describe("Utility AI response curve evaluation", () => {
  it("evaluates linear, polynomial, logistic, and step curves within [0, 1]", () => {
    assert.equal(evaluateResponseCurve(0.25, { type: "linear", invert: false }), 0.25);
    assert.equal(evaluateResponseCurve(0.25, { type: "linear", invert: true }), 0.75);
    assert.ok(
      Math.abs(
        evaluateResponseCurve(0.5, { type: "polynomial", exponent: 2, invert: false }) - 0.25,
      ) < 1e-9,
    );
    assert.equal(evaluateResponseCurve(0.49, { type: "step", invert: false }), 0);
    assert.equal(evaluateResponseCurve(0.5, { type: "step", invert: false }), 1);

    const logisticMid = evaluateResponseCurve(0.5, {
      type: "logistic",
      exponent: 2,
      invert: false,
    });
    assert.ok(Math.abs(logisticMid - 0.5) < 1e-6);
  });

  it("clamps out-of-range inputs safely", () => {
    assert.equal(evaluateResponseCurve(-5, { type: "linear", invert: false }), 0);
    assert.equal(evaluateResponseCurve(10, { type: "linear", invert: false }), 1);
  });
});

describe("Dave Mark compensated scoring", () => {
  it("returns 0 for empty considerations and preserves single-consideration scores", () => {
    assert.equal(computeCompensatedScore([]), 0);
    assert.ok(Math.abs(computeCompensatedScore([0.6]) - 0.6) < 1e-9);
  });

  it("compensates multi-consideration products upward above raw product", () => {
    const raw = 0.7 * 0.7 * 0.7;
    const compensated = computeCompensatedScore([0.7, 0.7, 0.7]);
    assert.ok(compensated > raw);
    assert.ok(compensated <= 1);
  });
});
