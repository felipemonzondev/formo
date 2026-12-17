
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';

const ONBOARDING_STORAGE_KEY = '@formo/onboarding-completed';

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  illustration: 'discover' | 'connect' | 'grow';
};

const slides: Slide[] = [
  {
    id: 'discover',
    eyebrow: 'DESCUBRÍ',
    title: 'Todo lo que buscás, cerca tuyo.',
    description:
      'Encontrá servicios y profesionales de Formosa en un solo lugar.',
    illustration: 'discover',
  },
  {
    id: 'connect',
    eyebrow: 'CONECTÁ',
    title: 'Las personas correctas, a un mensaje.',
    description:
      'Contactá directamente con quienes pueden ayudarte.',
    illustration: 'connect',
  },
  {
    id: 'grow',
    eyebrow: 'CREÁ OPORTUNIDADES',
    title: 'Mostrá lo que sabés hacer.',
    description:
      'Publicá tus servicios y hacé crecer tu actividad en la comunidad.',
    illustration: 'grow',
  },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function FloatingElement({
  children,
  style,
  delay = 0,
  amplitude = 10,
  duration = 2600,
}: {
  children: React.ReactNode;
  style?: object;
  delay?: number;
  amplitude?: number;
  duration?: number;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    const start = setTimeout(() => {
      progress.value = withRepeat(
        withTiming(1, {
          duration,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
    }, delay);

    return () => {
      clearTimeout(start);
      cancelAnimation(progress);
    };
  }, [delay, duration, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          progress.value,
          [0, 1],
          [-amplitude, amplitude],
        ),
      },
    ],
  }));

  return (
    <Animated.View style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

function Illustration({
  type,
}: {
  type: Slide['illustration'];
}) {
  const orbProgress = useSharedValue(0);
  const rotationProgress = useSharedValue(0);
  const glowProgress = useSharedValue(0);

  useEffect(() => {
    orbProgress.value = withRepeat(
      withTiming(1, {
        duration: 3000,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );

    rotationProgress.value = withRepeat(
      withTiming(1, {
        duration: 14000,
        easing: Easing.linear,
      }),
      -1,
      false,
    );

    glowProgress.value = withRepeat(
      withTiming(1, {
        duration: 2200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );

    return () => {
      cancelAnimation(orbProgress);
      cancelAnimation(rotationProgress);
      cancelAnimation(glowProgress);
    };
  }, [orbProgress, rotationProgress, glowProgress]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(orbProgress.value, [0, 1], [-7, 7]),
      },
      {
        scale: interpolate(orbProgress.value, [0, 1], [1, 1.035]),
      },
    ],
  }));

  const rotationStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(rotationProgress.value, [0, 1], [0, 360])}deg`,
      },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glowProgress.value, [0, 1], [0.45, 0.9]),
    transform: [
      {
        scale: interpolate(glowProgress.value, [0, 1], [0.95, 1.12]),
      },
    ],
  }));

  const mainIcon =
    type === 'discover'
      ? 'search'
      : type === 'connect'
        ? 'chatbubbles'
        : 'rocket';

  return (
    <View style={styles.illustration}>
      <Animated.View
        entering={FadeIn.duration(900)}
        style={[styles.decorCircleOne, rotationStyle]}
      />

      <Animated.View
        entering={FadeIn.delay(150).duration(1000)}
        style={[styles.decorCircleTwo, glowStyle]}
      />

      <Animated.View
        entering={FadeIn.duration(1200)}
        style={[styles.orbitRing, rotationStyle]}
      >
        <View style={styles.orbitDot} />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(180).springify().damping(13)}
        style={[styles.illustrationOrb, orbStyle]}
      >
        <View style={styles.mainIconCircle}>
          <Ionicons name={mainIcon} size={62} color="#FFFFFF" />
        </View>
      </Animated.View>

      {type === 'discover' && (
        <>
          <FloatingElement
            style={[styles.floatingCard, styles.discoverCard]}
            delay={200}
            amplitude={9}
          >
            <View style={styles.smallIconBox}>
              <Ionicons name="construct-outline" size={23} color="#245BDB" />
            </View>

            <View style={styles.cardLines}>
              <View style={styles.lineLong} />
              <View style={styles.lineShort} />
            </View>

            <View style={styles.cardDot} />
          </FloatingElement>

          <FloatingElement
            style={[styles.floatingCard, styles.locationCard]}
            delay={700}
            amplitude={12}
            duration={3200}
          >
            <Ionicons name="location" size={22} color="#19B8B0" />
            <Text style={styles.locationText}>Formosa</Text>
          </FloatingElement>

          <Animated.View
            entering={FadeInDown.delay(500).springify()}
            style={styles.discoverSparkle}
          >
            <Ionicons name="sparkles" size={25} color="#19B8B0" />
          </Animated.View>
        </>
      )}

      {type === 'connect' && (
        <>
          <FloatingElement
            style={[styles.floatingCard, styles.connectCardLeft]}
            delay={200}
            amplitude={10}
          >
            <View style={styles.avatarBlue}>
              <Ionicons name="person" size={23} color="#FFFFFF" />
            </View>

            <View style={styles.cardLines}>
              <View style={styles.lineLong} />
              <View style={styles.lineShort} />
            </View>
          </FloatingElement>

          <FloatingElement
            style={[styles.floatingCard, styles.connectCardRight]}
            delay={600}
            amplitude={12}
          >
            <View style={styles.avatarTurquoise}>
              <Ionicons name="person" size={23} color="#FFFFFF" />
            </View>

            <View style={styles.cardLines}>
              <View style={styles.lineLong} />
              <View style={styles.lineShort} />
            </View>
          </FloatingElement>

          <Animated.View
            entering={FadeIn.delay(800).springify()}
            style={styles.connectionDot}
          >
            <Ionicons name="checkmark" size={19} color="#FFFFFF" />
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(500).springify()}
            style={styles.connectSparkle}
          >
            <Ionicons name="heart" size={22} color="#19B8B0" />
          </Animated.View>
        </>
      )}

      {type === 'grow' && (
        <>
          <FloatingElement
            style={[styles.floatingCard, styles.growCard]}
            delay={200}
            amplitude={10}
          >
            <Ionicons name="trending-up" size={27} color="#19B8B0" />

            <View style={styles.growBars}>
              <Animated.View
                entering={FadeInUp.delay(300).duration(500)}
                style={[styles.growBar, { height: 17 }]}
              />
              <Animated.View
                entering={FadeInUp.delay(450).duration(500)}
                style={[styles.growBar, { height: 27 }]}
              />
              <Animated.View
                entering={FadeInUp.delay(600).duration(500)}
                style={[styles.growBar, { height: 39 }]}
              />
              <Animated.View
                entering={FadeInUp.delay(750).duration(500)}
                style={[styles.growBar, { height: 52 }]}
              />
            </View>
          </FloatingElement>

          <FloatingElement
            style={[styles.floatingCard, styles.growBadge]}
            delay={700}
            amplitude={8}
          >
            <Ionicons name="star" size={17} color="#F4B740" />
            <Text style={styles.growBadgeText}>
              Nuevas oportunidades
            </Text>
          </FloatingElement>

          <Animated.View
            entering={FadeIn.delay(800)}
            style={styles.growSparkle}
          >
            <Ionicons name="sparkles" size={25} color="#19B8B0" />
          </Animated.View>
        </>
      )}
    </View>
  );
}

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<Slide>>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);

  const buttonScale = useSharedValue(1);
  const progressWidth = useSharedValue(0);
  const exitProgress = useSharedValue(0);

  const isLastSlide = currentIndex === slides.length - 1;

  useEffect(() => {
    progressWidth.value = withSpring(currentIndex + 1, {
      damping: 18,
      stiffness: 100,
    });
  }, [currentIndex, progressWidth]);

  useEffect(() => {
    return () => {
      if (finishTimer.current) {
        clearTimeout(finishTimer.current);
      }
    };
  }, []);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const progressAnimatedStyle = useAnimatedStyle(() => ({
    width: `${(progressWidth.value / slides.length) * 100}%`,
  }));

  const screenExitStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      exitProgress.value,
      [0, 0.55, 1],
      [1, 0.15, 0],
    ),
    transform: [
      {
        translateY: interpolate(
          exitProgress.value,
          [0, 1],
          [0, -35],
        ),
      },
      {
        scale: interpolate(
          exitProgress.value,
          [0, 1],
          [1, 0.96],
        ),
      },
    ],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      exitProgress.value,
      [0, 0.35, 1],
      [0, 1, 1],
    ),
  }));

  const logoExitStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      exitProgress.value,
      [0.3, 0.7, 1],
      [0, 1, 1],
    ),
    transform: [
      {
        scale: interpolate(
          exitProgress.value,
          [0.3, 0.75, 1],
          [0.75, 1.05, 1],
        ),
      },
    ],
  }));

  function handleScroll(
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) {
    if (isFinishing) return;

    const offset = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offset / width);

    setCurrentIndex(
      Math.max(0, Math.min(nextIndex, slides.length - 1)),
    );
  }

  function handleNext() {
    if (isFinishing) return;

    if (isLastSlide) {
      finishOnboarding();
      return;
    }

    listRef.current?.scrollToOffset({
      offset: width * (currentIndex + 1),
      animated: true,
    });
  }

  async function finishOnboarding() {
    if (isFinishing) return;

    setIsFinishing(true);

    try {
      await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');

      exitProgress.value = withTiming(1, {
        duration: 900,
        easing: Easing.out(Easing.cubic),
      });

      finishTimer.current = setTimeout(() => {
        router.replace('/(tabs)');
      }, 950);
    } catch {
      setIsFinishing(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View style={[styles.screenContent, screenExitStyle]}>
        <View style={styles.container}>
          <View style={styles.backgroundGlow} />

          <View style={styles.header}>
            <Animated.View
              entering={FadeInDown.delay(100).duration(700)}
              style={styles.brand}
            >
              <View style={styles.brandMark}>
                <View style={styles.brandMarkInner} />
              </View>

              <Text style={styles.brandName}>FORMO</Text>
            </Animated.View>

            {!isLastSlide && (
              <Animated.View entering={FadeIn.duration(500)}>
                <Pressable
                  onPress={finishOnboarding}
                  disabled={isFinishing}
                  hitSlop={12}
                >
                  <Text style={styles.skipText}>Saltar</Text>
                </Pressable>
              </Animated.View>
            )}
          </View>

          <View style={styles.progressTrack}>
            <Animated.View
              style={[styles.progressFill, progressAnimatedStyle]}
            />
          </View>

          <FlatList
            ref={listRef}
            data={slides}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            bounces={false}
            scrollEnabled={!isFinishing}
            keyExtractor={(item) => item.id}
            onMomentumScrollEnd={handleScroll}
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            renderItem={({ item }) => (
              <View style={[styles.slide, { width }]}>
                <Illustration key={item.id} type={item.illustration} />

                <Animated.View
                  key={`${item.id}-text`}
                  entering={FadeInDown.delay(180).duration(750).springify()}
                  style={styles.textContent}
                >
                  <Text style={styles.eyebrow}>
                    {item.eyebrow}
                  </Text>

                  <Text style={styles.title}>
                    {item.title}
                  </Text>

                  <Text style={styles.description}>
                    {item.description}
                  </Text>
                </Animated.View>
              </View>
            )}
          />

          <View style={styles.footer}>
            <View style={styles.pagination}>
              {slides.map((slide, index) => (
                <Animated.View
                  key={slide.id}
                  style={[
                    styles.paginationDot,
                    currentIndex === index && styles.paginationDotActive,
                  ]}
                />
              ))}
            </View>

            <AnimatedPressable
              style={[
                styles.primaryButton,
                buttonAnimatedStyle,
                isFinishing && styles.buttonDisabled,
              ]}
              onPress={handleNext}
              onPressIn={() => {
                buttonScale.value = withSpring(0.96);
              }}
              onPressOut={() => {
                buttonScale.value = withSpring(1);
              }}
              disabled={isFinishing}
            >
              {isFinishing ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>
                    {isLastSlide ? 'Comenzar' : 'Siguiente'}
                  </Text>

                  <Ionicons
                    name={isLastSlide ? 'arrow-forward' : 'chevron-forward'}
                    size={20}
                    color="#FFFFFF"
                  />
                </>
              )}
            </AnimatedPressable>

            <Text style={styles.footerCaption}>
              Una comunidad. Muchas oportunidades.
            </Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.exitOverlay, overlayStyle]}
      >
        <Animated.View style={[styles.exitBrand, logoExitStyle]}>
          <View style={styles.exitLogoMark}>
            <View style={styles.exitLogoInner} />
          </View>

          <Text style={styles.exitBrandName}>FORMO</Text>

          <Text style={styles.exitCaption}>
            Conectamos Formosa.
          </Text>
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  screenContent: {
    flex: 1,
  },
  exitOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#142B4A',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  exitBrand: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitLogoMark: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
    marginBottom: 27,
    elevation: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  exitLogoInner: {
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: '#19B8B0',
  },
  exitBrandName: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 7,
  },
  exitCaption: {
    color: '#B8C9E5',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 1,
    marginTop: 12,
  },
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  backgroundGlow: {
    position: 'absolute',
    width: 350,
    height: 350,
    borderRadius: 175,
    backgroundColor: '#EAF0FF',
    opacity: 0.55,
    top: '18%',
    alignSelf: 'center',
  },
  header: {
    height: 64,
    paddingHorizontal: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 29,
    height: 29,
    borderRadius: 10,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
  },
  brandMarkInner: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#19B8B0',
  },
  brandName: {
    color: Colors.light.text,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 2,
  },
  skipText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 10,
    paddingHorizontal: 5,
  },
  progressTrack: {
    height: 3,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 26,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.light.primary,
    borderRadius: 5,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  illustration: {
    width: 290,
    height: 275,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  decorCircleOne: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#E7EEFF',
  },
  decorCircleTwo: {
    position: 'absolute',
    width: 165,
    height: 165,
    borderRadius: 83,
    backgroundColor: '#DDF7F4',
  },
  orbitRing: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 1,
    borderColor: 'rgba(36,91,219,0.15)',
  },
  orbitDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#19B8B0',
    top: 34,
    right: 35,
  },
  illustrationOrb: {
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#142B4A',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  mainIconCircle: {
    width: 106,
    height: 106,
    borderRadius: 53,
    backgroundColor: '#245BDB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#142B4A',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  discoverCard: {
    width: 164,
    height: 67,
    left: -1,
    top: 34,
    paddingHorizontal: 11,
    gap: 9,
  },
  smallIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLines: {
    flex: 1,
    gap: 7,
  },
  lineLong: {
    height: 7,
    width: '85%',
    borderRadius: 5,
    backgroundColor: '#DCE4F0',
  },
  lineShort: {
    height: 6,
    width: '55%',
    borderRadius: 5,
    backgroundColor: '#EDF1F7',
  },
  cardDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#19B8B0',
  },
  locationCard: {
    right: 1,
    bottom: 36,
    height: 48,
    paddingHorizontal: 14,
    gap: 7,
  },
  locationText: {
    color: '#142B4A',
    fontSize: 13,
    fontWeight: '700',
  },
  discoverSparkle: {
    position: 'absolute',
    right: 30,
    top: 38,
  },
  connectCardLeft: {
    width: 151,
    height: 63,
    left: -3,
    top: 33,
    paddingHorizontal: 10,
    gap: 8,
  },
  connectCardRight: {
    width: 151,
    height: 63,
    right: -3,
    bottom: 31,
    paddingHorizontal: 10,
    gap: 8,
  },
  avatarBlue: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#245BDB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTurquoise: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#19B8B0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectionDot: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#15966B',
    alignItems: 'center',
    justifyContent: 'center',
    bottom: 112,
    right: 38,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  connectSparkle: {
    position: 'absolute',
    left: 28,
    bottom: 48,
  },
  growCard: {
    width: 164,
    height: 94,
    left: 0,
    top: 28,
    paddingHorizontal: 13,
    justifyContent: 'space-between',
  },
  growBars: {
    height: 59,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  growBar: {
    width: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: '#B9D0FF',
  },
  growBadge: {
    right: -5,
    bottom: 32,
    height: 47,
    paddingHorizontal: 12,
    gap: 7,
  },
  growBadgeText: {
    color: '#142B4A',
    fontSize: 11,
    fontWeight: '700',
  },
  growSparkle: {
    position: 'absolute',
    right: 29,
    top: 38,
  },
  textContent: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 390,
  },
  eyebrow: {
    color: '#245BDB',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2.2,
    marginBottom: 15,
  },
  title: {
    color: '#142B4A',
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.7,
    marginBottom: 13,
  },
  description: {
    color: '#64748B',
    fontSize: 16,
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 320,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 18,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  paginationDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#CBD5E1',
  },
  paginationDotActive: {
    width: 25,
    backgroundColor: '#245BDB',
  },
  primaryButton: {
    height: 58,
    borderRadius: 17,
    backgroundColor: '#245BDB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 4,
    shadowColor: '#245BDB',
    shadowOpacity: 0.23,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  footerCaption: {
    color: '#94A3B8',
    textAlign: 'center',
    fontSize: 11,
    marginTop: 17,
    fontWeight: '500',
  },
});
