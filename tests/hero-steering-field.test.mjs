import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeSteeringTarget, lerpAngle } from "../src/js/ui/hero-steering-field.js";

describe("Hero steering field math", () => {
  it("interpolates angles along the shortest arc across the PI boundary", () => {
    const result = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    assert.ok(Math.abs(Math.abs(result) - Math.PI) < 1e-6);
  });

  it("returns zero influence when pointer is inactive or far away", () => {
    const inactive = computeSteeringTarget(100, 100, 0, { x: 110, y: 110, active: false });
    assert.equal(inactive.influence, 0);

    const far = computeSteeringTarget(0, 0, 0, { x: 500, y: 500, active: true });
    assert.equal(far.influence, 0);
  });

  it("steers toward the pointer with smooth positive influence inside radius", () => {
    const near = computeSteeringTarget(100, 100, 0, { x: 140, y: 100, active: true });
    assert.ok(near.influence > 0.5 && near.influence <= 1);
  });
});
