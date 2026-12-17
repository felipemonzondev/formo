
import { StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';

type FormoLogoProps = {
  size?: number;
  showWordmark?: boolean;
};

export default function FormoLogo({
  size = 44,
  showWordmark = true,
}: FormoLogoProps) {
  const radius = size * 0.29;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.symbol,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
        ]}
      >
        <View
          style={[
            styles.vertical,
            {
              left: size * 0.24,
              top: size * 0.22,
              height: size * 0.56,
              width: size * 0.105,
              borderRadius: size * 0.06,
            },
          ]}
        />

        <View
          style={[
            styles.topBar,
            {
              left: size * 0.24,
              top: size * 0.22,
              width: size * 0.49,
              height: size * 0.105,
              borderRadius: size * 0.06,
            },
          ]}
        />

        <View
          style={[
            styles.middleBar,
            {
              left: size * 0.24,
              top: size * 0.45,
              width: size * 0.38,
              height: size * 0.105,
              borderRadius: size * 0.06,
            },
          ]}
        />

        <View
          style={[
            styles.connection,
            {
              width: size * 0.19,
              height: size * 0.19,
              borderRadius: size * 0.095,
              right: size * 0.12,
              top: size * 0.405,
              borderWidth: Math.max(2, size * 0.045),
            },
          ]}
        />
      </View>

      {showWordmark && (
        <View style={styles.wordmarkContainer}>
          <Text
            style={[
              styles.wordmark,
              {
                fontSize: size * 0.48,
                color: Brand.navy,
              },
            ]}
          >
            FORMO
          </Text>
          <View
            style={[
              styles.underline,
              {
                width: size * 0.65,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  symbol: {
    backgroundColor: Brand.primary,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  vertical: {
    position: 'absolute',
    backgroundColor: Brand.white,
  },
  topBar: {
    position: 'absolute',
    backgroundColor: Brand.white,
  },
  middleBar: {
    position: 'absolute',
    backgroundColor: Brand.white,
  },
  connection: {
    position: 'absolute',
    backgroundColor: Brand.turquoise,
    borderColor: Brand.primary,
  },
  wordmarkContainer: {
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  underline: {
    height: 3,
    backgroundColor: Brand.turquoise,
    borderRadius: 2,
    marginTop: 2,
  },
});
