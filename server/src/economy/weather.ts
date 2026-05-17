export type WeatherType = 'Sunny' | 'Rain' | 'Storm' | 'Windy';

export function getWeatherAtTime(timeMs: number): WeatherType {
  // Cycle weather every 3 minutes (180,000 ms)
  const cycle = Math.floor(timeMs / 180000) % 4;
  const weathers: WeatherType[] = ['Sunny', 'Rain', 'Storm', 'Windy'];
  return weathers[cycle];
}
