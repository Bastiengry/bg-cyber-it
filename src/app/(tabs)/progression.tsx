import { Stack } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { allCourses } from '@/data/courses';
import { exercises } from '@/data/exercises';
import { useProgress } from '@/store/progress';

const half = Math.ceil(allCourses.length / 2);

const BADGES = [
  { id: 'curieux', label: 'Curieux', need: 1, kind: 'cours' as const, how: 'Terminer 1 cours' },
  { id: 'bricoleur', label: 'Bricoleur du web', need: 2, kind: 'cours' as const, how: 'Terminer 2 cours' },
  { id: 'apprenti', label: 'Apprenti pentester', need: half, kind: 'cours' as const, how: `Terminer ${half} cours` },
  { id: 'intronise', label: 'Intronisé', need: allCourses.length, kind: 'cours' as const, how: `Terminer les ${allCourses.length} cours` },
  { id: 'flag', label: 'Chasseur de flags', need: Math.ceil(exercises.length / 2), kind: 'exercice' as const, how: `Résoudre ${Math.ceil(exercises.length / 2)} exercices` },
  { id: 'ops', label: 'Opérateur complet', need: exercises.length, kind: 'exercice' as const, how: `Résoudre les ${exercises.length} exercices` },
];

export default function ProgressScreen() {
  const { coursesRead, exercisesSolved, reset, ready } = useProgress();

  const level = Math.min(
    5,
    Math.floor((coursesRead.length * 2 + exercisesSolved.length * 3) / 4) + 1,
  );

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ThemedText type="subtitle">Progression</ThemedText>

          <ThemedView type="backgroundElement" style={styles.statsCard}>
            <ThemedView type="backgroundElement" style={styles.statRow}>
              <ThemedText type="small" themeColor="textSecondary">
                Cours terminés
              </ThemedText>
              <ThemedText type="smallBold">
                {coursesRead.length} / {allCourses.length}
              </ThemedText>
            </ThemedView>
            <ThemedView type="backgroundElement" style={styles.statRow}>
              <ThemedText type="small" themeColor="textSecondary">
                Exercices résolus
              </ThemedText>
              <ThemedText type="smallBold">
                {exercisesSolved.length} / {exercises.length}
              </ThemedText>
            </ThemedView>
            <ThemedView type="backgroundElement" style={styles.statRow}>
              <ThemedText type="small" themeColor="textSecondary">
                Niveau
              </ThemedText>
              <ThemedText type="smallBold">Nv. {level}</ThemedText>
            </ThemedView>
          </ThemedView>

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            Badges
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.badgeCard}>
            {BADGES.map((badge) => {
              const owned =
                badge.kind === 'exercice'
                  ? exercisesSolved.length >= badge.need
                  : coursesRead.length >= badge.need;
              return (
                <ThemedView key={badge.id} type="backgroundElement" style={styles.badgeRow}>
                  <ThemedText type="smallBold" style={owned ? styles.owned : styles.locked}>
                    {owned ? '🏅' : '▫'} {badge.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {badge.how}
                  </ThemedText>
                </ThemedView>
              );
            })}
          </ThemedView>

          <ThemedText type="smallBold" style={styles.sectionTitle}>
            Détail par cours
          </ThemedText>
          <ThemedView type="backgroundElement" style={styles.badgeCard}>
            {allCourses.map((course) => {
              const read = coursesRead.includes(course.id);
              const solved = course.exerciseId ? exercisesSolved.includes(course.exerciseId) : false;
              return (
                <ThemedView key={course.id} type="backgroundElement" style={styles.badgeRow}>
                  <ThemedText type="small">
                    {course.emoji} {course.title}
                  </ThemedText>
                  <ThemedText type="small" style={read ? styles.done : styles.todo}>
                    {read ? (solved ? 'Cours + exercice ✓' : 'Cours lu ✓') : solved ? 'Exercice ✓' : '—'}
                  </ThemedText>
                </ThemedView>
              );
            })}
          </ThemedView>

          <Pressable
            onPress={() =>
              Alert.alert('Réinitialiser', 'Effacer toute votre progression ?', [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Effacer', style: 'destructive', onPress: reset },
              ])
            }
            style={({ pressed }) => [styles.reset, pressed && { opacity: 0.6 }]}>
            <ThemedText type="small" style={styles.resetText}>
              Réinitialiser la progression
            </ThemedText>
          </Pressable>

          <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
            {ready ? 'Progression sauvegardée sur cet appareil.' : 'Chargement…'}
          </ThemedText>
          <ThemedView style={{ height: BottomTabInset + Spacing.five }} type="background" />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: {
    padding: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  statsCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    marginTop: Spacing.three,
    gap: Spacing.two,
  },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionTitle: { marginTop: Spacing.four, marginBottom: Spacing.two },
  badgeCard: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  badgeRow: { gap: 1 },
  owned: { color: '#56d364' },
  locked: { opacity: 0.6 },
  done: { color: '#56d364' },
  todo: { opacity: 0.5 },
  reset: { marginTop: Spacing.four, alignItems: 'center', padding: Spacing.three },
  resetText: { color: '#ff6b6b' },
  note: { textAlign: 'center', marginTop: Spacing.two },
});
