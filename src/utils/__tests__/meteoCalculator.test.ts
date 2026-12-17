import {
  calculateMeteoRisk,
  classifyPressureState,
  calculateTremorIndex,
  validateLogInput,
} from '../meteoCalculator';

describe('calculateMeteoRisk', () => {
  test('returns 0 for normal conditions', () => {
    expect(calculateMeteoRisk(1013, 50, 22)).toBe(0);
  });

  test('returns high score for low pressure and harsh weather', () => {
    const score = calculateMeteoRisk(980, 90, -5);
    expect(score).toBeGreaterThanOrEqual(60);
    expect(score).toBeLessThanOrEqual(100);
  });

  test('clamps score to 100', () => {
    expect(calculateMeteoRisk(950, 100, -30)).toBeLessThanOrEqual(100);
  });

  test('returns moderate score for elevated humidity', () => {
    const score = calculateMeteoRisk(1013, 85, 22);
    expect(score).toBeGreaterThanOrEqual(1);
    expect(score).toBeLessThanOrEqual(30);
  });
});

describe('classifyPressureState', () => {
  test('classifies LOW below 1000 hPa', () => {
    expect(classifyPressureState(990)).toBe('LOW');
  });

  test('classifies NORMAL between 1000 and 1022 hPa', () => {
    expect(classifyPressureState(1013)).toBe('NORMAL');
    expect(classifyPressureState(1000)).toBe('NORMAL');
  });

  test('classifies HIGH above 1022 hPa', () => {
    expect(classifyPressureState(1030)).toBe('HIGH');
  });
});

describe('calculateTremorIndex', () => {
  test('returns ~0 at rest', () => {
    expect(calculateTremorIndex(0, 0, 1)).toBeCloseTo(0, 2);
  });

  test('returns positive value when moving', () => {
    expect(calculateTremorIndex(0.5, 0.3, 1.2)).toBeGreaterThan(0);
  });

  test('rounds to at most 2 decimal places', () => {
    const result = calculateTremorIndex(0.1, 0.2, 0.95);
    const decimals = (result.toString().split('.')[1] || '').length;
    expect(decimals).toBeLessThanOrEqual(2);
  });
});

describe('validateLogInput', () => {
  test('accepts valid input', () => {
    expect(validateLogInput('Migrena', 5)).toEqual({ valid: true });
  });

  test('rejects short symptom', () => {
    expect(validateLogInput('A', 5).valid).toBe(false);
  });

  test('rejects out-of-range or non-integer painLevel', () => {
    expect(validateLogInput('Ból głowy', 0).valid).toBe(false);
    expect(validateLogInput('Ból głowy', 11).valid).toBe(false);
    expect(validateLogInput('Ból głowy', 3.5).valid).toBe(false);
  });
});
