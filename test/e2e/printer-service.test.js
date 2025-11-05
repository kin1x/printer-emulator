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
  existsSync,
} from "node:fs";
import { randomUUID } from "node:crypto";

describe("QueueProcessor Integration Tests", () => {
  const TEST_DB = ":memory:";
  const TEST_FILE = "test-queue-output.log";
  const TEMPLATES_DIR = "./test-templates";
  let queue;
  let processor;

  beforeEach(async () => {
    mkdirSync(TEMPLATES_DIR, { recursive: true });
    writeFileSync(`${TEMPLATES_DIR}/default.tpl`, "DEFAULT: {message}\n");
    writeFileSync(
      `${TEMPLATES_DIR}/custom.tpl`,
      "CUSTOM: {message} ({timestamp})\n"
    );
    queue = new PrintQueue(TEST_DB);
    processor = new QueueProcessor({
      DB_PATH: TEST_DB,
      OUTPUT_MODE: "file",
      FILE_OUTPUTS: [TEST_FILE],
      TEMPLATES_DIR,
      TCP_OUTPUTS: [],
    });
  });

  afterEach(() => {
    processor.stop();
    try {
      unlinkSync(TEST_FILE);
    } catch {}
    try {
      unlinkSync(`${TEMPLATES_DIR}/default.tpl`);
    } catch {}
    try {
      unlinkSync(`${TEMPLATES_DIR}/custom.tpl`);
    } catch {}
    try {
      rmdirSync(TEMPLATES_DIR);
    } catch {}
  });

  test("should process single job with default template", async () => {
    const testMessage = `Test message ${randomUUID()}`;
    await queue.addJob(testMessage, "default");

    processor.start();
    await waitForFileContent(TEST_FILE, testMessage);

    const content = readFileSync(TEST_FILE, "utf-8");
    assert.match(content, new RegExp(`DEFAULT: ${testMessage}`));
  });

  test("should process bulk jobs with custom template", async () => {
    const messages = [
      `Bulk message 1 ${randomUUID()}`,
      `Bulk message 2 ${randomUUID()}`,
    ];

    await queue.addBulkJobs(messages, "custom");
    processor.start();

    await waitForFileContent(TEST_FILE, messages[1]);

    const content = readFileSync(TEST_FILE, "utf-8");

    assert.match(
      content,
      /CUSTOM: .+ \(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z\)/
    );
  });

  test("should recover pending jobs after restart", async () => {
    const testMessage = `Recovery test ${randomUUID()}`;
    await queue.addJob(testMessage);
    processor.stop();
    processor = new QueueProcessor({
      DB_PATH: TEST_DB,
      FILE_OUTPUTS: [TEST_FILE],
      TEMPLATES_DIR,
    });

    processor.start();
    await waitForFileContent(TEST_FILE, testMessage);

    const content = readFileSync(TEST_FILE, "utf-8");
    assert.match(content, new RegExp(testMessage));
  });

  test("should handle template errors gracefully", async () => {
    const testMessage = `Error test ${randomUUID()}`;
    await queue.addJob(testMessage, "nonexistent");

    processor.start();
    await waitForFileContent(TEST_FILE, testMessage);

    const content = readFileSync(TEST_FILE, "utf-8");
    assert.match(content, new RegExp(`${testMessage}\n`));
  });

  test("should mark jobs as printed after successful processing", async () => {
    const testMessage = `Status test ${randomUUID()}`;
    const jobId = await queue.addJob(testMessage);

    processor.start();
    await waitForFileContent(TEST_FILE, testMessage);

    const jobStatus = await queue.getJobStatus(jobId);
    assert.strictEqual(jobStatus, "printed");
  });

  async function waitForFileContent(filePath, expectedContent, timeout = 3000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (existsSync(filePath)) {
        const content = readFileSync(filePath, "utf-8");
        if (content.includes(expectedContent)) {
          return;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timeout waiting for content: ${expectedContent}`);
  }
});