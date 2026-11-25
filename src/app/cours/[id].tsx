import { Link, useLocalSearchParams } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { exportCoursePdf, exportCourseWord } from '@/lib/export-course';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getCourse } from '@/data/courses';
import { useTheme } from '@/hooks/use-theme';
import { useState } from 'react';
import { useProgress } from '@/store/progress';

const OK = '#56d364';
const KO = '#ff6b6b';

export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const course = getCourse(id ?? '');
  const theme = useTheme();
  const { coursesRead, markCourseRead } = useProgress();

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [exporting, setExporting] = useState<'pdf' | 'word' | null>(null);

  const doExport = async (kind: 'pdf' | 'word') => {
    if (!course || exporting) return;
    setExporting(kind);
    try {
      if (kind === 'pdf') await exportCoursePdf(course);
      else await exportCourseWord(course);
    } catch {
      Alert.alert(
        'Export impossible',
        'Le document n\u2019a pas pu être généré. Réessayez, ou vérifiez qu\u2019une application peut ouvrir les documents sur cet appareil.',
      );
    } finally {
      setExporting(null);
    }
  };

  if (!course) {
    return (
      <ThemedView style={styles.missing}>
        <ThemedText>Cours introuvable.</ThemedText>
      </ThemedView>
    );
  }

  const alreadyRead = coursesRead.includes(course.id);
  const quizAllCorrect =
    course.quiz.length > 0 &&
    course.quiz.every((q, i) => answers[i] === q.answer);

  const pick = (questionIndex: number, optionIndex: number) => {
    if (answers[questionIndex] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ThemedText type="subtitle">
          {course.emoji} {course.title}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.meta}>
          {course.level} · {course.duration}
        </ThemedText>

        {Platform.OS !== 'web' ? (
          <View style={styles.exportRow}>
            <Pressable
              style={[styles.exportButton, styles.exportPdf, exporting === 'pdf' && { opacity: 0.6 }]}
              onPress={() => doExport('pdf')}>
              <ThemedText type="smallBold" style={styles.exportText}>
                {exporting === 'pdf' ? '… génération' : '⤓ Fiche PDF'}
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.exportButton, styles.exportWord, exporting === 'word' && { opacity: 0.6 }]}
              onPress={() => doExport('word')}>
              <ThemedText type="smallBold" style={styles.exportText}>
                {exporting === 'word' ? '… génération' : 'Word (.doc)'}
              </ThemedText>
            </Pressable>
          </View>
        ) : null}

        {course.sections.map((section) => (
          <ThemedView key={section.title} style={styles.section}>
            <ThemedText type="smallBold" style={styles.sectionTitle}>
              {section.title}
            </ThemedText>
            {section.body.map((paragraph, i) => (
              <ThemedText key={i} type="default" style={styles.paragraph}>
                {paragraph}
              </ThemedText>
            ))}
            {section.code && (
              <View style={[styles.codeBlock, { backgroundColor: '#0d1117' }]}>
                {section.code.split('\n').map((line, i) => (
                  <ThemedText key={i} type="code" style={styles.codeLine}>
                    {line}
                  </ThemedText>
                ))}
              </View>
            )}
          </ThemedView>
        ))}

        <ThemedView style={[styles.realCase, { borderColor: '#f0b429' }]}>
          <ThemedText type="smallBold" style={styles.realCaseTitle}>
            📰 Fait réel — {course.realCase.title} ({course.realCase.year})
          </ThemedText>
          <ThemedText type="small" style={styles.realCaseImpact}>
            {course.realCase.impact}
          </ThemedText>
          <View style={styles.clueList}>
            {course.realCase.facts.map((fact, i) => (
              <ThemedText key={i} type="small" themeColor="textSecondary" style={styles.bullet}>
                • {fact}
              </ThemedText>
            ))}
          </View>
        </ThemedView>

        <ThemedText type="smallBold" style={styles.sectionTitle}>
          🛡️ Comment s’en défendre
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.defenses}>
          {course.defenses.map((defense, i) => (
            <ThemedText key={i} type="small" style={styles.bulletOk}>
              ✓ {defense}
            </ThemedText>
          ))}
        </ThemedView>

        <ThemedText type="smallBold" style={styles.sectionTitle}>
          🧠 Quiz
        </ThemedText>
        {course.quiz.map((q, qi) => (
          <ThemedView key={q.question} type="backgroundElement" style={styles.quizCard}>
            <ThemedText type="smallBold" style={styles.quizQuestion}>
              {qi + 1}. {q.question}
            </ThemedText>
            {q.options.map((option, oi) => {
              const chosen = answers[qi];
              const isChosen = chosen === oi;
              const revealed = chosen !== undefined;
              const isRight = oi === q.answer;
              const bg = revealed && isRight ? OK + '26' : revealed && isChosen && !isRight ? KO + '26' : theme.background;
              const border = revealed && isRight ? OK : revealed && isChosen && !isRight ? KO : 'transparent';
              return (
                <Pressable key={oi} onPress={() => pick(qi, oi)} style={({ pressed }) => [styles.option, { backgroundColor: bg, borderColor: border }, pressed && { opacity: 0.7 }]}>
                  <ThemedText type="small">{option}</ThemedText>
                </Pressable>
              );
            })}
            {answers[qi] !== undefined && (
              <ThemedText
                type="small"
                style={{ color: answers[qi] === q.answer ? OK : KO, marginTop: Spacing.one }}>
                {answers[qi] === q.answer ? '✓ Correct — ' : '✗ Incorrect — '}
                {q.explanation}
              </ThemedText>
            )}
          </ThemedView>
        ))}

        {quizAllCorrect && !alreadyRead && (
          <Pressable style={styles.finishButton} onPress={() => markCourseRead(course.id)}>
            <ThemedText type="smallBold" style={styles.finishText}>
              Valider le cours ✓
            </ThemedText>
          </Pressable>
        )}
        {quizAllCorrect && alreadyRead && (
          <ThemedText type="small" style={styles.validated}>
            ✓ Cours déjà validé
          </ThemedText>
        )}

        {course.exerciseId ? (
          <Link href={`/exercice/${course.exerciseId}`} asChild>
            <Pressable style={styles.exerciseButton}>
              <ThemedText type="smallBold" style={styles.exerciseText}>
                ⌨️ Passer à l’exercice pratique
              </ThemedText>
            </Pressable>
          </Link>
        ) : (
          <ThemedView type="backgroundElement" style={styles.noExercise}>
            <ThemedText type="small" themeColor="textSecondary">
              Ce module se conclut par le quiz — Module sans exercice : le quiz conclut cette leçon.
            </ThemedText>
          </ThemedView>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, paddingBottom: Spacing.six, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  meta: { marginTop: Spacing.one / 2, marginBottom: Spacing.three },
  exportRow: { flexDirection: 'row', gap: Spacing.three, marginBottom: Spacing.two },
  exportButton: {
    flex: 1,
    maxWidth: 220,
    borderRadius: Spacing.three,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  exportPdf: { backgroundColor: '#58a6ff' },
  exportWord: { backgroundColor: '#2ea043' },
  exportText: { color: '#04121f' },
  section: { marginTop: Spacing.three, gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24, marginBottom: Spacing.one },
  paragraph: { marginBottom: Spacing.two },
  codeBlock: { borderRadius: Spacing.two, padding: Spacing.three, marginTop: Spacing.one },
  codeLine: { color: '#c9d1d9', fontFamily: 'monospace' },
  realCase: {
    marginTop: Spacing.four,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    gap: Spacing.one,
  },
  realCaseTitle: { fontSize: 16, lineHeight: 22 },
  realCaseImpact: { fontWeight: '600' },
  clueList: { marginTop: Spacing.one, gap: 2 },
  bullet: { marginBottom: Spacing.two },
  bulletOk: { marginBottom: Spacing.two, color: OK },
  defenses: { borderRadius: Spacing.three, padding: Spacing.three, marginTop: Spacing.one },
  quizCard: { borderRadius: Spacing.three, padding: Spacing.three, marginBottom: Spacing.three },
  quizQuestion: { marginBottom: Spacing.two, fontSize: 15, lineHeight: 21 },
  option: {
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.two,
  },
  finishButton: {
    marginTop: Spacing.three,
    backgroundColor: OK,
    borderRadius: Spacing.three,
    alignItems: 'center',
    padding: Spacing.three,
  },
  finishText: { color: '#04260a' },
  validated: { textAlign: 'center', marginTop: Spacing.three, color: OK },
  noExercise: {
    marginTop: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  exerciseButton: {
    marginTop: Spacing.three,
    borderWidth: 1,
    borderColor: '#58a6ff',
    borderRadius: Spacing.three,
    alignItems: 'center',
    padding: Spacing.three,
  },
  exerciseText: { color: '#58a6ff' },
});
