import { describe, expect, it } from "vitest";
import { maskProxy, parseProxy, parseProxyList } from "./proxy";

const ok = (raw: string) => {
  const r = parseProxy(raw);
  if (!r.ok) throw new Error(`expected ok for ${raw}: ${r.error}`);
  return r.value;
};
const err = (raw: string) => {
  const r = parseProxy(raw);
  if (r.ok) throw new Error(`expected error for ${raw}`);
  return r.error;
};

describe("parseProxy (AC-PRF-03)", () => {
  it("host:port defaults to http without credentials", () => {
    expect(ok("1.2.3.4:8080")).toEqual({ scheme: "http", host: "1.2.3.4", port: 8080 });
  });

  it("host:port:user:pass keeps colons inside the password", () => {
    expect(ok("proxy.example.com:3128:alice:p:a:ss")).toEqual({ scheme: "http", host: "proxy.example.com", port: 3128, username: "alice", password: "p:a:ss" });
  });

  it("user:pass@host:port", () => {
    expect(ok("bob:secret@10.0.0.1:1080")).toEqual({ scheme: "http", host: "10.0.0.1", port: 1080, username: "bob", password: "secret" });
  });

  it("scheme://user:pass@host:port with URL-decoded credentials", () => {
    expect(ok("socks5://us%40er:p%23ss@gate.example.net:7000")).toEqual({ scheme: "socks5", host: "gate.example.net", port: 7000, username: "us@er", password: "p#ss" });
  });

  it("normalises socks/socks5h to socks5 and accepts https", () => {
    expect(ok("socks://h.io:1").scheme).toBe("socks5");
    expect(ok("socks5h://h.io:1").scheme).toBe("socks5");
    expect(ok("https://h.io:443").scheme).toBe("https");
  });

  it("bracketed IPv6, with and without credentials", () => {
    expect(ok("[2001:db8::1]:8080")).toEqual({ scheme: "http", host: "2001:db8::1", port: 8080 });
    expect(ok("[::1]:9000:u:p")).toEqual({ scheme: "http", host: "::1", port: 9000, username: "u", password: "p" });
    expect(ok("http://u:p@[::1]:9000")).toMatchObject({ host: "::1", username: "u" });
  });

  it("rejects unknown schemes, bad ports, bad hosts and empty input", () => {
    expect(err("ftp://h.io:21")).toMatch(/ftp/);
    expect(err("socks4://h.io:1080")).toMatch(/socks4/);
    expect(err("h.io:0")).toMatch(/Cổng/);
    expect(err("h.io:65536")).toMatch(/Cổng/);
    expect(err("h.io:80a")).toMatch(/Cổng/);
    expect(err("bad_host!:80")).toMatch(/không hợp lệ/);
    expect(err("   ")).toMatch(/Chưa nhập/);
    expect(err("h.io")).toMatch(/host:port/);
  });

  it("rejects mixing user@ and :user:pass", () => {
    expect(err("a:b@h.io:80:c:d")).toMatch(/một kiểu/);
  });
});

describe("maskProxy", () => {
  it("never contains the password", () => {
    const p = ok("http://alice:hunter2@h.io:8080");
    const masked = maskProxy(p);
    expect(masked).toBe("http://alice:••••@h.io:8080");
    expect(masked).not.toContain("hunter2");
  });
});

describe("parseProxyList", () => {
  it("skips blank lines and comments and keeps line numbers", () => {
    const rows = parseProxyList("# list\n1.1.1.1:80\n\nbad\n");
    expect(rows.map((r) => [r.line, r.result.ok])).toEqual([
      [2, true],
      [4, false],
    ]);
  });
});
