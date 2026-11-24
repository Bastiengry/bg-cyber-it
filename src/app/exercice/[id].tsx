import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheatSheet } from '@/components/cheat-sheet';
import { ConsoleTerminal } from '@/components/console-terminal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getExercise } from '@/data/exercises';
import { phishingMessages, type PhishingMessage } from '@/data/phishing';
import { useProgress } from '@/store/progress';

const OK = '#56d364';
const KO = '#ff6b6b';

export default function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = getExercise(id ?? '');
  const { markExerciseSolved, exercisesSolved } = useProgress();
  const insets = useSafeAreaInsets();

  const engineState = useRef<Record<string, unknown>>({});
  const [hitGoals, setHitGoals] = useState<string[]>([]);
  const [resetSignal, setResetSignal] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(exercisesSolved.includes(exercise?.id ?? ''));

  if (!exercise) {
    return (
      <ThemedView style={styles.missing}>
        <ThemedText>Exercice introuvable.</ThemedText>
      </ThemedView>
    );
  }

  const handleGoals = (ids: string[]) => {
    setHitGoals((prev) => [...new Set([...prev, ...ids])]);
  };

  const handleSolved = () => {
    if (!solvedBanner) {
      markExerciseSolved(exercise.id);
      setSolvedBanner(true);
    }
  };

  const onCommand = (input: string) => {
    const engine = exercise.engine!;
    return engine.run(input, engineState.current);
  };

  const reset = () => {
    engineState.current = {};
    setHitGoals([]);
    setSolvedBanner(exercisesSolved.includes(exercise.id));
    setResetSignal((n) => n + 1);
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <ThemedText type="smallBold" style={styles.headerTitle}>
          {exercise.emoji} {exercise.title}
        </ThemedText>
        <Pressable onPress={reset} style={({ pressed }) => [styles.reset, pressed && { opacity: 0.6 }]}>
          <ThemedText type="small" themeColor="textSecondary">
            ↺ Recommencer
          </ThemedText>
        </Pressable>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.brief}>
        {exercise.brief}
      </ThemedText>

      {solvedBanner ? (
        <ThemedView style={styles.solvedBanner}>
          <ThemedText type="smallBold" style={styles.solvedText}>
            ✓ Exercice résolu — un nouvel outil dans votre ceinture.
          </ThemedText>
        </ThemedView>
      ) : null}

      {exercise.kind === 'terminal' ? (
        <View style={styles.terminalWrap}>
          {exercise.cheatsheet ? (
            <CheatSheet groups={exercise.cheatsheet} title="Commandes exactes par SGBD" />
          ) : null}
          <GoalsBar
            goals={exercise.engine!.goals}
            hit={hitGoals}
          />
          <ConsoleTerminal
            key={String(resetSignal)}
            banner={exercise.engine!.banner}
            placeholder={exercise.engine!.placeholder}
            onCommand={onCommand}
            onGoalsDone={handleGoals}
            onSolved={handleSolved}
          />
        </View>
      ) : (
        <PhishingBox onAllDone={handleSolved} />
      )}
    </ThemedView>
  );
}

function GoalsBar({ goals, hit }: { goals: { id: string; label: string }[]; hit: string[] }) {
  return (
    <ThemedView type="backgroundElement" style={styles.goalsBar}>
      {goals.map((goal) => {
        const done = hit.includes(goal.id);
        return (
          <ThemedText
            key={goal.id}
            type="small"
            style={done ? styles.goalDone : styles.goalTodo}>
            {done ? '✓ ' : '○ '}
            {goal.label}
          </ThemedText>
        );
      })}
    </ThemedView>
  );
}

type PhishingVerdict = { messageId: string; correct: boolean };

