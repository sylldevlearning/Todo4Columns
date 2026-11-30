import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

// Lecteur d'écran (TalkBack, VoiceOver) activé, suivi en direct
export function useScreenReader(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => mounted && setEnabled(value))
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", setEnabled);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}
