export function expToNext(level) {
    return Math.floor(100 * Math.pow(level, 1.5));
}
export function calcLevel(totalExp) {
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
export function calcMaxEnergy(level) {
    return 50 + level * 5;
}
//# sourceMappingURL=leveling.js.map