// Leave browser and OS shortcuts alone. Shift alone still allows movement.
export function hasShortcutModifier(event: KeyboardEvent) {
  return event.altKey || event.ctrlKey || event.metaKey;
}
