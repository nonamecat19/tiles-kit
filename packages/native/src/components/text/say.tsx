import { useState } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { onWeb } from '../web';
import { Text } from './text';

const HIDDEN = { position: 'absolute', width: 1, height: 1, margin: -1, overflow: 'hidden', opacity: 0 } as const;

export function useSay(): [say: (text: string) => void, region: ReactElement | null] {
  const [text, setText] = useState('');
  if (!onWeb) return [(next) => AccessibilityInfo.announceForAccessibility(next), null];
  return [
    setText,
    <View key="say" role="status" style={HIDDEN}>
      <Text>{text}</Text>
    </View>,
  ];
}
