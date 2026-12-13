import { router } from 'expo-router';
import { CircleArrowLeft, House, Joystick } from 'lucide-react-native';
import { useFeedback } from '@/audio/FeedbackProvider';
import { AppButton } from '@/components/AppButton';
import { useGameContext } from '@/game/GameProvider';
import { useI18n } from '@/i18n/LanguageProvider';
import { usePreviousIsHome } from '@/lib/backNavigation';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

/** Terugknop onderaan een scherm; valt terug op het doelpad bij een lege geschiedenis. */
export function BackFooter({ to = '/' }: { to?: string }) {
  const { play } = useFeedback();
  const { t } = useI18n();
  const { state } = useGameContext();
  const previousIsHome = usePreviousIsHome();
  const inGame = state.phase !== 'setup' && state.phase !== 'menu';
  const goesHome = !inGame && to === '/' && previousIsHome;

  const goBack = () => {
    haptics.light();
    play('decline');
    if (router.canGoBack()) router.back();
    else router.replace(to as never);
  };

  const label = inGame ? t('common.continuePlaying') : goesHome ? t('common.home') : t('common.back');
  const icon = inGame ? (
    <Joystick size={18} color={colors.muted} />
  ) : goesHome ? (
    <House size={18} color={colors.muted} />
  ) : (
    <CircleArrowLeft size={18} color={colors.muted} />
  );

  return (
    <AppButton
      label={label}
      variant="ghost"
      size="lg"
      icon={icon}
      onPress={goBack}
      sound={null}
    />
  );
}