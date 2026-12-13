import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/auth/AuthProvider';
import { Avatar } from '@/components/Avatar';
import { BackFooter } from '@/components/BackFooter';
import { Screen } from '@/components/Screen';
import { useI18n } from '@/i18n/LanguageProvider';
import { getLeaderboard, type LeaderboardEntry } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { colors, radius, spacing, fonts } from '@/theme';

function Loading() {
  const { t } = useI18n();

  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.hint}>{t('leaderboard.loading')}</Text>
    </View>
  );
}

function MessageCard({ text, error }: { text: string; error?: boolean }) {
  return (
    <View style={styles.card}>
      <View style={styles.messageRow}>
        <Text style={error ? styles.error : styles.hint}>{text}</Text>
      </View>
    </View>
  );
}

function LeaderboardRow({
  entry,
  position,
  highlight,
  first,
  onPress,
}: {
  entry: LeaderboardEntry;
  position: number;
  highlight: boolean;
  first: boolean;
  onPress: () => void;
}) {
  const { t } = useI18n();
  const medal = position >= 0 && position < 3;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('profile.viewProfile')}: ${entry.name}`}
      style={({ pressed }) => [
        styles.row,
        !first && styles.rowBorder,
        highlight && styles.rowMe,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.badge, medal && styles.badgeTop, highlight && styles.badgeMe]}>
        <Text style={[styles.badgeText, medal && styles.badgeTextTop]}>{entry.rank}</Text>
      </View>
      <Avatar name={entry.name} color={highlight ? colors.success : medal ? colors.accent : colors.muted} size={38} />
      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {entry.name}
          </Text>
          {highlight ? <Text style={styles.you}>{t('leaderboard.you')}</Text> : null}
        </View>
        <Text style={styles.points}>{t('profile.friendPoints', { n: entry.points })}</Text>
      </View>
    </Pressable>
  );
}

function LeaderboardContent({ userId }: { userId: string }) {
  const { t } = useI18n();
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    getLeaderboard(10)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  if (failed) return <MessageCard text={t('leaderboard.error')} error />;
  if (!entries) return <Loading />;
  if (entries.length === 0) return <MessageCard text={t('leaderboard.empty')} />;

  const top = entries.slice(0, 10);
  const me = entries.find((entry) => entry.id === userId) ?? null;
  const meOutside = me && !top.some((entry) => entry.id === me.id) ? me : null;

  const openProfile = (id: string) => {
    haptics.light();
    router.push(`/player/${id}` as never);
  };

  return (
    <>
      <View style={styles.card}>
        {top.map((entry, index) => (
          <LeaderboardRow
            key={entry.id}
            entry={entry}
            position={index}
            highlight={entry.id === userId}
            first={index === 0}
            onPress={() => openProfile(entry.id)}
          />
        ))}
      </View>
      {meOutside ? (
        <View style={styles.meSection}>
          <Text style={styles.sectionLabel}>{t('leaderboard.yourPosition')}</Text>
          <View style={styles.card}>
            <LeaderboardRow
              entry={meOutside}
              position={-1}
              highlight
              first
              onPress={() => openProfile(meOutside.id)}
            />
          </View>
        </View>
      ) : null}
    </>
  );
}

export default function LeaderboardScreen() {
  const { t } = useI18n();
  const { isConfigured, isLoading, session } = useAuth();
  const userId = session?.user.id ?? null;

  return (
    <Screen
      topBar={
        <>
          <View style={styles.topBarSide} />
          <Text style={styles.headerTitle}>{t('leaderboard.title')}</Text>
          <View style={styles.topBarSide} />
        </>
      }
      footer={<BackFooter />}
      contentStyle={styles.content}
    >
      <Text style={styles.subtitle}>{t('leaderboard.subtitle')}</Text>
      {!isConfigured ? (
        <MessageCard text={t('profile.notConfigured')} />
      ) : isLoading ? (
        <Loading />
      ) : !userId ? (
        <MessageCard text={t('profile.notSignedIn')} />
      ) : (
        <LeaderboardContent key={userId} userId={userId} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start' },
  headerTitle: {
    fontFamily: fonts.body,
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  topBarSide: { width: 44 },
  subtitle: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    overflow: 'hidden',
  },
  messageRow: { paddingVertical: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  pressed: { opacity: 0.75 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowMe: {
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.successSoft,
  },
  badge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  badgeTop: { backgroundColor: colors.accentSoft },
  badgeMe: { backgroundColor: colors.successSoft },
  badgeText: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, fontWeight: '900' },
  badgeTextTop: { color: colors.accent },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontFamily: fonts.body, color: colors.text, fontSize: 15, fontWeight: '800', flexShrink: 1 },
  you: {
    fontFamily: fonts.body,
    color: colors.success,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  points: { fontFamily: fonts.body, color: colors.muted, fontSize: 12, fontWeight: '700' },
  meSection: { gap: spacing.sm },
  sectionLabel: {
    fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  loading: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  hint: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { fontFamily: fonts.body, color: colors.danger, fontSize: 13, lineHeight: 18 },
});
