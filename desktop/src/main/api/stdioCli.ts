/**
 * Standalone CLI entrypoint for `gflow-mcp` / `mcp-stdio.mjs`.
 * Imports ONLY `./stdioBridge` so the esbuild bundle stays tiny with zero Electron/zod dependencies.
 * Strictly NEVER writes anything except JSON-RPC messages to stdout (usage/version/errors go to stderr).
 */
import { bridgeStdio, parseStdioArgs, STDIO_DEFAULT_URL } from "./stdioBridge";

const CLI_VERSION = "1.0.0";

const HELP = `用法：gflow-mcp [--url <地址>] [--key <API密钥>]

通过 MCP stdio（换行分隔 JSON-RPC 2.0）连接正在运行的 Flow Studio 本地或远程 API 服务器。

选项：
  --url <地址>    Flow Studio 地址（默认：环境变量 GFLOW_API_URL 或 ${STDIO_DEFAULT_URL}）
  --key <密钥>    API 密钥 fsk_…（默认：环境变量 GFLOW_API_KEY；推荐通过环境变量传入）
  -v, --version   显示版本
  -h, --help      显示帮助
`;

async function main() {
  const parsed = parseStdioArgs(process.argv.slice(2), process.env);
  if (!parsed.ok) {
    if (parsed.help) {
      process.stderr.write(HELP);
      process.exitCode = 0;
      return;
    }
    if (parsed.version) {
      process.stderr.write(`gflow-mcp ${CLI_VERSION}\n`);
      process.exitCode = 0;
      return;
    }
    process.stderr.write(`[gflow-mcp] ${parsed.error}\n\n${HELP}`);
    process.exitCode = 2;
    return;
  }

  const ac = new AbortController();
  const stop = () => ac.abort();
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  try {
    await bridgeStdio({ url: parsed.url, apiKey: parsed.apiKey, signal: ac.signal });
    process.exitCode = 0;
  } finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
}

void main().catch((e) => {
  process.stderr.write(`[gflow-mcp] 意外错误：${e instanceof Error ? e.message : String(e)}\n`);
  process.exitCode = 1;
});
