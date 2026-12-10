import { router } from 'expo-router';
import { CircleArrowLeft, House } from 'lucide-react-native';
import { useFeedback } from '@/audio/FeedbackProvider';
import { AppButton } from '@/components/AppButton';
import { useI18n } from '@/i18n/LanguageProvider';
import { usePreviousIsHome } from '@/lib/backNavigation';
import { haptics } from '@/lib/haptics';
import { colors } from '@/theme';

/** Terugknop onderaan een scherm; valt terug op het doelpad bij een lege geschiedenis. */
export function BackFooter({ to = '/' }: { to?: string }) {
  const { play } = useFeedback();
  const { t } = useI18n();
  const previousIsHome = usePreviousIsHome();
  const goesHome = to === '/' && previousIsHome;

  const goBack = () => {
    haptics.light();
    play('decline');
    if (router.canGoBack()) router.back();
    else router.replace(to as never);
  };

  return (
    <AppButton
      label={goesHome ? t('common.home') : t('common.back')}
      variant="ghost"
      size="lg"
      icon={goesHome ? <House size={18} color={colors.muted} /> : <CircleArrowLeft size={18} color={colors.muted} />}
      onPress={goBack}
      sound={null}
    />
  );
}