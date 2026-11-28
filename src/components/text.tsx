import type { ComponentProps } from 'react';
import {
  Platform,
  Text as RNText,
  TextInput as RNTextInput,
  StyleSheet,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { Fonts } from '@/constants/theme';

/**
 * Picks the app font for a text style:
 *  - an explicit title font is kept as-is
 *  - otherwise Miriam Libre, Bold when the style asks for weight ≥ 600
 * The weight is then reset to normal, because each font file already *is*
 * that weight — leaving it would make iOS/Safari fake an extra-bold on top.
 */
function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return [style, { fontWeight: 'normal' }];
  const w = String(flat.fontWeight ?? '400');
  const bold = w === 'bold' || Number(w) >= 600;
  return [style, { fontFamily: bold ? Fonts.bodyBold : Fonts.body, fontWeight: 'normal' }];
}

// React 19: `ref` is an ordinary prop, so it passes straight through.
export function Text(props: ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withFont(props.style)} />;
}

// On the web an *empty* field doesn't know it's Hebrew yet, so its hint text
// would sit on the left. Right-align by default (explicit textAlign still wins).
const webRtl = Platform.OS === 'web' ? { textAlign: 'right' as const } : null;

export function TextInput(props: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={[webRtl, withFont(props.style)]} />;
}
