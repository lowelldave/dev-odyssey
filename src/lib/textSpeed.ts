export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant';
export const TEXT_SPEEDS: TextSpeed[] = ['slow', 'normal', 'fast', 'instant'];
export const TEXT_SPEED_LABEL: Record<TextSpeed, string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast', instant: 'Instant' };
/** ms per character (typewriter) */
export const CHAR_MS: Record<TextSpeed, number> = { slow: 45, normal: 28, fast: 12, instant: 0 };
/** ms per revealed check (boss report) */
export const REVEAL_MS: Record<TextSpeed, number> = { slow: 600, normal: 380, fast: 160, instant: 0 };

export const parseTextSpeed = (v: unknown): TextSpeed => ((TEXT_SPEEDS as unknown[]).includes(v) ? (v as TextSpeed) : 'normal');
