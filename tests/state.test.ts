import { describe, expect, it } from "vitest";
import { demoProfile } from "@/lib/profile";
import { emptyState, readImport, readState } from "@/lib/state-schema";

const v1 = () => { // the exact format the first release saved
  const p = demoProfile() as unknown as { referees: Record<string, unknown>[] };
  p.referees.forEach((r) => delete r.id);
  return { version: 1, profile: p, settings: { modules: { cv: false, professors: true, mail: true, cost: true, admitted: true }, strictness: "all", currency: "BDT", bangla: true, showDemo: true }, shortlist: ["a"], compare: ["a"], docs: { a: ["CV"] },
    apps: { a: { status: "preparing", note: "n", referees: { "Dr. Example Advisor": "agreed" } } }, outreach: {}, drafts: { k: { subject: "s", body: "b" } }, costs: { a: { living: 100, insurance: null } } };
};
describe("saved data", () => {
  it("opens data from the first release without losing anything", () => {
    const { state: s, damaged } = readState(JSON.stringify(v1()));
    expect(damaged).toEqual([]);
    expect(s.profile.name).toBe("Demo Student");
    expect(s.settings).toMatchObject({ strictness: "all", currency: "BDT", bangla: true });
    expect(s.settings.modules).toMatchObject({ cv: false, vault: true });
    expect(s).toMatchObject({ shortlist: ["a"], docs: { a: ["CV"] }, costs: { a: { living: 100, visa: null } }, drafts: { k: { body: "b" } } });
  });
  it("moves referee links from names to ids", () => {
    const { state: s } = readState(JSON.stringify(v1()));
    const id = s.profile.referees[0].id;
    expect(id).toBeTruthy();
    expect(s.apps.a.referees).toEqual({ [id]: "agreed" });
    expect(readState(JSON.stringify(s)).state).toEqual(s);
  });
  it("gives distinct ids to referees with the same name", () => {
    const raw = v1(); raw.profile.referees[1].name = raw.profile.referees[0].name;
    const ids = readState(JSON.stringify(raw)).state.profile.referees.map((r) => r.id);
    expect(new Set(ids).size).toBe(2);
  });
  it("resets only the damaged entry and names it", () => {
    const raw = { ...v1(), apps: { a: v1().apps.a, bad: { status: "nonsense" } }, shortlist: ["a", 5] };
    const { state: s, damaged } = readState(JSON.stringify(raw));
    expect(damaged.sort()).toEqual(["apps", "shortlist"]);
    expect(Object.keys(s.apps)).toEqual(["a"]);
    expect(s.shortlist).toEqual(["a"]);
    expect(s.profile.name).toBe("Demo Student");
  });
  it("survives a damaged profile field, broken JSON and wrong shapes", () => {
    const raw = v1() as unknown as { profile: Record<string, unknown> }; raw.profile.cgpa = "high";
    const r = readState(JSON.stringify(raw));
    expect(r.state.profile).toMatchObject({ name: "Demo Student", cgpa: null });
    for (const bad of ["{oops", "[]", "null", "3"]) expect(readState(bad)).toEqual({ state: emptyState(), damaged: ["all saved data"] });
  });
  it("rejects a bad import with the place of the problem", () => {
    expect(readImport("{")).toHaveProperty("error");
    expect(readImport("{}")).toHaveProperty("error");
    const bad = v1() as unknown as { profile: Record<string, unknown> }; bad.profile.ielts = { listening: 12 };
    expect(readImport(JSON.stringify(bad))).toEqual({ error: expect.stringContaining("profile.ielts.listening") });
    expect(readImport(JSON.stringify(v1()))).toHaveProperty("state");
  });
});
