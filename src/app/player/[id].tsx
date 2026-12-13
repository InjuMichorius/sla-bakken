import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CalendarDays, Gamepad2, Star, Trophy } from 'lucide-react-native';
import { useAuth } from '@/auth/AuthProvider';
import { Avatar } from '@/components/Avatar';
import { BackFooter } from '@/components/BackFooter';
import { Screen } from '@/components/Screen';
import { useI18n } from '@/i18n/LanguageProvider';
import { getPublicProfile, type PublicProfile } from '@/lib/auth';
import { formatDate } from '@/lib/formatDate';
import { colors, radius, spacing, fonts } from '@/theme';

type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: PublicProfile }
  | { status: 'notfound' }
  | { status: 'error' };

function Loading() {
  const { t } = useI18n();

  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.hint}>{t('profile.loading')}</Text>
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

function ProfileRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLabelWrap}>
        {icon}
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function PlayerProfile({ userId }: { userId: string }) {
  const { t, language } = useI18n();
  const [state, setState] = useState<ProfileState>({ status: 'loading' });

  useEffect(() => {
    let active = true;

    getPublicProfile(userId)
      .then((row) => {
        if (!active) return;
        setState(row ? { status: 'ready', profile: row } : { status: 'notfound' });
      })
      .catch(() => {
        if (active) setState({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  if (state.status === 'loading') return <Loading />;
  if (state.status === 'notfound') return <MessageCard text={t('player.notFound')} />;
  if (state.status === 'error') return <MessageCard text={t('player.error')} error />;

  const profile = state.profile;
  const firstLogin = formatDate(profile.first_login, language);

  return (
    <>
      <View style={styles.hero}>
        <Avatar name={profile.name} color={colors.accent} size={76} />
        <Text style={styles.name}>{profile.name}</Text>
        <View style={styles.pointsPill}>
          <Star size={15} color={colors.accent} fill={colors.accent} />
          <Text style={styles.pointsText}>{t('settings.accountPoints', { n: profile.points })}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <ProfileRow
          icon={<Star size={16} color={colors.muted} />}
          label={t('profile.points')}
          value={String(profile.points)}
        />
        <View style={styles.divider} />
        <ProfileRow
          icon={<Trophy size={16} color={colors.muted} />}
          label={t('profile.rank')}
          value={`#${profile.rank}`}
        />
        <View style={styles.divider} />
        <ProfileRow
          icon={<Gamepad2 size={16} color={colors.muted} />}
          label={t('profile.gamesPlayed')}
          value={String(profile.games_played)}
        />
        <View style={styles.divider} />
        <ProfileRow
          icon={<CalendarDays size={16} color={colors.muted} />}
          label={t('profile.firstLogin')}
          value={firstLogin ?? t('common.unknown')}
        />
      </View>
    </>
  );
}

export default function PlayerScreen() {
  const { t } = useI18n();
  const { isConfigured, isLoading, session } = useAuth();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = params.id;
  const userId = Array.isArray(rawId) ? rawId[0] : rawId;

  return (
    <Screen
      topBar={
        <>
          <View style={styles.topBarSide} />
          <Text style={styles.headerTitle}>{t('profile.title')}</Text>
          <View style={styles.topBarSide} />
        </>
      }
      footer={<BackFooter />}
      contentStyle={styles.content}
    >
      {!isConfigured ? (
        <MessageCard text={t('profile.notConfigured')} />
      ) : isLoading ? (
        <Loading />
      ) : !session ? (
        <MessageCard text={t('profile.notSignedIn')} />
      ) : !userId ? (
        <MessageCard text={t('player.notFound')} />
      ) : (
        <PlayerProfile key={userId} userId={userId} />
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
  loading: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  name: { fontFamily: fonts.display, color: colors.text, fontSize: 24, fontWeight: '400', textAlign: 'center' },
  pointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  pointsText: { fontFamily: fonts.body, color: colors.accent, fontSize: 13, fontWeight: '800' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  messageRow: { paddingVertical: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  rowLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowLabel: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, fontWeight: '700' },
  rowValue: { fontFamily: fonts.body, color: colors.text, fontSize: 15, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: colors.border },
  hint: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  error: { fontFamily: fonts.body, color: colors.danger, fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
