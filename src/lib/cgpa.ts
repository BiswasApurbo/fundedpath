/** Proportional conversion. It is an approximation: universities use their own tables. */
export function convertCgpa(value: number, from: number, to: number): number {
  if (!(from > 0) || !(to > 0) || value < 0 || value > from) throw new RangeError(`CGPA ${value} is not valid on a ${from} scale`);
  return Math.round((value / from) * to * 100) / 100;
}
export type CgpaCheck = "pass" | "fail" | "borderline";
/** Different scales within 4% of the target scale are "borderline", because conversion tables disagree by about that much. */
export function compareCgpa(value: number, scale: number, min: number, minScale: number): { result: CgpaCheck; converted: number; approximate: boolean } {
  const converted = convertCgpa(value, scale, minScale);
  if (scale === minScale) return { result: value >= min ? "pass" : "fail", converted, approximate: false };
  const gap = converted - min;
  return { result: Math.abs(gap) < minScale * 0.04 ? "borderline" : gap > 0 ? "pass" : "fail", converted, approximate: true };
}
