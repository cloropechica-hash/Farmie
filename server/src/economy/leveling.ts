export function expToNext(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

export function calcLevel(totalExp: number): { level: number; currentExp: number; expForNext: number } {
  let level = 1;
  let required = expToNext(level);
  let remaining = totalExp;

  while (remaining >= required) {
    remaining -= required;
    level++;
    required = expToNext(level);
  }

  return {
    level,
    currentExp: remaining,
    expForNext: required,
  };
}

export function calcMaxEnergy(level: number): number {
  return 50 + level * 5;
}
