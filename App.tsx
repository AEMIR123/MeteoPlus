import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
  StyleSheet,
  StatusBar,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import { fetchWeather, WeatherData } from './src/services/weatherApi';
import { getDatabase, insertLog, getLogs, updateLog, deleteLog, MeteoLog } from './src/database/db';
import {
  calculateMeteoRisk,
  classifyPressureState,
  calculateTremorIndex,
  validateLogInput,
} from './src/utils/meteoCalculator';
import LogItem from './src/components/LogItem';

const FALLBACK_COORDS = { lat: 52.2297, lon: 21.0122 };
const EMPTY_FORM = { symptom: '', painLevel: '5', medication: '', notes: '' };
const PRESSURE_LABELS = { LOW: 'Niskie', NORMAL: 'Normalne', HIGH: 'Wysokie' } as const;

type FormState = typeof EMPTY_FORM;

export default function App() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [locationStatus, setLocationStatus] = useState('Nieznana');

  const [accel, setAccel] = useState({ x: 0, y: 0, z: 1 });
  const [tremor, setTremor] = useState(0);
  const [sensorAvailable, setSensorAvailable] = useState(false);
  const [sensorPaused, setSensorPaused] = useState(false);
  const subRef = useRef<ReturnType<typeof Accelerometer.addListener> | null>(null);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<MeteoLog[]>([]);

  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<FormState>(EMPTY_FORM);

  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true);
    let { lat, lon } = FALLBACK_COORDS;

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = loc.coords.latitude;
        lon = loc.coords.longitude;
        setLocationStatus(`GPS: ${lat.toFixed(4)}, ${lon.toFixed(4)}`);
      } else {
        setLocationStatus('Brak uprawnień GPS (Warszawa)');
      }
    } catch {
      setLocationStatus('Błąd GPS (Warszawa)');
    }

    try {
      setWeather(await fetchWeather(lat, lon));
    } catch (err: any) {
      Alert.alert('Błąd pogody', err?.message ?? 'Nie udało się pobrać danych.');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  const startSensor = useCallback(async () => {
    const available = await Accelerometer.isAvailableAsync();
    setSensorAvailable(available);
    if (!available) return;

    Accelerometer.setUpdateInterval(500);
    subRef.current = Accelerometer.addListener((d) => {
      setAccel(d);
      setTremor(calculateTremorIndex(d.x, d.y, d.z));
    });
  }, []);

  const stopSensor = useCallback(() => {
    subRef.current?.remove();
    subRef.current = null;
  }, []);

  const toggleSensor = useCallback(() => {
    if (sensorPaused) startSensor();
    else stopSensor();
    setSensorPaused((p) => !p);
  }, [sensorPaused, startSensor, stopSensor]);

  const simulateShake = useCallback(() => {
    const d = { x: 1.8, y: 2.1, z: 0.5 };
    setAccel(d);
    setTremor(calculateTremorIndex(d.x, d.y, d.z));
  }, []);

  useEffect(() => {
    (async () => {
      await getDatabase();
      await refreshWeather();
      await startSensor();
      setLogs(await getLogs());
    })();
    return stopSensor;
  }, []);

  const handleAdd = useCallback(async () => {
    const pain = parseInt(form.painLevel, 10);
    const check = validateLogInput(form.symptom, pain);
    if (!check.valid) return Alert.alert('Błąd walidacji', check.error);
    if (!weather) return Alert.alert('Brak danych pogodowych', 'Pobierz najpierw pogodę.');

    setSaving(true);
    try {
      await insertLog({
        symptom: form.symptom.trim(),
        painLevel: pain,
        medication: form.medication.trim() || 'Brak',
        notes: form.notes.trim(),
        pressure: weather.pressure,
        humidity: weather.humidity,
        temperature: weather.temperature,
        tremorIndex: tremor,
        meteoRiskScore: calculateMeteoRisk(weather.pressure, weather.humidity, weather.temperature),
        createdAt: new Date().toISOString(),
      });
      setForm(EMPTY_FORM);
      setLogs(await getLogs());
    } catch {
      Alert.alert('Błąd zapisu', 'Nie udało się zapisać wpisu.');
    } finally {
      setSaving(false);
    }
  }, [form, weather, tremor]);

  const handleDelete = useCallback((id: number) => {
    Alert.alert('Potwierdzenie', 'Usunąć ten wpis?', [
      { text: 'Anuluj', style: 'cancel' },
      {
        text: 'Usuń',
        style: 'destructive',
        onPress: async () => {
          await deleteLog(id);
          setLogs(await getLogs());
        },
      },
    ]);
  }, []);

  const handleOpenEdit = useCallback((item: MeteoLog) => {
    setEditId(item.id);
    setEditForm({
      symptom: item.symptom,
      painLevel: String(item.painLevel),
      medication: item.medication,
      notes: item.notes,
    });
  }, []);

  const handleSaveEdit = useCallback(async () => {
    if (editId === null) return;
    const pain = parseInt(editForm.painLevel, 10);
    const check = validateLogInput(editForm.symptom, pain);
    if (!check.valid) return Alert.alert('Błąd walidacji', check.error);

    await updateLog(editId, {
      symptom: editForm.symptom.trim(),
      painLevel: pain,
      medication: editForm.medication.trim() || 'Brak',
      notes: editForm.notes.trim(),
    });
    setEditId(null);
    setLogs(await getLogs());
  }, [editId, editForm]);

  const stats = useMemo(() => {
    if (!logs.length) return null;
    const sumPain = logs.reduce((s, l) => s + l.painLevel, 0);
    const sumRisk = logs.reduce((s, l) => s + l.meteoRiskScore, 0);
    return {
      count: logs.length,
      avgPain: (sumPain / logs.length).toFixed(1),
      avgRisk: (sumRisk / logs.length).toFixed(0),
    };
  }, [logs]);

  const keyExtractor = useCallback((item: MeteoLog) => String(item.id), []);
  const renderItem = useCallback(
    ({ item }: { item: MeteoLog }) => (
      <LogItem item={item} onEdit={handleOpenEdit} onDelete={handleDelete} />
    ),
    [handleOpenEdit, handleDelete],
  );

  const setField = (key: keyof FormState) => (val: string) =>
    setForm((f) => ({ ...f, [key]: val }));
  const setEditField = (key: keyof FormState) => (val: string) =>
    setEditForm((f) => ({ ...f, [key]: val }));

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f1a" />

      <FlatList
        data={logs}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        initialNumToRender={8}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews
        contentContainerStyle={s.list}
        ListEmptyComponent={<Text style={s.muted}>Brak wpisów.</Text>}
        ListHeaderComponent={
          <>
            <Text style={s.title}>MeteoPlus</Text>
            <Text style={s.subtitle}>Dziennik meteopaty</Text>

            <View style={s.box}>
              <Text style={s.h2}>Aktualna pogoda</Text>
              <Text style={s.small}>{locationStatus}</Text>
              {weatherLoading ? (
                <ActivityIndicator color="#3498db" size="large" />
              ) : weather ? (
                <>
                  <View style={s.row}>
                    <View style={s.center}>
                      <Text style={s.val}>{weather.temperature}°C</Text>
                      <Text style={s.lbl}>Temperatura</Text>
                    </View>
                    <View style={s.center}>
                      <Text style={s.val}>{weather.humidity}%</Text>
                      <Text style={s.lbl}>Wilgotność</Text>
                    </View>
                    <View style={s.center}>
                      <Text style={s.val}>{weather.pressure} hPa</Text>
                      <Text style={s.lbl}>Ciśnienie</Text>
                    </View>
                  </View>
                  <Text style={s.tag}>
                    Ciśnienie: {PRESSURE_LABELS[classifyPressureState(weather.pressure)]}
                  </Text>
                </>
              ) : (
                <Text style={s.muted}>Brak danych pogodowych</Text>
              )}
              <TouchableOpacity style={s.btn} onPress={refreshWeather}>
                <Text style={s.btnText}>Odśwież GPS / Pobierz pogodę</Text>
              </TouchableOpacity>
            </View>

            <View style={s.box}>
              <Text style={s.h2}>Wskaźnik drżenia</Text>
              <Text style={s.val}>Tremor Index: {tremor}</Text>
              <Text style={s.mono}>
                x: {accel.x.toFixed(2)}  y: {accel.y.toFixed(2)}  z: {accel.z.toFixed(2)}
              </Text>
              {!sensorAvailable && <Text style={s.warn}>Akcelerometr niedostępny</Text>}
              <View style={s.btnRow}>
                <TouchableOpacity
                  style={[s.btnSmall, { backgroundColor: sensorPaused ? '#27ae60' : '#e67e22' }]}
                  onPress={toggleSensor}
                >
                  <Text style={s.btnText}>{sensorPaused ? 'Wznów sensor' : 'Pauza sensora'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.btnSmall, { backgroundColor: '#8e44ad' }]}
                  onPress={simulateShake}
                >
                  <Text style={s.btnText}>Symuluj wstrząs</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={s.box}>
              <Text style={s.h2}>Dodaj wpis</Text>
              <TextInput
                style={s.input}
                placeholder="Objaw (np. Migrena, Senność)"
                placeholderTextColor="#666"
                value={form.symptom}
                onChangeText={setField('symptom')}
              />
              <TextInput
                style={s.input}
                placeholder="Poziom bólu (1-10)"
                placeholderTextColor="#666"
                keyboardType="numeric"
                value={form.painLevel}
                onChangeText={setField('painLevel')}
              />
              <TextInput
                style={s.input}
                placeholder="Lek (opcjonalnie)"
                placeholderTextColor="#666"
                value={form.medication}
                onChangeText={setField('medication')}
              />
              <TextInput
                style={[s.input, { height: 60 }]}
                placeholder="Notatki (opcjonalnie)"
                placeholderTextColor="#666"
                multiline
                value={form.notes}
                onChangeText={setField('notes')}
              />
              <TouchableOpacity
                style={[s.btn, saving && { opacity: 0.5 }]}
                onPress={handleAdd}
                disabled={saving}
              >
                <Text style={s.btnText}>{saving ? 'Zapisywanie...' : 'Zapisz wpis'}</Text>
              </TouchableOpacity>
            </View>

            {stats && (
              <View style={s.box}>
                <Text style={s.h2}>Statystyki (ostatnie {stats.count})</Text>
                <Text style={s.stat}>Średni ból: {stats.avgPain} / 10</Text>
                <Text style={s.stat}>Średnie ryzyko: {stats.avgRisk} / 100</Text>
              </View>
            )}

            <Text style={s.h2}>Historia wpisów</Text>
          </>
        }
      />

      <Modal visible={editId !== null} animationType="slide" transparent onRequestClose={() => setEditId(null)}>
        <View style={s.overlay}>
          <View style={s.modal}>
            <ScrollView>
              <Text style={s.modalTitle}>Edytuj wpis</Text>
              <Text style={s.small}>Objaw</Text>
              <TextInput style={s.input} value={editForm.symptom} onChangeText={setEditField('symptom')} />
              <Text style={s.small}>Poziom bólu (1-10)</Text>
              <TextInput
                style={s.input}
                keyboardType="numeric"
                value={editForm.painLevel}
                onChangeText={setEditField('painLevel')}
              />
              <Text style={s.small}>Lek</Text>
              <TextInput style={s.input} value={editForm.medication} onChangeText={setEditField('medication')} />
              <Text style={s.small}>Notatki</Text>
              <TextInput
                style={[s.input, { height: 60 }]}
                multiline
                value={editForm.notes}
                onChangeText={setEditField('notes')}
              />
              <View style={s.btnRow}>
                <TouchableOpacity style={[s.btnSmall, { backgroundColor: '#27ae60' }]} onPress={handleSaveEdit}>
                  <Text style={s.btnText}>Zapisz</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.btnSmall, { backgroundColor: '#e67e22' }]} onPress={() => setEditId(null)}>
                  <Text style={s.btnText}>Anuluj</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f1a' },
  list: { padding: 16, paddingTop: Platform.OS === 'android' ? 40 : 16 },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 16 },
  box: { backgroundColor: '#16162a', borderRadius: 14, padding: 16, marginBottom: 14 },
  h2: { fontSize: 17, fontWeight: '700', color: '#e0e0ff', marginBottom: 8 },
  small: { color: '#999', fontSize: 12, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 8 },
  center: { alignItems: 'center' },
  val: { color: '#fff', fontSize: 20, fontWeight: '700' },
  lbl: { color: '#999', fontSize: 11, marginTop: 2 },
  tag: { color: '#aac', fontSize: 13, textAlign: 'center', marginBottom: 6 },
  mono: { color: '#888', fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginVertical: 4 },
  warn: { color: '#e67e22', fontSize: 12, marginBottom: 4 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: { backgroundColor: '#222240', color: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginBottom: 10 },
  btn: { backgroundColor: '#3498db', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  btnSmall: { borderRadius: 8, paddingVertical: 9, paddingHorizontal: 12, flex: 1, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  muted: { color: '#666', fontSize: 14, textAlign: 'center', marginVertical: 10 },
  stat: { color: '#ccc', fontSize: 14, marginBottom: 2 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: '#1a1a30', borderRadius: 16, padding: 20, maxHeight: '80%' },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 14, textAlign: 'center' },
});
