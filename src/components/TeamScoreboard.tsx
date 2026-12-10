import { StyleSheet, Text, View } from 'react-native';
import { useGameContext } from '@/game/GameProvider';
import { useI18n } from '@/i18n/LanguageProvider';
import { spacing, fonts } from '@/theme';

/**
 * Live score for every team, pinned to the top-right of a screen. Sits on every
 * screen after setup so the standing is never more than a glance away, and reads
 * the same everywhere because it derives the colours from the team index.
 */
export function TeamScoreboard() {
  const { state, teams } = useGameContext();
  const { t } = useI18n();
  const { scores } = state;

  if (teams.length === 0) return null;

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('scoreboard.standing', {
        list: teams
          .map((team) => t('scoreboard.points', { name: team.name, n: scores[team.id] ?? 0 }))
          .join(', '),
      })}
    >
      {teams.map((team) => (
        <View key={team.id} style={styles.entry}>
          <View style={[styles.dot, { backgroundColor: team.color }]} />
          <Text style={[styles.score, { color: team.color }]}>{scores[team.id] ?? 0}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Sits at the start of Screen's topBar row; the game menu pins itself to the end. */
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  score: { fontFamily: fonts.body, fontSize: 15, fontWeight: '900', letterSpacing: -0.2, fontVariant: ['tabular-nums'] },
});
