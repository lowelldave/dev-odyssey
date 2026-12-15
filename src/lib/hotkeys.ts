export const isTypingTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

/** A bare key press: no modifiers, not auto-repeat, not part of an IME composition. */
export const plainKey = (e: KeyboardEvent, key: string): boolean =>
  e.key.toLowerCase() === key && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !e.isComposing;

/** Any dialog (sheet, victory, intro, defeat) marks itself aria-modal. */
export const modalOpen = (): boolean => !!document.querySelector('[aria-modal="true"]');
