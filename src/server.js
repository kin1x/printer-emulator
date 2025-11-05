import { connectNodeAdapter } from "@connectrpc/connect-node";
import { createServer as createHttpServer } from "node:http";
import { createServer as createTcpServer } from "node:net";
import { printerService } from "./services/printer.js";
import { QueueProcessor } from "./services/processor.js";
import { env } from "./config/env.js";

console.log("Starting with config:", {
  ...env,
  DB_PATH: env.DB_PATH,
  TEMPLATES_DIR: env.TEMPLATES_DIR,
});

const queueProcessor = new QueueProcessor(env);
queueProcessor.start();
const grpcAdapter = connectNodeAdapter({
  routes: (router) => printerService(router, queueProcessor),
  httpVersion: "2",
});

const httpServer = createHttpServer(grpcAdapter);
httpServer.listen(env.TCP_INPUT_PORT, () => {
  console.log(`gRPC server running on port ${env.TCP_INPUT_PORT}`);
});

httpServer.on("error", (err) => {
  console.error("gRPC server error:", err);
  process.exit(1);
});

const tcpServer = createTcpServer((socket) => {
  const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
  console.log(`TCP Client connected: ${clientAddress}`);

  socket.on("data", (data) => {
    const message = data.toString().trim();
    console.log(`Received TCP: ${message}`);

    try {
      const response = `ACK: ${message}`;
      socket.write(response + "\n");
      console.log(`Sent TCP: ${response}`);
    } catch (err) {
      console.error("TCP processing error:", err);
      socket.write("ERROR\n");
    }
  });

  socket.on("end", () => {
    console.log(`TCP Client disconnected: ${clientAddress}`);
  });

  socket.on("error", (err) => {
    console.error(`TCP Client error (${clientAddress}):`, err.message);
  });
});

tcpServer.listen(5002, () => {
  console.log("TCP server listening on port 5002");
});

tcpServer.on("error", (err) => {
  console.error("TCP server error:", err);
});

process.on("SIGINT", () => {
  console.log("\nShutting down servers...");
  httpServer.close(() => {
    console.log("gRPC server stopped");
  });
  tcpServer.close(() => {
    console.log("TCP server stopped");
  });

  queueProcessor.stop();
  process.exit(0);
});