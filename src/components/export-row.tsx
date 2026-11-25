import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { type Course } from '@/data/courses';
import {
  exportAllCoursesPdf,
  exportAllCoursesWord,
  exportCoursePdf,
  exportCourseWord,
} from '@/lib/export-course';

type ExportKind = 'pdf' | 'word';

export function ExportRow({ courses, variant }: { courses: Course[]; variant: 'single' | 'collection' }) {
  const [exporting, setExporting] = useState<ExportKind | null>(null);

  if (Platform.OS === 'web') return null;

  const doExport = async (kind: ExportKind) => {
    if (exporting || courses.length === 0) return;
    setExporting(kind);
    try {
      const single = courses.length === 1;
      if (kind === 'pdf') {
        await (single ? exportCoursePdf(courses[0]) : exportAllCoursesPdf(courses));
      } else {
        await (single ? exportCourseWord(courses[0]) : exportAllCoursesWord(courses));
      }
    } catch {
      Alert.alert(
        'Export impossible',
        'Le document n’a pas pu être généré. Réessayez, ou vérifiez qu’une application peut ouvrir les documents sur cet appareil.',
      );
    } finally {
      setExporting(null);
    }
  };

  const pdfLabel =
    variant === 'single' ? '⤓ Fiche PDF' : `⤓ Recueil PDF — ${courses.length} cours`;

  return (
    <View style={styles.row}>
      <Pressable
        style={[styles.button, styles.pdf, exporting === 'pdf' && { opacity: 0.6 }]}
        onPress={() => doExport('pdf')}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          {exporting === 'pdf' ? '… génération' : pdfLabel}
        </ThemedText>
      </Pressable>
      <Pressable
        style={[styles.button, styles.word, exporting === 'word' && { opacity: 0.6 }]}
        onPress={() => doExport('word')}>
        <ThemedText type="smallBold" style={styles.buttonText}>
          {exporting === 'word' ? '… génération' : 'Word (.doc)'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three, marginBottom: Spacing.two },
  button: {
    flex: 1,
    maxWidth: 240,
    borderRadius: Spacing.three,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  pdf: { backgroundColor: '#58a6ff' },
  word: { backgroundColor: '#2ea043' },
  buttonText: { color: '#04121f' },
});
