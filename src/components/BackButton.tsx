import { Platform, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { CircleArrowLeft, House, Joystick } from 'lucide-react-native';
import { useFeedback } from '@/audio/FeedbackProvider';
import { useGameContext } from '@/game/GameProvider';
import { useI18n } from '@/i18n/LanguageProvider';
import { usePreviousIsHome } from '@/lib/backNavigation';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

/** Terugknop voor menu-achtige schermen; valt terug op het hoofdmenu bij een lege geschiedenis. */
export function BackButton({ to = '/', label }: { to?: string; label?: string }) {
  const { play } = useFeedback();
  const { t } = useI18n();
  const { state } = useGameContext();
  const previousIsHome = usePreviousIsHome();
  const inGame = state.phase !== 'setup' && state.phase !== 'menu';
  const goesHome = !inGame && to === '/' && previousIsHome;
  const a11yLabel = label ?? (inGame ? t('common.continuePlaying') : goesHome ? t('common.home') : t('common.back'));

  const goBack = () => {
    haptics.light();
    play('decline');
    if (router.canGoBack()) router.back();
    else router.replace(to as never);
  };

  const icon = inGame ? (
    <Joystick size={24} color={colors.text} />
  ) : goesHome ? (
    <House size={24} color={colors.text} />
  ) : (
    <CircleArrowLeft size={24} color={colors.text} />
  );

  return (
    <Pressable
      onPress={goBack}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { cursor: 'pointer' as const },
      default: {},
    }),
  },
  pressed: { opacity: 0.7 },
});
