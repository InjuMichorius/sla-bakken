import { useNavigation } from 'expo-router';

/**
 * True when the previous screen on the stack is the main menu, so pressing
 * "back" effectively returns home. Screens opened during a game (for example
 * the settings overlay from the game menu) keep their normal back arrow.
 */
export function usePreviousIsHome() {
  const navigation = useNavigation();
  const state = navigation.getState();
  if (!state) return false;
  const index = state.index ?? 0;
  const previous = index > 0 ? state.routes[index - 1] : undefined;
  return previous ? previous.name === 'index' : true;
}
