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

export const notFound = (what = "Không tìm thấy") => new ApiProblem(404, "not_found", "Không tìm thấy", what);
export const invalid = (detail: string, errors?: Record<string, string>) => new ApiProblem(422, "invalid", "Dữ liệu chưa hợp lệ", detail, errors);

const STUDIO_STATUS: Record<string, [number, string]> = {
  invalid: [422, "Dữ liệu chưa hợp lệ"],
  not_found: [404, "Không tìm thấy"],
  busy: [409, "Đang bận"],
};

/** Anything thrown by an operation → a problem; unexpected errors never leak their message (it may hold paths). */
export function toProblem(e: unknown): ApiProblem {
  if (e instanceof ApiProblem) return e;
  if (e instanceof StudioError) {
    const [status, title] = STUDIO_STATUS[e.code] ?? [409, "Không thực hiện được"];
    return new ApiProblem(status, e.code, title, redact(e.message), e.fields ? Object.fromEntries(Object.entries(e.fields).map(([k, v]) => [k, redact(v)])) : undefined);
  }
  return new ApiProblem(500, "internal", "Lỗi trong Flow Studio", "Có lỗi không mong muốn — xem nhật ký trong thư mục dữ liệu của app.");
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const WIN_PATH = /\b[A-Za-z]:\\[^\s"'<>|]*/g;
const POSIX_PATH = /(?<![\w.])\/(?:home|Users|tmp|var|root|mnt|private)\/[^\s"'<>|]*/g;

/** Notes and errors shown to API callers never carry an email or an absolute file path (AC-API-13). */
export function redact(text: string): string {
  return text.replace(EMAIL, "(email)").replace(WIN_PATH, "(tệp)").replace(POSIX_PATH, "(tệp)");
}
