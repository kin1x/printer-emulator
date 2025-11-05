import { PrintQueue } from "../database/queue.js";
import { OutputManager } from "../output/index.js";
import { TemplateLoader } from "../templates/loader.js";
import { formatMessage } from "../templates/formatter.js";
import { env as config } from "../config/env.js";

export class QueueProcessor {
  constructor(userConfig = {}) {
    const finalConfig = { ...config, ...userConfig };
    this.queue = new PrintQueue(finalConfig.DB_PATH);
    this.outputs = new OutputManager(finalConfig);
    this.templateLoader = new TemplateLoader(finalConfig.TEMPLATES_DIR);
    this.isProcessing = false;
  }

  async start() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    while (this.isProcessing) {
      try {
        const jobs = await this.queue.getPendingJobs();

        for (const job of jobs) {
          const formatted = formatMessage(
            this.templateLoader,
            job.message,
            job.template
          );

          const success = await this.outputs.sendAll(formatted);

          if (success) {
            await this.queue.markJobAsPrinted(job.id);
          } else {
            console.error(`Failed to send job ${job.id}, will retry`);
          }
        }
      } catch (error) {
        console.error("Queue processing error:", error.message);
      }

      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  async addJob(message, template) {
    return this.queue.addJob(message, template);
  }

  async addBulkJobs(messages, template) {
    return this.queue.addBulkJobs(messages, template);
  }

  async getLastPrinted() {
    return this.queue.getLastPrinted();
  }

  stop() {
    this.isProcessing = false;
    this.outputs.close();
    this.queue.close();
  }
}