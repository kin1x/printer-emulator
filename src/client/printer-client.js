import { createClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-node";
import { PrinterService } from "../proto/generated/printer_connect.js";

const HOST = "localhost";
const PORT = 5001;

const transport = createConnectTransport({
  baseUrl: `http://${HOST}:${PORT}`,
  httpVersion: "1.1",
  interceptors: [
    (next) => async (req) => {
      try {
        return await next(req);
      } catch (error) {
        console.error("Подробная ошибка RPC:", {
          code: error.code,
          message: error.rawMessage,
          details: error.details,
        });
        throw error;
      }
    },
  ],
});

const client = createClient(PrinterService, transport);

const messages = [
  { text: "Счёт №12345 от 28.07.2025", template: "default" },
  { text: "СРОЧНО: Завершите отчёт до 18:00", template: "custom" },
  { text: "Отчёт по продажам за июль", template: "default" },
  { text: "Накладная №A-2025-07-28", template: "default" },
  { text: "ВНИМАНИЕ: Технические работы 29.07", template: "custom" },
  { text: "Приказ №45 о премировании", template: "default" },
  { text: "Напоминание: Совещание в 15:00", template: "custom" },
];

async function sendPrintJobs() {
  try {
    for (let i = 0; i < 3; i++) {
      const response = await client.print({
        message: messages[i].text,
        template: messages[i].template,
      });
      console.log(`Напечатано: ${messages[i].text} (ID: ${response.id})`);

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const bulkResponse = await client.printBulk({
      messages: messages.slice(3).map((m) => m.text),
      template: "default",
    });
    console.log("Напечатано пачкой (IDs):", bulkResponse.ids.join(", "));

    console.log("\nПоследние напечатанные сообщения:");
    const stream = client.lastPrinted({});
    let count = 0;
    for await (const response of stream) {
      console.log(`[${response.timestamp}] ${response.message}`);
      if (++count >= 5) break;
    }
  } catch (error) {
    console.error("Критическая ошибка:", {
      code: error.code,
      message: error.message,
      details: error.details || "Нет дополнительной информации",
    });
  }
}

sendPrintJobs();