import { describe, test, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { PrintQueue } from "../../src/database/queue.js";
import { QueueProcessor } from "../../src/services/processor.js";
import {
  readFileSync,
  unlinkSync,
  writeFileSync,
  mkdirSync,
  rmdirSync,
} from "node:fs";
import { randomUUID } from "node:crypto";

describe("QueueProcessor Integration Test", () => {
  let queue;
  let processor;
  const testFile = "test-queue-output.log";
  const testTemplatesDir = "./test-templates";

  beforeEach(async () => {
    mkdirSync(testTemplatesDir, { recursive: true });
    writeFileSync(`${testTemplatesDir}/default.tpl`, "DEFAULT: {message}\n");
    writeFileSync(
      `${testTemplatesDir}/custom.tpl`,
      "CUSTOM: {message} ({timestamp})\n"
    );
    queue = new PrintQueue(":memory:");

    processor = new QueueProcessor({
      DB_PATH: ":memory:",
      OUTPUT_MODE: "file",
      FILE_OUTPUTS: [testFile],
      TEMPLATES_DIR: testTemplatesDir,
      TCP_OUTPUTS: [],
    });
  });

  afterEach(() => {
    processor.stop();
    try {
      unlinkSync(testFile);
    } catch {}

    try {
      unlinkSync(`${testTemplatesDir}/default.tpl`);
      unlinkSync(`${testTemplatesDir}/custom.tpl`);
      rmdirSync(testTemplatesDir);
    } catch {}
  });

  test("should process single job with default template", async () => {
    const testMessage = `Test message ${randomUUID()}`;
    await queue.addJob(testMessage, "default");

    processor.start();
    await waitForFileContent(testFile, testMessage);

    const content = readFileSync(testFile, "utf-8");
    assert.match(content, new RegExp(`DEFAULT: ${testMessage}`));
  });

  test("should process bulk jobs with custom template", async () => {
    const messages = [
      `Bulk message 1 ${randomUUID()}`,
      `Bulk message 2 ${randomUUID()}`,
    ];

    await queue.addBulkJobs(messages, "custom");
    processor.start();

    await waitForFileContent(testFile, messages[1]);

    const content = readFileSync(testFile, "utf-8");
    assert.match(
      content,
      /CUSTOM: .+ \(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\)/
    );
  });

  test("should mark jobs as printed after processing", async () => {
    const testMessage = `Status test ${randomUUID()}`;
    const jobId = await queue.addJob(testMessage);

    processor.start();
    await waitForFileContent(testFile, testMessage);

    const jobStatus = await queue.getJobStatus(jobId);
    assert.strictEqual(jobStatus, "printed");
  });

  test("should handle template errors gracefully", async () => {
    const testMessage = `Error test ${randomUUID()}`;
    await queue.addJob(testMessage, "nonexistent");

    processor.start();
    await waitForFileContent(testFile, testMessage);

    const content = readFileSync(testFile, "utf-8");
    assert.match(content, new RegExp(`${testMessage}\n`));
  });

  async function waitForFileContent(filePath, expectedContent, timeout = 3000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        const content = readFileSync(filePath, "utf-8");
        if (content.includes(expectedContent)) {
          return;
        }
      } catch (err) {}
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timeout waiting for content: ${expectedContent}`);
  }
});