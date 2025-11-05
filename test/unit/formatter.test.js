import { describe, test } from "node:test";
import assert from "node:assert";
import { formatMessage } from "../../src/templates/formatter.js";

class MockTemplateLoader {
  constructor(templates = {}) {
    this.templates = templates;
  }

  load(name) {
    if (!this.templates[name]) {
      throw new Error(`Template not found: ${name}`);
    }
    return this.templates[name];
  }
}

describe("MessageFormatter", () => {
  test("should replace placeholders in template", () => {
    const loader = new MockTemplateLoader({
      invoice: "INVOICE {message}\nDate: {timestamp}\nTotal: {amount} USD",
    });

    const result = formatMessage(loader, "#42", "invoice");

    assert.match(
      result,
      /^INVOICE #42\nDate: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\nTotal: {amount} USD\n$/
    );
  });
  test("should add newline when template not found", () => {
    const loader = new MockTemplateLoader({});
    const result = formatMessage(loader, "Emergency alert", "alert");
    assert.strictEqual(result, "Emergency alert\n");
  });

  test("should preserve template without placeholders", () => {
    const loader = new MockTemplateLoader({
      static: "Static content\n",
    });
    const result = formatMessage(loader, "ignored", "static");
    assert.strictEqual(result, "Static content\n");
  });

  test("should handle empty message in template", () => {
    const loader = new MockTemplateLoader({
      empty: "Template: {message}\n",
    });
    const result = formatMessage(loader, "", "empty");
    assert.strictEqual(result, "Template: \n");
  });

  test("should preserve newlines in message and template", () => {
    const loader = new MockTemplateLoader({
      multiline: "Header:\n{message}\nFooter",
    });
    const result = formatMessage(loader, "Line1\nLine2", "multiline");
    assert.strictEqual(result, "Header:\nLine1\nLine2\nFooter\n");
  });

  test("should add newline to template without trailing newline", () => {
    const loader = new MockTemplateLoader({
      nonewline: "No newline here",
    });
    const result = formatMessage(loader, "test", "nonewline");
    assert.strictEqual(result, "No newline here\n");
  });
});