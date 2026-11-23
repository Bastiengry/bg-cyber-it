import { Link, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { exercises } from '@/data/exercises';
import { getCourse } from '@/data/courses';
import { useProgress } from '@/store/progress';

export default function ExercisesScreen() {
  const { exercisesSolved } = useProgress();

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ThemedText type="subtitle">Exercices</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.tagline}>
            Environnements simulés : un terminal, des objectifs, un drapeau à
            capturer. Tout tourne hors ligne, aucun vrai serveur n’est contacté.
          </ThemedText>

          {exercises.map((exercise) => {
            const course = getCourse(exercise.courseId);
            const solved = exercisesSolved.includes(exercise.id);
            return (
              <Link key={exercise.id} href={`/exercice/${exercise.id}`} asChild>
                <Pressable
                  disabled={false}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
                  <ThemedView type="backgroundElement" style={styles.cardInner}>
                    <ThemedText style={styles.emoji}>{exercise.emoji}</ThemedText>
                    <ThemedView style={styles.cardBody} type="backgroundElement">
                      <ThemedText type="smallBold" style={styles.cardTitle}>
                        {exercise.title}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {exercise.brief}
                      </ThemedText>
                      <ThemedView type="backgroundElement" style={styles.cardFooter}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {course ? course.title : ''} · {exercise.level}
                        </ThemedText>
                        {solved && (
                          <ThemedText type="smallBold" style={styles.done}>
                            ✓ Résolu
                          </ThemedText>
                        )}
                      </ThemedView>
                    </ThemedView>
                  </ThemedView>
                </Pressable>
              </Link>
            );
          })}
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
  tagline: { marginTop: Spacing.one, marginBottom: Spacing.four },
  card: { marginBottom: Spacing.three, borderRadius: Spacing.three, overflow: 'hidden' },
  pressed: { opacity: 0.7 },
  cardInner: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  emoji: { fontSize: 26, lineHeight: 32 },
  cardBody: { gap: Spacing.one },
  cardTitle: { fontSize: 16, lineHeight: 22 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.one },
  done: { color: '#56d364' },
});
