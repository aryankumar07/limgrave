import { describe, expect, it } from "vitest";
import { hyphenPoints } from "./hyphen";

const split = (word: string) => hyphenPoints(word).map((i) => `${word.slice(0, i)}|${word.slice(i)}`);

describe("hyphenPoints", () => {
  it("breaks between consonants and before common endings", () => {
    expect(split("production")).toEqual(["produc|tion"]);
    expect(split("development")).toEqual(["develop|ment"]);
    expect(split("websites,")).toEqual(["web|sites,"]);
    expect(split("interactive")).toContain("inter|active");
  });
  it("breaks an -ing word before the ending, not inside its stem", () => {
    expect(split("working")).toEqual(["work|ing"]);
    expect(split("running")).toEqual(["run|ning"]);
  });
  it("keeps endings whole", () => {
    expect(split("something")).toEqual(["some|thing"]);
    expect(split("experiences")).toEqual([]);
    expect(split("better")).toEqual(["bet|ter"]);
  });
  it("breaks after a hyphen the word already has", () => {
    expect(split("front-end")).toEqual(["front-|end"]);
  });
  it("leaves short words and sounds written with two letters alone", () => {
    for (const word of ["their", "agency", "with", "something", "City."]) {
      for (const part of split(word)) expect(part).not.toMatch(/[tscpwg]\|h|c\|k/);
    }
    expect(split("their")).toEqual([]);
    expect(split("City.")).toEqual([]);
  });
});
