import { appendFileSync } from "node:fs";

export class FileSender {
  constructor({ path }) {
    this.path = path || "output.log";
  }

  async send(message) {
    try {
      appendFileSync(this.path, `${message}\n`, "utf8");
    } catch (error) {
      console.error("Error write in file:", error.message);
    }
  }

  close() {}
}