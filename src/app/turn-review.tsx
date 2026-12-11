import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ClipboardCheck, Trash2 } from 'lucide-react-native';
import { AppButton } from '@/components/AppButton';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { GameMenu } from '@/components/GameMenu';
import { Screen } from '@/components/Screen';
import { TeamScoreboard } from '@/components/TeamScoreboard';
import { useGameContext } from '@/game/GameProvider';
import type { AcceptedGuess } from '@/game/types';
import { useI18n } from '@/i18n/LanguageProvider';
import { haptics } from '@/lib/haptics';
import { colors, radius, spacing, fonts } from '@/theme';

export default function TurnReviewScreen() {
  const { state, rejectGuess, continueTurn } = useGameContext();
  const { t } = useI18n();
  const [rejected, setRejected] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState<AcceptedGuess | null>(null);

  // Beurt is bij review al afgesloten (turnsThisRound is opgehoogd).
  // Vastleggen bij openen, zodat afkeuren de lijst niet van beurt laat verspringen.
  const [reviewTurn] = useState(() => Math.max(0, state.turnsThisRound - 1));
  const guesses = state.acceptedGuesses
    .filter((guess) => guess.round === state.currentRound && guess.turn === reviewTurn)
    .slice()
    .reverse();
  const approvedCount = guesses.filter((guess) => !rejected[guess.id]).length;

  const confirmReject = () => {
    if (!pending) return;
    haptics.warning();
    setRejected((current) => ({ ...current, [pending.id]: true }));
    rejectGuess(pending.id);
    setPending(null);
  };

  const proceed = () => {
    haptics.medium();
    continueTurn();
  };

  return (
    <Screen
      topBar={
        <>
          <TeamScoreboard />
          <GameMenu />
        </>
      }
      footer={<AppButton label={t('turnReview.continue', { n: approvedCount })} size="xl" onPress={proceed} />}
      contentStyle={styles.content}
    >
      <View style={styles.header}>
        <View style={styles.icon}>
          <ClipboardCheck size={30} color={colors.accent} />
        </View>
        <Text style={styles.title}>{t('turnReview.title')}</Text>
        <Text style={styles.subtitle}>{t('turnReview.subtitle')}</Text>
      </View>

      {guesses.length > 0 ? (
        <View style={styles.list}>
          {guesses.map((guess) => {
            const isRejected = !!rejected[guess.id];
            if (isRejected) return null;
            return (
              <View key={guess.id} style={styles.row}>
                <Text style={styles.word} numberOfLines={2}>
                  {guess.word}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('wordReview.rejectLabel', { word: guess.word })}
                  onPress={() => {
                    haptics.light();
                    setPending(guess);
                  }}
                  style={({ pressed }) => [styles.rejectButton, pressed && styles.pressed]}
                >
                  <Trash2 size={18} color={colors.danger} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t('turnReview.empty')}</Text>
        </View>
      )}

      <ConfirmDialog
        visible={pending !== null}
        title={t('wordReview.confirmTitle')}
        message={pending ? t('turnReview.rejectMessage', { word: pending.word }) : ''}
        confirmLabel={t('wordReview.confirm')}
        destructive
        onConfirm={confirmReject}
        onCancel={() => setPending(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start' },
  header: { alignItems: 'center', gap: spacing.sm },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 197, 61, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: { fontFamily: fonts.display, color: colors.text, fontSize: 30, fontWeight: '400', letterSpacing: -0.8, textAlign: 'center' },
  subtitle: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  word: { fontFamily: fonts.display, color: colors.success, fontSize: 20, fontWeight: '400', flex: 1 },
  rejectButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  emptyText: { fontFamily: fonts.body, color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
