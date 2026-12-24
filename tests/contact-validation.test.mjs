import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateContactFields } from "../src/js/contact/contact.js";

describe("validateContactFields", () => {
  it("returns all required field errors in form order when fields are empty", () => {
    const errors = validateContactFields({
      name: "   ",
      email: "",
      message: "\n\t",
    });

    assert.deepEqual(
      errors.map((e) => e.field),
      ["name", "email", "message"],
    );
  });

  it("flags malformed email addresses", () => {
    const errors = validateContactFields({
      name: "Haru",
      email: "not-an-email",
      message: "Hello there!",
    });

    assert.equal(errors.length, 1);
    assert.equal(errors[0].field, "email");
  });

  it("flags fields that exceed max length", () => {
    const errors = validateContactFields({
      name: "A".repeat(101),
      email: `${"a".repeat(155)}@example.com`,
      message: "B".repeat(1001),
    });

    assert.deepEqual(
      errors.map((e) => e.field),
      ["name", "email", "message"],
    );
  });

  it("returns an empty array for valid input", () => {
    const errors = validateContactFields({
      name: "Alex Rivera",
      email: "alex@studio.dev",
      message: "Would love to collaborate on a project.",
    });

    assert.deepEqual(errors, []);
  });
});
