import { describe, test, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { TemplateLoader } from "../../src/templates/loader.js";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";

describe("TemplateLoader", () => {
  const testDir = "./test_templates";
  beforeEach(() => {
    rmSync(testDir, { recursive: true, force: true });
    mkdirSync(testDir, { recursive: true });
  });
  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true });
  });

  test("should load template from file with explicit .tpl extension", () => {
    const templateContent = "Template content";
    writeFileSync(path.join(testDir, "test.tpl"), templateContent);

    const loader = new TemplateLoader(testDir);
    const content = loader.load("test.tpl");

    assert.strictEqual(content, templateContent);
  });

  test("should load template from file without .tpl extension", () => {
    const templateContent = "Template content";
    writeFileSync(path.join(testDir, "test.tpl"), templateContent);

    const loader = new TemplateLoader(testDir);
    const content = loader.load("test");

    assert.strictEqual(content, templateContent);
  });

  test("should cache loaded templates", () => {
    const initialContent = "Initial content";
    writeFileSync(path.join(testDir, "test.tpl"), initialContent);

    const loader = new TemplateLoader(testDir);
    const firstLoad = loader.load("test");

    writeFileSync(path.join(testDir, "test.tpl"), "Changed content");

    const secondLoad = loader.load("test");

    assert.strictEqual(secondLoad, firstLoad);
    assert.notEqual(secondLoad, "Changed content");
  });

  test("should throw error for non-existent template", () => {
    const loader = new TemplateLoader(testDir);

    assert.throws(() => loader.load("missing"), {
      name: "Error",
      message: /Template file not found: .*missing\.tpl/,
    });
  });
});