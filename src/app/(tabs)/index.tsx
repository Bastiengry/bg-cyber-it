import { Link, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExportRow } from '@/components/export-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { allCourses } from '@/data/courses';
import { useProgress } from '@/store/progress';

const LEVEL_COLORS: Record<string, string> = {
  'Débutant': '#56d364',
  'Intermédiaire': '#f0b429',
  'Avancé': '#ff6b6b',
};

export default function CoursesScreen() {
  const { coursesRead } = useProgress();

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <ThemedText type="subtitle">BG Cyber IT</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.tagline}>
            Entraînez-vous aux failles web qui ont marqué l’histoire :
            des cours réalistes, des exercices jouables inspirés d’incidents réels.
          </ThemedText>

          <ExportRow courses={allCourses} variant="collection" />

          {allCourses.map((course) => {
            const read = coursesRead.includes(course.id);
            return (
              <Link key={course.id} href={`/cours/${course.id}`} asChild>
                <Pressable style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
                  <ThemedView type="backgroundElement" style={styles.cardInner}>
                    <ThemedText style={styles.emoji}>{course.emoji}</ThemedText>
                    <ThemedView style={styles.cardBody} type="backgroundElement">
                      <ThemedView type="backgroundElement" style={styles.cardHeader}>
                        <ThemedText type="smallBold" style={styles.cardTitle}>
                          {course.title}
                        </ThemedText>
                        <ThemedView
                          style={[styles.levelChip, { backgroundColor: LEVEL_COLORS[course.level] + '26' }]}
                          type="backgroundElement">
                          <ThemedText type="smallBold" style={{ color: LEVEL_COLORS[course.level], fontSize: 11 }}>
                            {course.level}
                          </ThemedText>
                        </ThemedView>
                      </ThemedView>
                      <ThemedText type="small" themeColor="textSecondary">
                        {course.summary}
                      </ThemedText>
                      <ThemedView type="backgroundElement" style={styles.cardFooter}>
                        <ThemedText type="small" themeColor="textSecondary">
                          {course.duration}
                        </ThemedText>
                        {read && (
                          <ThemedText type="smallBold" style={styles.done}>
                            ✓ Cours lu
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
    flexDirection: 'row',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  emoji: { fontSize: 28, lineHeight: 34 },
  cardBody: { flex: 1, gap: Spacing.one / 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { flex: 1, marginRight: Spacing.two, fontSize: 16, lineHeight: 22 },
  levelChip: { borderRadius: 99, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.one },
  done: { color: '#56d364' },
});
