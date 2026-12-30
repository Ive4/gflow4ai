import { describe, expect, it } from "vitest";
import { decideWorkProject, isAppProject, localDayKey, workProjectTitle, type FlowProject } from "./project";
import { storeTitleFor } from "./project";

const day = (d: number, h = 10) => new Date(2026, 10, d, h, 0).getTime();
const work = (over: Partial<FlowProject> = {}): FlowProject => ({
  profileId: "P",
  flowProjectId: "w1",
  role: "work",
  title: "Flow Studio · 03/11 · #1",
  localDay: localDayKey(day(3)),
  appItems: 5,
  createdAt: day(3, 9),
  retiredAt: null,
  ...over,
});

describe("AC-PRJ-02: work project roll-over", () => {
  it("no work project yet → create '#1' for today", () => {
    expect(decideWorkProject([], day(3))).toEqual({ action: "create", title: "Flow Studio · 03/11 · #1", localDay: "2026-11-03", retire: null, reason: "none" });
  });
  it("today's project with room is reused", () => {
    expect(decideWorkProject([work()], day(3, 15))).toEqual({ action: "use", flowProjectId: "w1" });
  });
  it("made yesterday → new day '#1', yesterday's retired", () => {
    expect(decideWorkProject([work()], day(4))).toEqual({ action: "create", title: "Flow Studio · 04/11 · #1", localDay: "2026-11-04", retire: "w1", reason: "new_day" });
  });
  it("40 app items with limit 40 → '#2' today, the full one retired", () => {
    expect(decideWorkProject([work({ appItems: 40 })], day(3, 15), 40)).toEqual({ action: "create", title: "Flow Studio · 03/11 · #2", localDay: "2026-11-03", retire: "w1", reason: "full" });
    expect(decideWorkProject([work({ appItems: 39 })], day(3, 15), 40)).toEqual({ action: "use", flowProjectId: "w1" });
  });
  it("the limit is clamped to 10–200", () => {
    expect(decideWorkProject([work({ appItems: 10 })], day(3, 15), 3)).toMatchObject({ action: "create", reason: "full" });
    expect(decideWorkProject([work({ appItems: 199 })], day(3, 15), 500)).toEqual({ action: "use", flowProjectId: "w1" });
  });
  it("a project Flow can no longer open is replaced", () => {
    expect(decideWorkProject([work()], day(3, 15), 40, ["w1"])).toMatchObject({ action: "create", reason: "broken", retire: "w1", title: "Flow Studio · 03/11 · #2" });
  });
  it("the store project never receives results", () => {
    expect(decideWorkProject([work({ role: "store", flowProjectId: "s1" })], day(3))).toMatchObject({ action: "create", reason: "none" });
  });
});

describe("AC-PRJ-05: only app projects are touched", () => {
  it("a project the user made is not an app project", () => {
    expect(isAppProject([work()], "w1")).toBe(true);
    expect(isAppProject([work()], "user-project")).toBe(false);
  });
  it("titles", () => {
    expect(workProjectTitle(day(3), 12)).toBe("Flow Studio · 03/11 · #12");
  });
});

describe("storeTitleFor", () => {
  it("adds the start of the Flow id so two stores in one account never share a title", () => {
    expect(storeTitleFor("794815be-4802-40fd-bef5-3205a7568927")).toBe("Flow Studio · 资源库 794815");
    expect(storeTitleFor("8c01d851-6aff-4830-8d28-df24535e7c97")).not.toBe(storeTitleFor("794815be-4802-40fd-bef5-3205a7568927"));
  });
});
