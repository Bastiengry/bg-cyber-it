import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export type CheatGroup = {
  sgbd: string;
  note?: string;
  commands: string[];
};

export function CheatSheet({ groups, title }: { groups: CheatGroup[]; title?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <ThemedView type="backgroundElement" style={styles.wrap}>
      <Pressable onPress={() => setOpen((v) => !v)} style={({ pressed }) => [styles.header, pressed && { opacity: 0.6 }]}>
        <ThemedText type="smallBold">
          {open ? '▾' : '▸'} {title ?? 'Commandes exactes'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {open ? 'masquer' : 'aide-mémoire'}
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={styles.body}>
          {groups.map((g) => (
            <CheatGroupBlock key={g.sgbd} group={g} />
          ))}
        </View>
      ) : null}
    </ThemedView>
  );
}

function CheatGroupBlock({ group }: { group: CheatGroup }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (cmd: string) => {
    Clipboard.setStringAsync(cmd).then(() => {
      setCopied(cmd);
      setTimeout(() => setCopied((c) => (c === cmd ? null : c)), 1500);
    });
  };

  return (
    <View style={styles.group}>
      <Pressable onPress={() => setOpen((v) => !v)} style={({ pressed }) => [styles.groupHeader, pressed && { opacity: 0.6 }]}>
        <ThemedText type="smallBold" style={styles.sgbd}>
          {open ? '▾' : '▸'} {group.sgbd}
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={styles.commands}>
          {group.note ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
              {group.note}
            </ThemedText>
          ) : null}
          {group.commands.map((cmd, i) => (
            <Pressable key={i} onPress={() => copy(cmd)} style={({ pressed }) => [styles.command, pressed && { opacity: 0.7 }]}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.step}>
                {i + 1}.
              </ThemedText>
              <ThemedText type="code" style={styles.commandText}>
                {cmd}
              </ThemedText>
              <ThemedText type="small" style={styles.copiedMark}>
                {copied === cmd ? '✓ copié' : '⧉'}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    borderRadius: Spacing.two,
    padding: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  body: { marginTop: Spacing.two, gap: Spacing.two },
  group: { gap: Spacing.one },
  groupHeader: { paddingVertical: 2 },
  sgbd: { color: '#58a6ff' },
  commands: { gap: Spacing.one },
  note: { flexShrink: 1 },
  command: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    flexWrap: 'wrap',
  },
  step: { minWidth: 16 },
  commandText: { flexShrink: 1 },
  copiedMark: { color: '#56d364' },
});
