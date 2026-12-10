import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Play, Volume2, VolumeX } from 'lucide-react-native';
import { useFeedback } from '@/audio/FeedbackProvider';
import { SOUNDS } from '@/audio/sounds';
import { useAuth } from '@/auth/AuthProvider';

import { AccountButton } from '@/components/AccountButton';
import { AppleSignInButton } from '@/components/AppleSignInButton';
import { AppButton } from '@/components/AppButton';
import { AuthDivider } from '@/components/AuthDivider';
import { BackFooter } from '@/components/BackFooter';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmailAuthForm } from '@/components/EmailAuthForm';
import { Screen } from '@/components/Screen';
import { useI18n } from '@/i18n/LanguageProvider';
import { LANGUAGE_OPTIONS } from '@/i18n/languages';
import { haptics } from '@/lib/haptics';
import { hasConfirmedProfileName } from '@/lib/profileName';
import {
  isAnalyticsEnabled,
  logAnalyticsEvent,
  sendAnalyticsTestCrash,
  sendAnalyticsTestEvent,
  sendAnalyticsTestNonFatal,
} from '@/lib/analytics';
import { colors, radius, spacing, fonts } from '@/theme';

const VOLUME_STEPS = [25, 50, 75, 100];
const isDev = process.env.NODE_ENV !== 'production';

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const { settings, setSoundEnabled, setVolume, toggleMuted, setHaptics, preview } = useFeedback();
  const {
    isConfigured: authConfigured,
    isLoading: authLoading,
    session,
    profile,
    error: authError,
    signOut,
    deleteAccount,
    clearError,
  } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deletingRef = useRef(false);
  const confirmedName = hasConfirmedProfileName(session?.user ?? null) ? profile?.name?.trim() : null;
  const displayName = confirmedName || t('common.unknown');

  const handleDeleteAccount = async () => {
    if (deletingRef.current) return;

    deletingRef.current = true;
    setIsDeleting(true);
    await deleteAccount();
    deletingRef.current = false;
    setIsDeleting(false);
    setConfirmDelete(false);
  };

  return (
    <Screen
      topBar={
        <>
          <View style={styles.topBarSide} />
          <Text style={styles.headerTitle}>{t('settings.title')}</Text>
          <AccountButton />
        </>
      }
      footer={<BackFooter />}
      contentStyle={styles.content}
    >
      <Text style={styles.section}>{t('settings.soundsSection')}</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>{t('settings.soundsOn')}</Text>
            <Text style={styles.rowHint}>{t('settings.soundsOnHint')}</Text>
          </View>
          <Switch
            value={settings.soundEnabled}
            onValueChange={(value) => {
              haptics.light();
              setSoundEnabled(value);
              logAnalyticsEvent('settings_changed', { setting: 'sound_enabled', enabled: value });
            }}
            trackColor={{ false: colors.border, true: colors.accent }}
            ios_backgroundColor={colors.surfaceAlt}
            accessibilityLabel={t('settings.soundsOn')}
          />
        </View>

        <View style={[styles.row, !settings.soundEnabled && styles.rowDimmed]}>
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>{t('settings.volume')}</Text>
            <Text style={styles.rowHint}>{t('settings.volumeHint')}</Text>
          </View>
          <View style={styles.chips}>
            {VOLUME_STEPS.map((step) => {
              const active = Math.round(settings.volume * 100) === step;
              return (
                <Pressable
                  key={step}
                  disabled={!settings.soundEnabled}
                  onPress={() => {
                    haptics.light();
                    setVolume(step / 100);
                    logAnalyticsEvent('settings_changed', { setting: 'volume', volume: step / 100 });
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: !settings.soundEnabled }}
                  style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{step}%</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.divider} />

        {SOUNDS.map((sound, index) => {
          const muted = !!settings.muted[sound.key];
          const label = t(sound.label);
          return (
            <View key={sound.key} style={[styles.soundRow, index > 0 && styles.soundRowBorder]}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.rowHint}>{t(sound.hint)}</Text>
              </View>
              <Pressable
                onPress={() => preview(sound.key)}
                accessibilityRole="button"
                accessibilityLabel={t('settings.playLabel', { label })}
                style={({ pressed }) => [styles.iconButton, styles.previewButton, pressed && styles.pressed]}
              >
                <Play size={16} color="#241A00" fill="#241A00" />
              </Pressable>
              <Pressable
                onPress={() => {
                  haptics.light();
                  toggleMuted(sound.key);
                  logAnalyticsEvent('settings_changed', { setting: 'sound_muted', sound: sound.key, muted: !muted });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: !muted }}
                accessibilityLabel={t(muted ? 'settings.soundEnable' : 'settings.soundDisable', { label })}
                style={({ pressed }) => [
                  styles.iconButton,
                  styles.muteButton,
                  muted && styles.muteButtonActive,
                  pressed && styles.pressed,
                ]}
              >
                {muted ? <VolumeX size={18} color={colors.danger} /> : <Volume2 size={18} color={colors.text} />}
              </Pressable>
            </View>
          );
        })}
      </View>

      <Text style={styles.section}>{t('settings.hapticsSection')}</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>{t('settings.hapticsOn')}</Text>
            <Text style={styles.rowHint}>{t('settings.hapticsOnHint')}</Text>
          </View>
          <Switch
            value={settings.hapticsEnabled}
            onValueChange={(value) => {
              setHaptics(value);
              logAnalyticsEvent('settings_changed', { setting: 'haptics_enabled', enabled: value });
            }}
            trackColor={{ false: colors.border, true: colors.accent }}
            ios_backgroundColor={colors.surfaceAlt}
            accessibilityLabel={t('settings.hapticsOn')}
          />
        </View>
      </View>

      {authConfigured ? (
        <>
          <Text style={styles.section}>{t('settings.accountSection')}</Text>
          <View style={styles.card}>
            {authLoading ? (
              <View style={styles.accountLoading}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : session ? (
              <>
                <View style={styles.row}>
                  <View style={styles.rowText}>
                    <Text style={styles.rowLabel}>{displayName}</Text>
                    <Text style={styles.rowHint}>{t('settings.accountPoints', { n: profile?.points ?? 0 })}</Text>
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.accountActions}>
                  <AppButton
                    label={t('settings.signOut')}
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => {
                      void signOut();
                    }}
                  />
                  <AppButton
                    label={t('settings.deleteAccount')}
                    size="sm"
                    variant="dangerOutline"
                    fullWidth={false}
                    onPress={() => {
                      clearError();
                      setConfirmDelete(true);
                    }}
                  />
                </View>
                {authError ? <Text style={styles.accountError}>{authError}</Text> : null}
              </>
            ) : (
              <View style={styles.accountSignIn}>
                <View style={styles.rowText}>
                  <Text style={styles.rowLabel}>{t('settings.signInTitle')}</Text>
                  <Text style={styles.rowHint}>{t('settings.signInHint')}</Text>
                </View>
                <AppleSignInButton />
                <AuthDivider />
                <EmailAuthForm />
              </View>
            )}
          </View>
        </>
      ) : null}

      {isDev ? (
        <>
          <Text style={styles.section}>{t('settings.debugSection')}</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{t('settings.debugActive')}</Text>
                <Text style={styles.rowHint}>
                  {isAnalyticsEnabled()
                    ? t('settings.debugActiveYes')
                    : t('settings.debugActiveNo')}
                </Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.debugRow}>
              <Pressable
                onPress={sendAnalyticsTestEvent}
                accessibilityRole="button"
                style={({ pressed }) => [styles.debugButton, pressed && styles.pressed]}
              >
                <Text style={styles.debugButtonText}>{t('settings.debugTestEvent')}</Text>
              </Pressable>
              <Pressable
                onPress={sendAnalyticsTestNonFatal}
                accessibilityRole="button"
                style={({ pressed }) => [styles.debugButton, pressed && styles.pressed]}
              >
                <Text style={styles.debugButtonText}>{t('settings.debugTestNonFatal')}</Text>
              </Pressable>
              <Pressable
                onPress={sendAnalyticsTestCrash}
                accessibilityRole="button"
                style={({ pressed }) => [styles.debugButton, styles.debugButtonDanger, pressed && styles.pressed]}
              >
                <Text style={styles.debugButtonDangerText}>{t('settings.debugForceCrash')}</Text>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}

      <ConfirmDialog
        visible={confirmDelete}
        title={t('settings.deleteAccountTitle')}
        message={t('settings.deleteAccountMessage')}
        confirmLabel={isDeleting ? t('settings.deleting') : t('settings.deleteAccount')}
        destructive
        onConfirm={() => {
          void handleDeleteAccount();
        }}
        onCancel={() => {
          if (!isDeleting) setConfirmDelete(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start' },
  headerTitle: { fontFamily: fonts.body, flex: 1, textAlign: 'center', color: colors.text, fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
  topBarSide: { width: 44 },
  section: { fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowDimmed: { opacity: 0.5 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.body, color: colors.text, fontSize: 16, fontWeight: '800' },
  rowHint: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, lineHeight: 18 },
  accountLoading: { alignItems: 'center', paddingVertical: spacing.xl },
  accountSignIn: { gap: spacing.md, paddingVertical: spacing.md },
  accountActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingVertical: spacing.md },
  accountError: { fontFamily: fonts.body, color: colors.danger, fontSize: 13, lineHeight: 18, paddingBottom: spacing.md },
  chips: { flexDirection: 'row', gap: spacing.xs },
  languageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingBottom: spacing.md },
  languageChip: { paddingHorizontal: spacing.md },
  chip: {
    minWidth: 52,
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    ...Platform.select({
      web: { cursor: 'pointer' as const },
      default: {},
    }),
  },
  chipActive: { borderColor: colors.accent, backgroundColor: colors.accent },
  chipText: { fontFamily: fonts.body, color: colors.text, fontSize: 13, fontWeight: '800' },
  chipTextActive: { color: '#241A00' },
  divider: { height: 1, backgroundColor: colors.border },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  soundRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { cursor: 'pointer' as const },
      default: {},
    }),
  },
  previewButton: { backgroundColor: colors.accent },
  muteButton: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  muteButtonActive: { borderColor: 'rgba(248, 113, 113, 0.5)', backgroundColor: colors.dangerSoft },
  pressed: { opacity: 0.7 },
  debugRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingVertical: spacing.md },
  debugButton: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { cursor: 'pointer' as const },
      default: {},
    }),
  },
  debugButtonText: { fontFamily: fonts.body, color: colors.text, fontSize: 13, fontWeight: '800' },
  debugButtonDanger: { borderColor: 'rgba(248, 113, 113, 0.5)', backgroundColor: colors.dangerSoft },
  debugButtonDangerText: { fontFamily: fonts.body, color: colors.danger, fontSize: 13, fontWeight: '800' },
});
