export interface WeatherData {
  temperature: number;
  humidity: number;
  pressure: number;
}

export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,surface_pressure`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Blad API: ${res.status}`);

  const { current } = await res.json();
  if (!current) throw new Error('Brak danych pogodowych w odpowiedzi.');

  return {
    temperature: current.temperature_2m ?? 0,
    humidity: current.relative_humidity_2m ?? 0,
    pressure: current.surface_pressure ?? 1013,
  };
}
