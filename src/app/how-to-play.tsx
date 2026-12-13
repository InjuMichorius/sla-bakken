import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { router } from 'expo-router';
import { Check, CircleArrowLeft, CircleArrowRight, House, Maximize2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountButton } from '@/components/AccountButton';
import { AppButton } from '@/components/AppButton';
import { Screen } from '@/components/Screen';
import { useI18n } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { logAnalyticsEvent } from '@/lib/analytics';
import { haptics } from '@/lib/haptics';
import { colors, radius, spacing, fonts } from '@/theme';

type HowToPage = {
  title: TranslationKey;
  subtitle: TranslationKey;
  body: TranslationKey;
  image: ImageSourcePropType;
  aspectRatio: number;
  bare?: boolean;
  rules?: TranslationKey[];
  note?: TranslationKey;
};

const SCREENSHOT_RATIO = 1179 / 2556;
const SQUARE_IMAGE_RATIO = 1;

const PAGES: HowToPage[] = [
  {
    title: 'howto.page1.title',
    subtitle: 'howto.page1.subtitle',
    body: 'howto.page1.body',
    image: require('../../assets/images/team.png'),
    aspectRatio: SCREENSHOT_RATIO,
  },
  {
    title: 'howto.page2.title',
    subtitle: 'howto.page2.subtitle',
    body: 'howto.page2.body',
    image: require('../../assets/images/instellingen.png'),
    aspectRatio: SCREENSHOT_RATIO,
  },
  {
    title: 'howto.page3.title',
    subtitle: 'howto.page3.subtitle',
    body: 'howto.page3.body',
    image: require('../../assets/images/woorden-kiezen.png'),
    aspectRatio: SCREENSHOT_RATIO,
  },
  {
    title: 'howto.page4.title',
    subtitle: 'howto.page4.subtitle',
    body: 'howto.page4.body',
    image: require('../../assets/images/describe.png'),
    aspectRatio: SQUARE_IMAGE_RATIO,
    bare: true,
    rules: ['rounds.describe.rule2', 'rounds.describe.rule3', 'rounds.describe.rule4'],
  },
  {
    title: 'howto.page5.title',
    subtitle: 'howto.page5.subtitle',
    body: 'howto.page5.body',
    image: require('../../assets/images/act-out.png'),
    aspectRatio: SQUARE_IMAGE_RATIO,
    bare: true,
    rules: ['rounds.act.rule2', 'rounds.act.rule3'],
  },
  {
    title: 'howto.page6.title',
    subtitle: 'howto.page6.subtitle',
    body: 'howto.page6.body',
    image: require('../../assets/images/one-word.png'),
    aspectRatio: SQUARE_IMAGE_RATIO,
    bare: true,
    rules: ['rounds.oneword.rule2', 'rounds.oneword.rule3'],
  },
];

