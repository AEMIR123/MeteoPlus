import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { MeteoLog } from '../database/db';

interface Props {
  item: MeteoLog;
  onEdit: (item: MeteoLog) => void;
  onDelete: (id: number) => void;
}

const riskColor = (score: number) =>
  score >= 70 ? '#e74c3c' : score >= 40 ? '#f39c12' : '#27ae60';

const LogItem: React.FC<Props> = React.memo(({ item, onEdit, onDelete }) => {
  const color = riskColor(item.meteoRiskScore);
  const date = item.createdAt ? new Date(item.createdAt).toLocaleString('pl-PL') : '-';

  return (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <View style={styles.header}>
        <Text style={styles.symptom}>{item.symptom}</Text>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={styles.btnText}>Ryzyko: {item.meteoRiskScore}</Text>
        </View>
      </View>

      <View style={styles.row}>
        <Text style={styles.label}>{item.temperature} °C</Text>
        <Text style={styles.label}>{item.humidity} %</Text>
        <Text style={styles.label}>{item.pressure} hPa</Text>
      </View>

      <Text style={styles.detail}>Ból: {item.painLevel}/10 | Drżenie: {item.tremorIndex}</Text>
      <Text style={styles.detail}>Lek: {item.medication}</Text>
      {!!item.notes && <Text style={styles.detail}>Notatki: {item.notes}</Text>}
      <Text style={styles.date}>{date}</Text>

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, styles.edit]} onPress={() => onEdit(item)}>
          <Text style={styles.btnText}>Edytuj</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.del]} onPress={() => onDelete(item.id)}>
          <Text style={styles.btnText}>Usuń</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: '#1e1e2e', borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 5 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  symptom: { color: '#fff', fontSize: 17, fontWeight: '700', flexShrink: 1 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { color: '#ccc', fontSize: 13 },
  detail: { color: '#aaa', fontSize: 13, marginTop: 2 },
  date: { color: '#777', fontSize: 11, marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8, gap: 10 },
  btn: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  edit: { backgroundColor: '#3498db' },
  del: { backgroundColor: '#c0392b' },
  btnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
});

export default LogItem;
