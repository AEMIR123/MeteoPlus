export function calculateMeteoRisk(
  pressure: number,
  humidity: number,
  temperature: number,
): number {
  let score = 0;

  if (pressure < 1000) score += Math.min(40, (1000 - pressure) * 4);
  else if (pressure > 1025) score += Math.min(30, (pressure - 1025) * 3);
  else if (pressure <= 1005) score += 10;

  if (humidity > 80) score += Math.min(30, (humidity - 80) * 1.5);
  else if (humidity < 30) score += Math.min(15, 30 - humidity);

  if (temperature < 0) score += Math.min(30, Math.abs(temperature) * 2);
  else if (temperature > 35) score += Math.min(30, (temperature - 35) * 3);
  else if (temperature > 30) score += 10;

  return Math.round(Math.max(0, Math.min(100, score)));
}

export function classifyPressureState(pressure: number): 'LOW' | 'NORMAL' | 'HIGH' {
  if (pressure < 1000) return 'LOW';
  if (pressure > 1022) return 'HIGH';
  return 'NORMAL';
}

export function calculateTremorIndex(x: number, y: number, z: number): number {
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  return Math.round(Math.abs(magnitude - 1) * 100) / 100;
}

export function validateLogInput(
  symptom: string,
  painLevel: number,
): { valid: boolean; error?: string } {
  if (symptom.trim().length < 2) {
    return { valid: false, error: 'Nazwa objawu musi mieć co najmniej 2 znaki.' };
  }
  if (!Number.isInteger(painLevel) || painLevel < 1 || painLevel > 10) {
    return { valid: false, error: 'Poziom bólu musi być liczbą całkowitą od 1 do 10.' };
  }
  return { valid: true };
}
