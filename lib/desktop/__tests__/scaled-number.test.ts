import { describe, expect, it } from "vitest";
import { fromScaledInteger, toScaledInteger } from "../scaled-number";

describe("desktop scaled decimal values", () => {
  it("stores four decimal places without floating-point arithmetic", () => {
    expect(toScaledInteger("1191.3000")).toBe(11_913_000);
    expect(fromScaledInteger(11_913_000)).toBe("1191.3000");
  });

  it("supports negative accounting values", () => {
    expect(toScaledInteger("-5.25")).toBe(-52_500);
    expect(fromScaledInteger(-52_500)).toBe("-5.2500");
  });

  it("rejects excess precision and unsafe values", () => {
    expect(() => toScaledInteger("1.23456")).toThrow("Invalid decimal value");
    expect(() => toScaledInteger("999999999999999.0000")).toThrow("safe local range");
  });
});
