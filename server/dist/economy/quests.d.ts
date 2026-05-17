export declare function createStarterQuests(playerId: number): void;
export declare function refreshDailyQuests(playerId: number): void;
export declare function updateQuestProgress(playerId: number, objective: string, amount?: number): boolean;
export declare function checkQuestStatus(playerId: number): unknown[];
export declare function getQuestCounts(playerId: number): Record<string, number>;