function PhishingBox({ onAllDone }: { onAllDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [verdicts, setVerdicts] = useState<PhishingVerdict[]>([]);
  const [feedback, setFeedback] = useState<PhishingMessage | null>(null);

  const message = phishingMessages[index];
  const finished = index >= phishingMessages.length;
  const score = useMemo(
    () => verdicts.filter((v) => v.correct).length,
    [verdicts],
  );

  const answer = (saysPhishing: boolean) => {
    if (feedback || !message) return;
    const correct = saysPhishing === message.isPhishing;
    setVerdicts((prev) => [...prev, { messageId: message.id, correct }]);
    setFeedback(message);
  };

  const next = () => {
    setFeedback(null);
    const nextIndex = index + 1;
    setIndex(nextIndex);
    if (nextIndex >= phishingMessages.length) {
      setTimeout(onAllDone, 100);
    }
  };

  if (!message && !finished) return null;

  if (finished) {
    return (
      <ThemedView style={styles.phishingWrap}>
        <ThemedView type="backgroundElement" style={styles.scoreCard}>
          <ThemedText type="smallBold" style={styles.scoreTitle}>
            Triage terminé : {score}/{phishingMessages.length}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Retenez la méthode : domaine réel du lien (lu de droite à gauche),
            urgence artificielle, demande d’identifiants ou de paiement,
            pièce jointe inattendue.
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.phishingWrap}
      contentContainerStyle={[styles.phishingContent, { paddingBottom: insets.bottom + Spacing.three }]}
      showsVerticalScrollIndicator={false}>
      <ThemedView type="backgroundElement" style={styles.mailCard}>
        <ThemedText type="small" themeColor="textSecondary">
          De : {message.from}
        </ThemedText>
        <ThemedText type="smallBold" style={styles.mailSubject}>
          {message.subject}
        </ThemedText>
        {message.body.map((line, i) => (
          <ThemedText key={i} type="small" style={styles.mailLine}>
            {line}
          </ThemedText>
        ))}
      </ThemedView>

      {!feedback ? (
        <View style={styles.voteRow}>
          <Pressable style={[styles.voteButton, styles.voteOk]} onPress={() => answer(false)}>
            <ThemedText type="smallBold" style={styles.voteTextDark}>
              Légitime
            </ThemedText>
          </Pressable>
          <Pressable style={[styles.voteButton, styles.voteKo]} onPress={() => answer(true)}>
            <ThemedText type="smallBold" style={styles.voteTextDark}>
              Phishing
            </ThemedText>
          </Pressable>
        </View>
      ) : null}

      {feedback ? (
        <ThemedView
          type="backgroundElement"
          style={[styles.feedbackCard]}>
          <ThemedText
            type="smallBold"
            style={{ color: verdicts[verdicts.length - 1]?.correct ? OK : KO }}>
            {verdicts[verdicts.length - 1]?.correct
              ? `✓ Bien vu — c'était ${feedback.isPhishing ? 'du phishing' : 'légitime'}.`
              : `✗ Raté — c'était ${feedback.isPhishing ? 'du phishing' : 'légitime'}.`}
          </ThemedText>
          <ThemedText type="smallBold" style={styles.cluesTitle}>
            Indices :
          </ThemedText>
          {feedback.clues.map((clue, i) => (
            <ThemedText key={i} type="small" themeColor="textSecondary" style={styles.clue}>
              • {clue}
            </ThemedText>
          ))}
          <Pressable style={styles.nextButton} onPress={next}>
            <ThemedText type="smallBold" style={styles.nextText}>
              Message suivant ({index + 1}/{phishingMessages.length})
            </ThemedText>
          </Pressable>
        </ThemedView>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  headerTitle: { flex: 1, fontSize: 16, lineHeight: 22 },
  reset: { paddingHorizontal: Spacing.two },
  brief: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.two,
  },
  solvedBanner: { marginHorizontal: Spacing.three, borderRadius: Spacing.two, backgroundColor: OK + '26', padding: Spacing.two },
  solvedText: { color: OK },
  terminalWrap: { flex: 1 },
  goalsBar: {
    padding: Spacing.two,
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    borderRadius: Spacing.two,
  },
  goalDone: { color: OK, marginBottom: 2 },
  goalTodo: { opacity: 0.7, marginBottom: 2 },
  phishingWrap: { flex: 1 },
  phishingContent: { padding: Spacing.three, paddingTop: 0, maxWidth: MaxContentWidth, width: '100%', alignSelf: 'center' },
  mailCard: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  mailSubject: { fontSize: 16, lineHeight: 22 },
  mailLine: {},
  voteRow: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.three },
  voteButton: { flex: 1, borderRadius: Spacing.three, alignItems: 'center', padding: Spacing.three },
  voteOk: { backgroundColor: OK },
  voteKo: { backgroundColor: KO },
  voteTextDark: { color: '#04260a' },
  feedbackCard: { borderRadius: Spacing.three, padding: Spacing.three, marginTop: Spacing.three, gap: Spacing.one / 2 },
  cluesTitle: { marginTop: Spacing.one },
  clue: { marginBottom: 2 },
  nextButton: { marginTop: Spacing.two, backgroundColor: '#58a6ff', borderRadius: Spacing.two, alignItems: 'center', padding: Spacing.two },
  nextText: { color: '#04121f' },
  scoreCard: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  scoreTitle: { fontSize: 18, lineHeight: 24, color: OK },
});
