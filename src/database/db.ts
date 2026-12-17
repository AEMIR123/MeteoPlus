import * as SQLite from 'expo-sqlite';

export interface MeteoLog {
  id: number;
  symptom: string;
  painLevel: number;
  medication: string;
  notes: string;
  pressure: number;
  humidity: number;
  temperature: number;
  tremorIndex: number;
  meteoRiskScore: number;
  createdAt: string;
}

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('meteoplus.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS meteo_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      symptom TEXT NOT NULL,
      painLevel INTEGER NOT NULL,
      medication TEXT NOT NULL DEFAULT 'Brak',
      notes TEXT NOT NULL DEFAULT '',
      pressure REAL NOT NULL DEFAULT 1013,
      humidity REAL NOT NULL DEFAULT 50,
      temperature REAL NOT NULL DEFAULT 20,
      tremorIndex REAL NOT NULL DEFAULT 0,
      meteoRiskScore INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);
  return db;
}

export async function insertLog(log: Omit<MeteoLog, 'id'>): Promise<number> {
  const database = await getDatabase();
  const res = await database.runAsync(
    `INSERT INTO meteo_logs (symptom, painLevel, medication, notes, pressure, humidity, temperature, tremorIndex, meteoRiskScore, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.symptom, log.painLevel, log.medication, log.notes,
      log.pressure, log.humidity, log.temperature, log.tremorIndex,
      log.meteoRiskScore, log.createdAt,
    ],
  );
  return res.lastInsertRowId;
}

export async function getLogs(): Promise<MeteoLog[]> {
  const database = await getDatabase();
  return database.getAllAsync<MeteoLog>('SELECT * FROM meteo_logs ORDER BY id DESC LIMIT 50');
}

export async function updateLog(
  id: number,
  fields: Pick<MeteoLog, 'symptom' | 'painLevel' | 'medication' | 'notes'>,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'UPDATE meteo_logs SET symptom = ?, painLevel = ?, medication = ?, notes = ? WHERE id = ?',
    [fields.symptom, fields.painLevel, fields.medication, fields.notes, id],
  );
}

export async function deleteLog(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM meteo_logs WHERE id = ?', [id]);
}
