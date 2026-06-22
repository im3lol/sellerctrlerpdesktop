export const DESKTOP_DECIMAL_SCALE = 10_000;

export function toScaledInteger(value: string | number): number {
  const input = typeof value === "number" ? String(value) : value.trim();
  const match = /^(-?)(\d+)(?:\.(\d{0,4}))?$/.exec(input);
  if (!match) throw new Error(`Invalid decimal value: ${value}`);

  const sign = match[1] === "-" ? -1 : 1;
  const whole = Number(match[2]);
  const fraction = Number((match[3] ?? "").padEnd(4, "0"));
  const result = sign * (whole * DESKTOP_DECIMAL_SCALE + fraction);

  if (!Number.isSafeInteger(result)) throw new Error(`Decimal value exceeds the safe local range: ${value}`);
  return result;
}

export function fromScaledInteger(value: number): string {
  if (!Number.isSafeInteger(value)) throw new Error(`Scaled value must be a safe integer: ${value}`);

  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const whole = Math.floor(absolute / DESKTOP_DECIMAL_SCALE);
  const fraction = String(absolute % DESKTOP_DECIMAL_SCALE).padStart(4, "0");
  return `${sign}${whole}.${fraction}`;
}

