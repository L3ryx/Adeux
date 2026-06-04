import React from 'react';
import { ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path } from 'react-native-svg';

interface Props {
  size?: number;
  opacity?: number;
  style?: ViewStyle;
  color?: string;
}

export function FlamingoDecoration({ size = 100, opacity = 0.07, style, color = '#e879a0' }: Props) {
  const h = size * 1.5;
  return (
    <Svg width={size} height={h} viewBox="0 0 80 120" style={[{ opacity }, style]}>
      {/* Body */}
      <Ellipse cx="44" cy="65" rx="22" ry="15" fill={color} />
      {/* Wing */}
      <Path d="M46,56 Q64,48 68,62 Q60,72 42,70 Z" fill={`${color}cc`} />
      {/* Neck (curved S-shape) */}
      <Path d="M34,52 Q18,40 22,24 Q24,14 32,12 Q40,10 38,20 Q32,32 38,50 Z" fill={color} />
      {/* Head */}
      <Circle cx="33" cy="13" r="9" fill={color} />
      {/* Beak */}
      <Path d="M26,15 Q15,20 17,28 Q23,30 30,20" fill={`${color}99`} />
      {/* Eye */}
      <Circle cx="37" cy="11" r="2.2" fill="#0d0d18" />
      {/* Highlight in eye */}
      <Circle cx="38" cy="10" r="0.8" fill="#ffffff44" />
      {/* Standing leg */}
      <Line x1="46" y1="80" x2="44" y2="112" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
      {/* Bent second leg (tucked) */}
      <Path d="M50,68 Q54,78 52,82" stroke={`${color}88`} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Foot */}
      <Line x1="44" y1="112" x2="33" y2="116" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="44" y1="112" x2="53" y2="117" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="44" y1="112" x2="44" y2="118" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </Svg>
  );
}
