import { TCPSender } from "./tcp.js";
import { FileSender } from "./file.js";

export class OutputManager {
  constructor(config) {
    this.senders = [];
    (config.TCP_OUTPUTS || []).forEach(({ host, port }) => {
      this.senders.push(new TCPSender({ host, port: parseInt(port) }));
    });

    (config.FILE_OUTPUTS || []).forEach((path) => {
      this.senders.push(new FileSender({ path }));
    });

    if (this.senders.length === 0) {
      console.warn("No outputs configured! Using default file output");
      this.senders.push(new FileSender({ path: "output.log" }));
    }
  }

  async sendAll(message) {
    const results = await Promise.allSettled(
      this.senders.map((sender) =>
        sender.send(message).catch((e) => {
          console.error(`[${sender.constructor.name}] Error:`, e.message);
          return false;
        })
      )
    );

    return results.some((r) => r.status === "fulfilled" && r.value !== false);
  }

  close() {
    this.senders.forEach((s) => {
      try {
        if (typeof s.close === "function") {
          s.close();
        }
      } catch (e) {
        console.error("Error closing sender:", e);
      }
    });
  }
}