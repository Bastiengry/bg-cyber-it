import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const listRef = useRef<FlatList<ConsoleLine>>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const show = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e?.endCoordinates?.height ?? 0);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(timer);
  }, [lines]);

  const submit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    const result = onCommand(trimmed);
    setLines((prev) => [...prev, ...result.lines]);
    if (result.goalsDone?.length) onGoalsDone?.(result.goalsDone);
    if (result.solved) onSolved?.();
  };

  return (
    <View style={[styles.flex, { paddingBottom: keyboardHeight }]}>
      <FlatList
        ref={listRef}
        data={lines}
        keyExtractor={(_, i) => `line-${i}`}
        style={styles.log}
        contentContainerStyle={styles.logContent}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <View style={styles.line}>
            <Text style={[styles.lineText, { color: COLORS[item.color ?? 'text'] }]}>
              {item.text}
            </Text>
          </View>
        )}
      />
      <View
        style={[
          styles.inputRow,
          { paddingBottom: keyboardHeight > 0 ? Spacing.two + Spacing.one : Math.max(insets.bottom, 16) + Spacing.two + Spacing.one },
        ]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  log: { flex: 1, backgroundColor: '#0d1117' },
  logContent: { padding: Spacing.three, paddingBottom: Spacing.four },
  line: { marginBottom: Spacing.half },
  lineText: { fontFamily: 'monospace', fontSize: 13, lineHeight: 19 },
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
