import { PrinterService } from "../proto/generated/printer_connect.js";

export function printerService(router, queueProcessor) {
  router.service(PrinterService, {
    async print(req) {
      try {
        const id = await queueProcessor.addJob(req.message, req.template);
        return { id };
      } catch (error) {
        console.error("Print error:", error);
        throw new Error("Failed to add print job");
      }
    },

    async printBulk(req) {
      try {
        if (!req.messages || !Array.isArray(req.messages)) {
          throw new Error("Invalid messages array");
        }

        console.log("Processing bulk request:", {
          count: req.messages.length,
          template: req.template || "default",
        });

        const ids = await queueProcessor.addBulkJobs(
          req.messages,
          req.template
        );
        return { ids };
      } catch (error) {
        console.error("Bulk print failed:", {
          error: error.message,
          stack: error.stack,
        });
        throw new Error("Failed to process bulk print");
      }
    },

    async *lastPrinted(_req, { signal }) {
      try {
        while (!signal.aborted) {
          const job = await queueProcessor.getLastPrinted();

          if (job) {
            yield {
              message: job.message,
              formattedMessage: job.message,
              timestamp: job.printed_at || job.created_at,
            };
          }

          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error("Last printed error:", error);
        throw new Error("Failed to get last printed");
      }
    },
  });
}