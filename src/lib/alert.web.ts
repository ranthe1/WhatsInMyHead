import type { AlertButton } from 'react-native';

/**
 * react-native-web's Alert.alert does nothing, so confirmations (delete a
 * page, remove a photo…) would silently fail. Map them onto the browser's own
 * dialogs: one action button → confirm(), no action → alert().
 */
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    const text = message ? `${title}\n\n${message}` : title;
    const actions = (buttons ?? []).filter((b) => b.style !== 'cancel');
    const cancel = (buttons ?? []).find((b) => b.style === 'cancel');
    if (actions.length === 0) {
      window.alert(text);
      buttons?.[0]?.onPress?.();
      return;
    }
    if (window.confirm(text)) actions[0].onPress?.();
    else cancel?.onPress?.();
  },
};
