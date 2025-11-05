import { createConnection } from "node:net";

export class TCPSender {
  constructor({ host, port, timeout = 5000 }) {
    this.host = host;
    this.port = port;
    this.timeout = timeout;
    this.retryCount = 3;
    this.retryDelay = 1000;
  }

  async send(message) {
    let lastError;

    for (let attempt = 0; attempt < this.retryCount; attempt++) {
      try {
        return await this.#attemptSend(message);
      } catch (error) {
        lastError = error;
        if (attempt < this.retryCount - 1) {
          await new Promise((resolve) => setTimeout(resolve, this.retryDelay));
        }
      }
    }

    throw new Error(
      `Failed after ${this.retryCount} attempts: ${lastError.message}`
    );
  }

  #attemptSend(message) {
    return new Promise((resolve, reject) => {
      const client = createConnection(
        {
          host: this.host,
          port: this.port,
        },
        () => {
          client.write(`${message}\n`, "utf8", (err) => {
            if (err) {
              client.destroy();
              return reject(err);
            }
            client.end();
            resolve();
          });
        }
      );

      client.on("error", (err) => {
        client.destroy();
        reject(err);
      });

      client.setTimeout(this.timeout, () => {
        client.destroy();
        reject(new Error(`Connection timeout after ${this.timeout}ms`));
      });
    });
  }
}