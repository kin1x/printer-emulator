import { createConnection } from "node:net";
import { env } from "../config/env.js";

const TCP_HOST = env.TCP_HOST || "localhost";

const TCP_PORT = env.TCP_PORT || 5002;

console.log(`Connecting to TCP server at ${TCP_HOST}:${TCP_PORT}`);

const client = createConnection({
  port: TCP_PORT,
  host: TCP_HOST,
});

const testMessages = [
  "Проверка связи " + new Date().toISOString(),
  "Важное уведомление",
  "Отчёт готов к выгрузке",
  "Системное сообщение",
  "Завершение работы",
];

client.on("connect", () => {
  console.log("TCP connection established");

  let index = 0;

  const sendNext = () => {
    if (index < testMessages.length) {
      const msg = testMessages[index++] + "\n";
      client.write(msg);
      console.log("Sent:", msg.trim());
      setTimeout(sendNext, 1000);
    } else {
      client.end();
    }
  };

  sendNext();
});

client.on("data", (data) => {
  console.log("Server response:", data.toString().trim());
});

client.on("error", (err) => {
  console.error("TCP error:", err.message);
});

client.on("close", () => {
  console.log("Connection closed");
});