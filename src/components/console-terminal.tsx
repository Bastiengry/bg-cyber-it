import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { ConsoleLine, ConsoleColor } from '@/lib/engines/types';

const COLORS: Record<ConsoleColor, string> = {
  text: '#c9d1d9',
  user: '#7ee787',
  ok: '#56d364',
  error: '#ff6b6b',
  warn: '#f0b429',
  muted: '#8b949e',
  accent: '#58a6ff',
  secret: '#d2a8ff',
};

function extractCommand(text: string): string | null {
  const m = /^(\[[^\]]*\])?\s*(\$|[a-z]+>)\s/.exec(text);
  if (!m) return null;
  const cmd = text.slice(m[0].length);
  return cmd.trim().length > 0 ? cmd : null;
}

type ConsoleTerminalProps = {
  banner: ConsoleLine[];
  placeholder: string;
  onCommand: (
    input: string,
  ) => { lines: ConsoleLine[]; goalsDone?: string[]; solved?: boolean };
  onGoalsDone?: (ids: string[]) => void;
  onSolved?: () => void;
};

export function ConsoleTerminal({
  banner,
  placeholder,
  onCommand,
  onGoalsDone,
  onSolved,
}: ConsoleTerminalProps) {
  const [lines, setLines] = useState<ConsoleLine[]>(banner);
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const listRef = useRef<FlatList<ConsoleLine>>(null);
  const insets = useSafeAreaInsets();
  const inputBottom = Math.max(insets.bottom, 16) + Spacing.two + Spacing.one;

  useEffect(() => {
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [lines]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    const result = onCommand(trimmed);
    setLines((prev) => [...prev, ...result.lines]);
    if (result.goalsDone?.length) onGoalsDone?.(result.goalsDone);
    if (result.solved) onSolved?.();
  };

  const reuse = (cmd: string) => {
    setInput(cmd);
  };

  const copy = async (cmd: string) => {
    try {
      await Clipboard.setStringAsync(cmd);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}>
      <FlatList
        ref={listRef}
        data={lines}
        keyExtractor={(_, i) => `line-${i}`}
        style={styles.log}
        contentContainerStyle={styles.logContent}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const cmd = extractCommand(item.text);
          return (
            <View style={styles.line}>
              <View style={styles.lineRow}>
                <Text
                  style={[styles.lineText, { color: COLORS[item.color ?? 'text'] }, styles.flexText]}
                  onPress={cmd ? () => reuse(cmd) : undefined}>
                  {item.text}
                </Text>
                {cmd ? (
                  <Pressable
                    onPress={() => copy(cmd)}
                    hitSlop={8}
                    style={({ pressed }) => [styles.copyBtn, pressed && { opacity: 0.6 }]}>
                    <Text style={styles.copyIcon}>⧉</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        }}
      />
      {copied ? <Text style={styles.copiedNote}>✓ commande copiée dans le presse-papiers</Text> : null}
      <View style={[styles.inputRow, { paddingBottom: inputBottom }]}>
        <TextInput
          value={input}
          onChangeText={setInput}
          autoFocus
          placeholder={placeholder}
          placeholderTextColor="#4d5560"
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="send"
          onSubmitEditing={submit}
          blurOnSubmit={false}
          selectionColor="#7ee787"
        />
        <Pressable onPress={submit} style={({ pressed }) => [styles.sendButton, pressed && { opacity: 0.7 }]}>
          <Text style={styles.sendText}>Envoyer</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  log: { flex: 1, backgroundColor: '#0d1117' },
  logContent: { padding: Spacing.three, paddingBottom: Spacing.four },
  line: { marginBottom: Spacing.half },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexText: { flex: 1, flexShrink: 1 },
  lineText: { fontFamily: 'monospace', fontSize: 13, lineHeight: 19 },
  copyBtn: { paddingHorizontal: 6, paddingVertical: 2 },
  copyIcon: { color: '#58a6ff', fontSize: 14 },
  copiedNote: {
    color: '#56d364',
    fontFamily: 'monospace',
    fontSize: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: 2,
  },
  inputRow: {
    flexDirection: 'row',
    backgroundColor: '#161b22',
    borderTopColor: '#30363d',
    borderTopWidth: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    color: '#7ee787',
    fontFamily: 'monospace',
    fontSize: 14,
    paddingVertical: Spacing.two,
  },
  sendButton: {
    backgroundColor: '#238636',
    borderRadius: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  sendText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
});
