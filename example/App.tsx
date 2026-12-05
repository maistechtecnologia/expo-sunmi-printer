import {
  type PairedDevice,
  type Receipt,
  type Target,
  getDefaultTarget,
  getDeviceInfo,
  getPrinterStatus,
  listPairedPrinters,
  print,
} from '@maistechtecnologia/expo-sunmi-printer';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { nfceSample, sampleReceipt, testPage } from './samples';

type Status = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok' | 'error'; message: string };

const targetLabel = (t: Target | null) =>
  !t ? 'none' : t.type === 'builtin' ? 'Built-in printer' : (t.name ?? t.address);

export default function App() {
  const info = getDeviceInfo();
  const device = `${info.manufacturer} ${info.model}`;
  const [target, setTarget] = useState<Target | null>(null);
  const [hasBuiltIn, setHasBuiltIn] = useState(false);
  const [paired, setPaired] = useState<PairedDevice[]>([]);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [printerState, setPrinterState] = useState('');

  const refresh = useCallback(async () => {
    try {
      const fallback = await getDefaultTarget();
      setHasBuiltIn(fallback?.type === 'builtin');
      setTarget((current) => current ?? fallback);
      const st = await getPrinterStatus();
      setPrinterState(`${st.state} (${st.code})`);
      setPaired(await listPairedPrinters());
    } catch (e) {
      setStatus({ kind: 'error', message: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function run(receipt: Receipt, name: string) {
    if (!target) return setStatus({ kind: 'error', message: 'Choose a printer first.' });
    setStatus({ kind: 'busy' });
    try {
      await print(receipt, target);
      setStatus({ kind: 'ok', message: `${name} sent to ${targetLabel(target)}.` });
    } catch (e) {
      const code = (e as { code?: string }).code;
      setStatus({ kind: 'error', message: `${code ? code + ': ' : ''}${(e as Error).message}` });
    }
  }

  const busy = status.kind === 'busy';

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>expo-sunmi-printer</Text>
        <Text style={s.sub}>
          {device} · API {info.sdkInt}
        </Text>

        <Text style={s.section}>Printer</Text>
        {hasBuiltIn && (
          <Choice
            active={target?.type === 'builtin'}
            title="Built-in printer"
            detail={`SUNMI internal printer · ${printerState}`}
            onPress={() => setTarget({ type: 'builtin' })}
          />
        )}
        {paired.map((p) => (
          <Choice
            key={p.address}
            active={target?.type === 'bluetooth' && target.address === p.address}
            title={p.name}
            detail={`Bluetooth · ${p.address}`}
            onPress={() => setTarget({ type: 'bluetooth', address: p.address, name: p.name })}
          />
        ))}
        {!hasBuiltIn && paired.length === 0 && (
          <Text style={s.empty}>No printers. Pair one in Android Bluetooth settings, then refresh.</Text>
        )}
        <Pressable style={s.link} onPress={refresh}>
          <Text style={s.linkText}>Refresh</Text>
        </Pressable>

        <Text style={s.section}>Samples</Text>
        <Button label="Test page" disabled={busy} onPress={() => run(testPage(device), 'Test page')} />
        <Button label="Receipt" disabled={busy} onPress={() => run(sampleReceipt(), 'Receipt')} />
        <Button label="NFC-e layout (Brazil)" disabled={busy} onPress={() => run(nfceSample(), 'NFC-e layout')} />

        <View style={s.status}>
          {status.kind === 'busy' && <ActivityIndicator size="large" />}
          {(status.kind === 'ok' || status.kind === 'error') && (
            <Text style={[s.statusText, status.kind === 'ok' ? s.ok : s.error]}>{status.message}</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Choice(p: { active: boolean; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={p.onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: p.active }}
      style={[s.choice, p.active && s.choiceActive]}>
      <View style={[s.radio, p.active && s.radioActive]} />
      <View style={{ flex: 1 }}>
        <Text style={s.choiceTitle}>{p.title}</Text>
        <Text style={s.choiceDetail}>{p.detail}</Text>
      </View>
    </Pressable>
  );
}

function Button(p: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.disabled}
      accessibilityRole="button"
      style={({ pressed }) => [s.button, (pressed || p.disabled) && { opacity: 0.6 }]}>
      <Text style={s.buttonText}>{p.label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F6F8' },
  content: { padding: 24, paddingTop: 56, paddingBottom: 140, gap: 12 },
  title: { fontSize: 26, fontWeight: '700', color: '#14213D' },
  sub: { fontSize: 15, color: '#5B6475' },
  section: { fontSize: 14, fontWeight: '700', color: '#5B6475', textTransform: 'uppercase', marginTop: 20 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    minHeight: 64,
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E3E6EB',
  },
  choiceActive: { borderColor: '#1F4E79' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#9AA3B2' },
  radioActive: { borderColor: '#1F4E79', borderWidth: 7 },
  choiceTitle: { fontSize: 18, fontWeight: '600', color: '#14213D' },
  choiceDetail: { fontSize: 14, color: '#5B6475', marginTop: 2 },
  empty: { fontSize: 15, color: '#5B6475' },
  link: { alignSelf: 'flex-start', paddingVertical: 8 },
  linkText: { fontSize: 16, color: '#1F4E79', fontWeight: '600' },
  button: {
    backgroundColor: '#1F4E79',
    borderRadius: 12,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  buttonText: { color: '#FFF', fontSize: 19, fontWeight: '700' },
  status: { minHeight: 60, justifyContent: 'center', marginTop: 8 },
  statusText: { fontSize: 17, lineHeight: 24 },
  ok: { color: '#1B6E3A' },
  error: { color: '#B42318' },
});
