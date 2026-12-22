import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import enCommon from "../client/src/i18n/locales/en/common.json";
import esCommon from "../client/src/i18n/locales/es/common.json";

const esAdmin = JSON.parse(
  readFileSync("client/src/i18n/locales/es/admin.json", "utf8"),
) as Record<string, string>;
const enAdmin = JSON.parse(
  readFileSync("client/src/i18n/locales/en/admin.json", "utf8"),
) as Record<string, string>;

const esRental = JSON.parse(
  readFileSync("client/src/i18n/locales/es/rental.json", "utf8"),
) as Record<string, string>;
const enRental = JSON.parse(
  readFileSync("client/src/i18n/locales/en/rental.json", "utf8"),
) as Record<string, string>;

describe("Spanish locale (es)", () => {
  it("es common.json is valid JSON and has the same top-level key count as en", () => {
    const enKeys = Object.keys(enCommon);
    const esKeys = Object.keys(esCommon);
    expect(esKeys.length).toBe(enKeys.length);
    for (const key of enKeys) {
      expect(esCommon, `missing Spanish key ${key}`).toHaveProperty(key);
    }
  });

  it("es common.json values are actually translated (not identical to en)", () => {
    let translated = 0;
    let total = 0;
    for (const key of Object.keys(enCommon)) {
      const enVal = enCommon[key as keyof typeof enCommon];
      const esVal = esCommon[key as keyof typeof esCommon];
      if (typeof enVal === "string" && typeof esVal === "string") {
        total++;
        if (esVal !== enVal) translated++;
      }
    }
    expect(translated).toBeGreaterThan(0);
    expect(translated / total).toBeGreaterThan(0.8);
  });

  it("es admin.json keys mirror en admin.json", () => {
    for (const key of Object.keys(enAdmin)) {
      expect(esAdmin, `missing Spanish admin key ${key}`).toHaveProperty(key);
    }
  });

  it("es rental.json keys mirror en rental.json", () => {
    for (const key of Object.keys(enRental)) {
      expect(esRental, `missing Spanish rental key ${key}`).toHaveProperty(key);
    }
  });

  it("all es namespaces exist as files", () => {
    const namespaces = [
      "admin",
      "common",
      "dashboard",
      "dispatch",
      "fleet",
      "inspection",
      "portal",
      "public",
      "quotation",
      "rental",
    ];
    for (const ns of namespaces) {
      expect(() =>
        readFileSync(`client/src/i18n/locales/es/${ns}.json`, "utf8"),
      ).not.toThrow();
    }
  });

  it("every es namespace is valid JSON", () => {
    const namespaces = [
      "admin",
      "common",
      "dashboard",
      "dispatch",
      "fleet",
      "inspection",
      "portal",
      "public",
      "quotation",
      "rental",
    ];
    for (const ns of namespaces) {
      const content = readFileSync(
        `client/src/i18n/locales/es/${ns}.json`,
        "utf8",
      );
      expect(() => JSON.parse(content)).not.toThrow();
    }
  });
});
