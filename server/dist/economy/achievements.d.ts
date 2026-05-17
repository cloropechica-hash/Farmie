export declare function checkAchievements(playerId: number): void;
export declare function getAchievements(playerId: number): {
    name: string;
    label: string;
    description: string;
    reward_gp: number;
    unlocked: boolean;
    unlockedAt: any;
}[];
