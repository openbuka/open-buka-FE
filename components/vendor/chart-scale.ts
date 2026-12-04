export function axisTicks(maximum: number) {
  const target = Math.max(1, maximum / 4);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    ([1, 2, 5, 10].find((n) => n * magnitude >= target) ?? 10) * magnitude;
  const count = Math.max(1, Math.ceil(maximum / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