export default function HowToPlayScreen() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [pageWidth, setPageWidth] = useState(() => Math.min(windowWidth, 560) - spacing.lg * 2);
  const [zoomed, setZoomed] = useState(false);
  const [translateX] = useState(() => new Animated.Value(0));
  const tracked = useRef(false);
  const page = PAGES[step];
  const isFirst = step === 0;
  const isLast = step === PAGES.length - 1;

  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    logAnalyticsEvent('how_to_play_opened');
  }, []);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const goToStep = (next: number) => {
    setStep(next);
    Animated.timing(translateX, {
      toValue: -next * pageWidth,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const goBack = () => {
    haptics.light();
    if (isFirst) close();
    else goToStep(step - 1);
  };

  const goNext = () => {
    if (isLast) {
      haptics.success();
      close();
      return;
    }
    haptics.light();
    goToStep(step + 1);
  };

  return (
    <Screen
      topBar={
        <>
          <View style={styles.topBarSide} />
          <View style={styles.steps} accessible accessibilityLabel={t('howto.stepOf', { n: step + 1, total: PAGES.length })}>
            {PAGES.map((_, index) => (
              <View key={index} style={styles.stepTrack}>
                <View style={[styles.stepDot, index <= step && styles.stepDotActive]}>
                  {index < step ? (
                    <Check size={13} color="#241A00" strokeWidth={3} />
                  ) : (
                    <Text style={[styles.stepDotText, index === step && styles.stepDotTextActive]}>{index + 1}</Text>
                  )}
                </View>
                {index < PAGES.length - 1 ? <View style={[styles.stepLine, index < step && styles.stepLineActive]} /> : null}
              </View>
            ))}
          </View>
          <AccountButton />
        </>
      }
      footer={
        <View style={styles.footerRow}>
          <AppButton
            label={isFirst ? t('common.home') : t('howto.previous')}
            variant="ghost"
            size="lg"
            onPress={goBack}
            fullWidth={false}
            sound="decline"
            icon={
              isFirst ? (
                <House size={18} color={colors.muted} />
              ) : (
                <CircleArrowLeft size={18} color={colors.muted} />
              )
            }
          />
          <View style={styles.footerGrow}>
            <AppButton
              label={isLast ? t('howto.finish') : t('howto.next')}
              size="lg"
              onPress={goNext}
              icon={isLast ? <Check size={20} color="#241A00" strokeWidth={3} /> : <CircleArrowRight size={18} color="#241A00" />}
            />
          </View>
        </View>
      }
      contentStyle={styles.content}
    >
      <View
        style={styles.clip}
        onLayout={(event) => {
          const width = event.nativeEvent.layout.width;
          if (width > 0 && width !== pageWidth) {
            setPageWidth(width);
            translateX.setValue(-step * width);
          }
        }}
      >
        <Animated.View style={[styles.track, { width: pageWidth * PAGES.length, transform: [{ translateX }] }]}>
          {PAGES.map((item, index) => {
            const isActive = index === step;
            const showImage = Math.abs(index - step) <= 1;
            const header = (
              <View style={styles.pageHeader}>
                <Text style={styles.pageTitle}>{t(item.title)}</Text>
                <Text style={styles.body}>{t(item.body)}</Text>
              </View>
            );

            return (
              <View
                key={item.title}
                style={[styles.page, { width: pageWidth }]}
                accessibilityElementsHidden={!isActive}
                importantForAccessibility={isActive ? 'auto' : 'no-hide-descendants'}
              >
                {item.bare ? null : header}
                <View style={styles.imageSection}>
                  <View style={[styles.imageWrap, item.bare && styles.bareImageWrap]}>
                    {showImage ? (
                      <Image
                        source={item.image}
                        style={[styles.pageImage, item.bare && styles.bareImage, { aspectRatio: item.aspectRatio }]}
                        resizeMode="contain"
                        accessible={isActive}
                        accessibilityRole="image"
                        accessibilityLabel={isActive ? t(item.title) : undefined}
                      />
                    ) : (
                      <View style={[styles.pageImage, item.bare && styles.bareImage, { aspectRatio: item.aspectRatio }]} />
                    )}
                    {item.bare ? null : (
                      <Pressable
                        style={styles.zoomButton}
                        onPress={() => {
                          haptics.light();
                          setZoomed(true);
                        }}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t('howto.zoom')}
                      >
                        <Maximize2 size={18} color={colors.text} strokeWidth={2.4} />
                      </Pressable>
                    )}
                  </View>
                </View>
                {item.bare ? header : null}
                {item.rules ? (
                  <View style={styles.rulesCard}>
                    <Text style={styles.rulesTitle}>{t('howto.remember')}</Text>
                    {item.rules.map((rule) => (
                      <View key={rule} style={styles.ruleRow}>
                        <View style={styles.bullet} />
                        <Text style={styles.ruleText}>{t(rule)}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                {item.note ? (
                  <View style={styles.noteCard}>
                    <View style={styles.noteIcon}>
                      <Check size={16} color={colors.accent} strokeWidth={3} />
                    </View>
                    <Text style={styles.noteText}>{t(item.note)}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </Animated.View>
      </View>

      <Modal visible={zoomed} transparent animationType="fade" onRequestClose={() => setZoomed(false)}>
        <Pressable style={styles.zoomModal} onPress={() => setZoomed(false)}>
          <View style={[styles.zoomHeader, { top: Math.max(insets.top, spacing.md) }]}>
            <View style={styles.zoomHeaderSide} />
            <Text style={styles.zoomLabel}>{t('howto.example')}</Text>
            <Pressable
              style={styles.zoomClose}
              onPress={() => setZoomed(false)}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            >
              <X size={22} color={colors.text} strokeWidth={2.4} />
            </Pressable>
          </View>
          <Pressable style={styles.zoomContent} onPress={(e) => e.stopPropagation()}>
            <Image
              source={page.image}
              style={[styles.zoomImage, { aspectRatio: page.aspectRatio }]}
              resizeMode="contain"
              accessible
              accessibilityRole="image"
              accessibilityLabel={t(page.title)}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'flex-start', gap: spacing.xl },
  clip: { width: '100%', overflow: 'hidden' },
  track: { flexDirection: 'row', alignItems: 'flex-start' },
  page: { gap: spacing.xl },
  topBarSide: { width: 44 },
  steps: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  stepTrack: { flexDirection: 'row', alignItems: 'center' },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  stepDotText: { fontFamily: fonts.body, color: colors.muted, fontSize: 11, fontWeight: '900' },
  stepDotTextActive: { color: '#241A00' },
  stepLine: { width: 10, height: 2, borderRadius: 1, backgroundColor: colors.border },
  stepLineActive: { backgroundColor: colors.accent },

  pageHeader: { gap: spacing.sm },
  imageSection: { alignItems: 'center', marginTop: spacing.sm },
  imageWrap: { width: '100%', alignSelf: 'stretch', position: 'relative' },
  bareImageWrap: { width: '100%', alignSelf: 'center' },
  pageImage: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    maxHeight: 400,
  },
  bareImage: {
    borderRadius: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    maxHeight: 180,
  },
  zoomButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16, 19, 26, 0.72)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  zoomHeader: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  zoomHeaderSide: { width: 44, height: 44 },
  zoomClose: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomContent: { width: '100%', maxWidth: 560, alignItems: 'center', gap: spacing.xs, paddingTop: spacing.xxl },
  zoomLabel: { fontFamily: fonts.body, color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', textAlign: 'center' },

  zoomImage: { width: '100%', maxHeight: '75%', alignSelf: 'center' },
  pageTitle: { fontFamily: fonts.display, color: colors.text, fontSize: 28, fontWeight: '400', letterSpacing: -0.8, lineHeight: 33 },
  body: { fontFamily: fonts.body, color: colors.muted, fontSize: 15, lineHeight: 23 },

  rulesCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  rulesTitle: { fontFamily: fonts.body,
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginTop: 8 },
  ruleText: { fontFamily: fonts.body, flex: 1, color: colors.text, fontSize: 14, lineHeight: 21 },

  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 197, 61, 0.28)',
    padding: spacing.lg,
  },
  noteIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 197, 61, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: { fontFamily: fonts.body, flex: 1, color: colors.text, fontSize: 14, lineHeight: 21, fontWeight: '600' },

  footerRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  footerGrow: { flex: 1 },
});
