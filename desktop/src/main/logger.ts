/**
 * Local rotating log (dataDir/logs/main.log, 2 MB × 2). Callers pass only metadata we built ourselves —
 * never proxy passwords, cookies or page content. A final redaction pass masks anything URL-credential-like.
 */
import fs from "node:fs";
import path from "node:path";
import type { LogFn } from "./service";

const MAX_BYTES = 2 * 1024 * 1024;
const CRED_IN_URL = /([a-z][a-z0-9+.-]*:\/\/)([^\s:@/]+):([^\s@/]+)@/gi;

export function redact(s: string): string {
  return s.replace(CRED_IN_URL, "$1$2:••••@");
}

export function createLogger(dir: string, echo = false): LogFn {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "main.log");
  return (level, msg, meta) => {
    const line = redact(`${new Date().toISOString()} ${level.toUpperCase()} ${msg}${meta ? ` ${JSON.stringify(meta)}` : ""}`);
    if (echo) console.log(line);
    try {
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (size > MAX_BYTES) fs.renameSync(file, `${file}.1`);
      fs.appendFileSync(file, `${line}\n`);
    } catch {
      /* logging must never crash the app */
    }
  };
}
