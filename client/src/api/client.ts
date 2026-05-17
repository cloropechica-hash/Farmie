let token: string | null = localStorage.getItem('farm_token');

export function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem('farm_token', t);
  else localStorage.removeItem('farm_token');
}

export function getToken(): string | null {
  return token;
}

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const auth = {
  register: (username: string, password: string) =>
    apiFetch<{ token: string; playerId: number; username: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  login: (username: string, password: string) =>
    apiFetch<{ token: string; playerId: number; username: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
};

export const playerApi = {
  get: () => apiFetch<any>('/api/player'),
};

export const farmApi = {
  get: () => apiFetch<{ plots: any[]; gridCols: number; gridRows: number; expansionLevel: number; weather?: string }>('/api/farm'),
  plant: (plotId: number, cropType: string) =>
    apiFetch<{ plot: any; quests: any[] }>('/api/farm/plant', { method: 'POST', body: JSON.stringify({ plotId, cropType }) }),
  water: (plotId: number) =>
    apiFetch<{ plot: any; quests: any[] }>('/api/farm/water', { method: 'POST', body: JSON.stringify({ plotId }) }),
  harvest: (plotId: number) =>
    apiFetch<{ reward: any; player: any; quests: any[] }>('/api/farm/harvest', { method: 'POST', body: JSON.stringify({ plotId }) }),
  remove: (plotId: number) =>
    apiFetch<any>('/api/farm/remove', { method: 'POST', body: JSON.stringify({ plotId }) }),
  upgradeTool: (toolName: string) =>
    apiFetch<any>('/api/farm/upgrade-tool', { method: 'POST', body: JSON.stringify({ toolName }) }),
  expand: () =>
    apiFetch<{ success: boolean; level: number; name: string; cost: number; addedPlots: number; cols: number; rows: number }>('/api/farm/expand', { method: 'POST', body: '{}' }),
  upgradeSoil: (plotId: number, soilType: string) =>
    apiFetch<{ plot: any; player: any }>('/api/farm/upgrade-soil', { method: 'POST', body: JSON.stringify({ plotId, soilType }) }),
  applyFertilizer: (plotId: number, fertilizerType: string) =>
    apiFetch<{ plot: any; quests: any[] }>('/api/farm/apply-fertilizer', { method: 'POST', body: JSON.stringify({ plotId, fertilizerType }) }),
};

export const shopApi = {
  getItems: () => apiFetch<any[]>('/api/shop/items'),
  buy: (itemId: string, quantity: number = 1) =>
    apiFetch<any>('/api/shop/buy', { method: 'POST', body: JSON.stringify({ itemId, quantity }) }),
  sell: (itemType: string, itemName: string, quantity: number = 1) =>
    apiFetch<any>('/api/shop/sell', { method: 'POST', body: JSON.stringify({ itemType, itemName, quantity }) }),
};

export const questApi = {
  get: () => apiFetch<any[]>('/api/quests'),
  claim: (questId: number) =>
    apiFetch<any>('/api/quests/claim', { method: 'POST', body: JSON.stringify({ questId }) }),
};

export const inventoryApi = {
  get: () => apiFetch<{ seeds: any[]; crops: any[]; materials: any[]; all: any[] }>('/api/player/inventory'),
};

export const toolsApi = {
  get: () => apiFetch<any[]>('/api/player/tools'),
};

export const achievementApi = {
  get: () => apiFetch<{ name: string; label: string; description: string; reward_gp: number; unlocked: boolean; unlockedAt: string | null }[]>('/api/achievements'),
};

export const animalsApi = {
  get: () => apiFetch<any[]>('/api/animals'),
  buy: (animalType: string) =>
    apiFetch<{ animal: any; player: any }>('/api/animals/buy', { method: 'POST', body: JSON.stringify({ animalType }) }),
  harvest: (animalId: number) =>
    apiFetch<{ reward: any; player: any; animal: any; quests: any[] }>('/api/animals/harvest', { method: 'POST', body: JSON.stringify({ animalId }) }),
};
