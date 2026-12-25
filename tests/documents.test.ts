import { describe, expect, it } from "vitest";
import { SCHOLARSHIPS } from "@/data/scholarships";
import { checklist, expiry, fileAdvice, isDone, readRequirement } from "@/lib/documents";
import { makeScholarship } from "@/lib/scholarship-defaults";
import type { DocKind, VaultDoc } from "@/lib/state-schema";

const now = new Date("2026-12-25T00:00:00Z");
const doc = (kind: DocKind, o: Partial<VaultDoc> = {}): VaultDoc => ({ id: kind, kind, name: `My ${kind}`, expiresOn: "", note: "", addedOn: "", forIds: [], file: null, ...o });
const s = (documents: string[]) => makeScholarship({ id: "x", name: "X", country: "Y", programme: "Z", degreeLevel: "MSc", sourceUrl: "https://example.com", deadlineDate: "2027-02-01", documents });
const run = (text: string, vault: VaultDoc[], docs: string[] = [], referees: { name: string; email: string }[] = []) =>
  checklist(s([text]), { vault, docs: { x: docs }, profile: { referees: referees.map((r) => ({ id: r.name, position: "", institution: "", relation: "", ...r })) } }, now)[0];

describe("reading requirements", () => {
  it.each<[string, DocKind[][]]>([
    ["University transcripts with grading scale", [["transcript"]]], ["Transcript and degree certificate", [["transcript"], ["certificate"]]],
    ["Proof of language proficiency", [["english", "moi"]]], ["English test score (if available)", [["english"]]], ["MOI certificate", [["moi"]]],
    ["Statement of purpose (about 750 words)", [["statement"]]], ["Study plan or research proposal (800+ words)", [["proposal"]]], ["2 letters of reference on the SI template", [["reference"]]],
    ["Foreigner Physical Examination Form", [["medical"]]], ["Passport or national ID copy", [["passport"]]], ["CSC application form", [["form"]]], ["Pre-admission document", [["other"]]],
  ])("%s", (text, needs) => expect(readRequirement(text).needs).toEqual(needs));
  it("counts letters", () => { expect(readRequirement("2 recommendation letters").count).toBe(2); expect(readRequirement("2 academic references").count).toBe(2); expect(readRequirement("Letter of recommendation").count).toBe(1); });
  it("handles every document line in the seed", () => { for (const x of SCHOLARSHIPS) for (const d of x.documents ?? []) { const r = readRequirement(d); expect(r.contacts || r.needs.length > 0, d).toBe(true); } });
});
describe("checklist matching", () => {
  it("ticks from the vault and names the document", () => expect(run("Transcript", [doc("transcript")])).toMatchObject({ status: "ready", note: "In your vault: My transcript" }));
  it("needs both parts of a double requirement", () => { expect(isDone(run("Transcript and degree certificate", [doc("transcript")]))).toBe(false); expect(isDone(run("Transcript and degree certificate", [doc("transcript"), doc("certificate")]))).toBe(true); });
  it("never reuses a statement written for another programme", () => {
    expect(run("Statement of purpose", [doc("statement", { forIds: ["other"] })])).toMatchObject({ status: "missing", note: expect.stringContaining("Link it") });
    expect(run("Statement of purpose", [doc("statement", { forIds: ["x"] })]).status).toBe("ready");
  });
  it("does not auto-tick a plain CV when a template is required, or a plain copy when it must be notarised", () => { expect(run("CV on the SI template (max 3 pages)", [doc("cv")]).status).toBe("missing"); expect(run("Notarized highest diploma", [doc("certificate")]).status).toBe("missing"); });
  it("rejects a document that expires before the deadline", () => { expect(run("Passport copy", [doc("passport", { expiresOn: "2027-01-31" })]).status).toBe("expired"); expect(run("Passport copy", [doc("passport", { expiresOn: "2027-02-01" })]).status).toBe("ready"); });
  it("needs the right number of letters", () => { const l = (id: string) => doc("reference", { id, forIds: ["x"] }); expect(run("2 recommendation letters", [l("a")]).status).toBe("missing"); expect(run("2 recommendation letters", [l("a"), l("b")]).status).toBe("ready"); });
  it("uses profile referees for contact details", () => { const p = [{ name: "A", email: "a@example.com" }, { name: "B", email: "" }]; expect(run("Contact details of 3 referees", [], [], p)).toMatchObject({ status: "missing", note: expect.stringContaining("1 of 3") }); });
  it("keeps ticks made by hand", () => expect(run("Pre-admission document", [], ["Pre-admission document"]).status).toBe("ticked"));
});
describe("expiry and files", () => {
  it("warns within 90 days", () => { expect(expiry({ expiresOn: "2026-12-24" }, now).state).toBe("expired"); expect(expiry({ expiresOn: "2027-01-10" }, now).state).toBe("soon"); expect(expiry({ expiresOn: "2028-01-10" }, now).state).toBe("ok"); expect(expiry({ expiresOn: "" }, now).state).toBe("none"); });
  it("gives advice only when something is off", () => { expect(fileAdvice({ name: "Transcript.pdf", size: 5e5, type: "application/pdf" })).toEqual([]); expect(fileAdvice({ name: "scan#1.docx", size: 5e6, type: "" })).toHaveLength(3); });
});
