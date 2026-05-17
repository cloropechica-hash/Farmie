export const CROPS = {
    Carrot: {
        name: 'Carrot',
        seedCost: 5,
        growTimeMinutes: 5,
        sellPrice: 12,
        expReward: 3,
        waterNeeded: 1,
        stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
        season: 'Spring',
        rarity: 'Common',
    },
    Corn: {
        name: 'Corn',
        seedCost: 20,
        growTimeMinutes: 30,
        sellPrice: 45,
        expReward: 12,
        waterNeeded: 2,
        stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
        season: 'Summer',
        rarity: 'Common',
    },
    Tomato: {
        name: 'Tomato',
        seedCost: 50,
        growTimeMinutes: 60,
        sellPrice: 100,
        expReward: 25,
        waterNeeded: 2,
        stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
        season: 'Summer',
        rarity: 'Uncommon',
    },
    Rice: {
        name: 'Rice',
        seedCost: 80,
        growTimeMinutes: 120,
        sellPrice: 170,
        expReward: 40,
        waterNeeded: 3,
        stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
        season: 'Autumn',
        rarity: 'Uncommon',
    },
    Strawberry: {
        name: 'Strawberry',
        seedCost: 150,
        growTimeMinutes: 240,
        sellPrice: 320,
        expReward: 80,
        waterNeeded: 3,
        stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
        season: 'Spring',
        rarity: 'Rare',
    },
};
export function getCropData(name) {
    return CROPS[name];
}
export function calcGrowthState(cropType, plantedAt, currentTime) {
    const crop = getCropData(cropType);
    if (!crop)
        return 'empty';
    const planted = new Date(plantedAt).getTime();
    const now = new Date(currentTime).getTime();
    const elapsed = (now - planted) / (1000 * 60);
    const total = crop.growTimeMinutes;
    const ratio = elapsed / total;
    if (ratio >= 1)
        return 'ready';
    if (ratio >= 0.75)
        return 'mature';
    if (ratio >= 0.5)
        return 'young';
    if (ratio >= 0.25)
        return 'sprout';
    return 'seeded';
}
export function calcWithered(cropType, plantedAt, currentTime) {
    const crop = getCropData(cropType);
    if (!crop)
        return false;
    const planted = new Date(plantedAt).getTime();
    const now = new Date(currentTime).getTime();
    const elapsed = (now - planted) / (1000 * 60);
    const witheredAfter = crop.growTimeMinutes * 2;
    return elapsed > witheredAfter && elapsed > crop.growTimeMinutes;
}
//# sourceMappingURL=crops.js.map