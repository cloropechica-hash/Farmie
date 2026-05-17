export type CropName = 'Carrot' | 'Corn' | 'Tomato' | 'Rice' | 'Strawberry';
export type GrowthStage = 'empty' | 'tilled' | 'seeded' | 'sprout' | 'young' | 'mature' | 'ready' | 'withered';
export type SoilType = 'dry' | 'normal' | 'fertile' | 'rich';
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
export declare const CROPS: Record<CropName, CropData>;
export declare function getCropData(name: string): CropData | undefined;
export declare function calcGrowthState(cropType: string, plantedAt: string, currentTime: string): GrowthStage;
export declare function calcWithered(cropType: string, plantedAt: string, currentTime: string): boolean;
