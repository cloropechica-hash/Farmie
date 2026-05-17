export type CropName = 'Carrot' | 'Corn' | 'Tomato' | 'Rice' | 'Strawberry' | 'Pumpkin' | 'Watermelon';
export type GrowthStage = 'empty' | 'tilled' | 'seeded' | 'sprout' | 'young' | 'mature' | 'ready' | 'withered';
export type SoilType = 'dry' | 'normal' | 'fertile' | 'rich';

import { getWeatherAtTime } from './weather.js';

export interface CropData {
  name: CropName;
  seedCost: number;
  growTimeMinutes: number;
  sellPrice: number;
  expReward: number;
  waterNeeded: number;
  stages: GrowthStage[];
  season: string;
  rarity: string;
}

export const CROPS: Record<CropName, CropData> = {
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
  Pumpkin: {
    name: 'Pumpkin',
    seedCost: 400,
    growTimeMinutes: 480,
    sellPrice: 850,
    expReward: 180,
    waterNeeded: 4,
    stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
    season: 'Autumn',
    rarity: 'Rare',
  },
  Watermelon: {
    name: 'Watermelon',
    seedCost: 700,
    growTimeMinutes: 720,
    sellPrice: 1500,
    expReward: 300,
    waterNeeded: 4,
    stages: ['seeded', 'sprout', 'young', 'mature', 'ready'],
    season: 'Summer',
    rarity: 'Epic',
  },
};

export function getCropData(name: string): CropData | undefined {
  return CROPS[name as CropName];
}

export function calcGrowthState(cropType: string, plantedAt: string, currentTime: string): GrowthStage {
  const crop = getCropData(cropType);
  if (!crop) return 'empty';

  const planted = new Date(plantedAt).getTime();
  const now = new Date(currentTime).getTime();
  
  const weather = getWeatherAtTime(now);
  const speedMult = weather === 'Sunny' ? 1.25 : 1.0;
  
  const elapsed = ((now - planted) / (1000 * 60)) * speedMult;
  const total = crop.growTimeMinutes;
  const ratio = elapsed / total;

  if (ratio >= 1) return 'ready';
  if (ratio >= 0.75) return 'mature';
  if (ratio >= 0.5) return 'young';
  if (ratio >= 0.25) return 'sprout';
  return 'seeded';
}

export function calcWithered(cropType: string, plantedAt: string, currentTime: string): boolean {
  const crop = getCropData(cropType);
  if (!crop) return false;

  const planted = new Date(plantedAt).getTime();
  const now = new Date(currentTime).getTime();
  const elapsed = (now - planted) / (1000 * 60);
  const witheredAfter = crop.growTimeMinutes * 2;

  const weather = getWeatherAtTime(now);
  if (weather === 'Storm') {
    return elapsed > (witheredAfter / 1.5) && elapsed > crop.growTimeMinutes;
  }

  return elapsed > witheredAfter && elapsed > crop.growTimeMinutes;
}
