import { Stack } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { courses } from '@/data/courses';
import { exercises } from '@/data/exercises';
import { useProgress } from '@/store/progress';

const BADGES = [
  { id: 'curieux', label: 'Curieux', need: 1, how: 'Terminer 1 cours' },
  { id: 'bricoleur', label: 'Bricoleur du web', need: 2, how: 'Terminer 2 cours' },
  { id: 'apprenti', label: 'Apprenti pentester', need: 3, how: 'Terminer 3 cours' },
  { id: 'intronise', label: 'Intronisé', need: 6, how: 'Terminer les 6 cours' },
  { id: 'flag', label: 'Chasseur de flags', need: 3, how: 'Résoudre 3 exercices' },
  { id: 'ops', label: 'Opérateur complet', need: 6, how: 'Résoudre les 6 exercices' },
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
                {coursesRead.length} / {courses.length}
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
                badge.id === 'flag' || badge.id === 'ops'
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
            {courses.map((course) => {
              const read = coursesRead.includes(course.id);
              const solved = exercisesSolved.includes(course.exerciseId);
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
