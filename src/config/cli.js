import { parseArgs } from "node:util";

export function parseCliArgs() {
  const { values } = parseArgs({
    args: process.argv.slice(2),
    options: {
      "tcp-output": { type: "string", multiple: true },
      "file-output": { type: "string", multiple: true },
      "tcp-input-port": { type: "string" },
    },
  });

  return {
    tcpOutputs:
      values["tcp-output"]?.map((addr) => {
        const [host, port] = addr.split(":");
        return {
          host,
          port: parseInt(port),
        };
      }) || [],
    fileOutputs: values["file-output"] || [],
    tcpInputPort: values["tcp-input-port"],
  };
}