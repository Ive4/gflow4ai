/** RFC 9457 problem details for the local API (spec §5.8). */
import { StudioError } from "../../../../src/studio/api";

export interface ProblemBody {
  type: string;
  title: string;
  status: number;
  detail?: string | undefined;
  code: string;
  errors?: Record<string, string> | undefined;
  instance?: string | undefined;
}

export class ApiProblem extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly title: string,
    readonly detail?: string,
    readonly errors?: Record<string, string>,
    readonly headers: Record<string, string> = {},
  ) {
    super(detail ?? title);
  }

  body(instance?: string): ProblemBody {
    return {
      type: `urn:flowstudio:problem:${this.code}`,
      title: this.title,
      status: this.status,
      ...(this.detail ? { detail: this.detail } : {}),
      code: this.code,
      ...(this.errors && Object.keys(this.errors).length ? { errors: this.errors } : {}),
      ...(instance ? { instance } : {}),
    };
  }
}

export const notFound = (what = "未找到") => new ApiProblem(404, "not_found", "未找到", what);
export const invalid = (detail: string, errors?: Record<string, string>) => new ApiProblem(422, "invalid", "数据无效", detail, errors);

const STUDIO_STATUS: Record<string, [number, string]> = {
  invalid: [422, "数据无效"],
  not_found: [404, "未找到"],
  busy: [409, "正忙"],
  unavailable: [503, "服务不可用"],
  uncertain: [409, "提交状态未确认"],
  confirm_paid: [409, "需要确认再次扣费"],
};

/** Anything thrown by an operation → a problem; unexpected errors never leak their message (it may hold paths). */
export function toProblem(e: unknown): ApiProblem {
  if (e instanceof ApiProblem) return e;
  if (e instanceof StudioError) {
    const [status, title] = STUDIO_STATUS[e.code] ?? [409, "无法执行"];
    return new ApiProblem(status, e.code, title, redact(e.message), e.fields ? Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, redact(v)])) : undefined);
  }
  return new ApiProblem(500, "internal", "Flow Studio 内部错误", "发生意外错误 — 请查看应用数据目录中的日志。");
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const WIN_PATH = /\b[A-Za-z]:\\[^\s"'<>|]*/g;
const POSIX_PATH = /(?<![\w.])\/(?:home|Users|tmp|var|root|mnt|private)\/[^\s"'<>|]*/g;

/** Notes and errors shown to API callers never carry an email or an absolute file path (AC-API-13). */
export function redact(text: string): string {
  return text.replace(EMAIL, "(email)").replace(WIN_PATH, "(文件)").replace(POSIX_PATH, "(文件)");
}
