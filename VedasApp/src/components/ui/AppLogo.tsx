import React from 'react';
import {Image, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle} from 'react-native';
import {shadows} from '../../theme/colors';

/** Square Om/lotus mark — always rendered with contain so petals never crop. */
const LOGO = require('../../../assets/images/app-logo-sm.png');

interface Props {
  size?: number;
  showRing?: boolean;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

export function AppLogo({size = 48, showRing = true, style, imageStyle}: Props) {
  const innerSize = showRing ? Math.round(size * 0.84) : size;
  return (
    <View
      style={[
        styles.wrap,
        showRing && styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#fff8f0',
        },
        style,
      ]}>
      <Image
        source={LOGO}
        style={[
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
          },
          imageStyle,
        ]}
        resizeMode="contain"
        accessibilityLabel="Sanatan Gyan logo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden',
  },
  ring: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.38)',
    ...shadows.sm,
  },
});
