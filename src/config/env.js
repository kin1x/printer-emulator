import { readFileSync, existsSync } from "node:fs";
import { parseCliArgs } from "./cli.js";

function loadEnvFile() {
  try {
    if (existsSync(".env")) {
      const content = readFileSync(".env", "utf-8");

      content.split("\n").forEach((line) => {
        const trimmed = line.trim();

        if (trimmed && !trimmed.startsWith("#")) {
          const [key, ...rest] = trimmed.split("=");
          const value = rest.join("=").trim();
          const cleanedValue = value.replace(/^['"]|['"]$/g, "");

          if (key) {
            process.env[key] = cleanedValue;
          }
        }
      });
    }
  } catch (error) {
    console.error("Failed to load .env file:", error.message);
  }
}

loadEnvFile();

const cliConfig = parseCliArgs();

export const env = {
  OUTPUT_MODE: process.env.OUTPUT_MODE || "tcp",
  TCP_INPUT_PORT:
    cliConfig.tcpInputPort || parseInt(process.env.TCP_PORT) || 5000,
  TCP_OUTPUTS:
    cliConfig.tcpOutputs.length > 0
      ? cliConfig.tcpOutputs
      : process.env.TCP_OUTPUTS?.split(";").map((addr) => {
          const [host, port] = addr.split(":");
          return { host, port: parseInt(port) };
        }) || [{ host: "localhost", port: 5001 }],

  FILE_OUTPUTS:
    cliConfig.fileOutputs.length > 0
      ? cliConfig.fileOutputs
      : process.env.FILE_OUTPUTS?.split(";") || ["output.log"],

  DB_PATH: process.env.DB_PATH || "./printer-queue.db",
  TEMPLATES_DIR: process.env.TEMPLATES_DIR || "./templates",
};