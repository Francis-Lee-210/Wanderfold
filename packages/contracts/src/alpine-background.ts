/** Frozen presentation version; changes to art or placement require a new version. */
export const ALPINE_BACKGROUND = 'mountain-modules-v1' as const;
export type AlpineBackground = typeof ALPINE_BACKGROUND;
export type AlpineModuleRole = 'top' | 'bottom' | 'middleA' | 'middleB' | 'connector';
export interface AlpineModulePlacement {
  readonly role: AlpineModuleRole;
  /** Map-space grid rows; no image rescaling or collision is implied. */
  readonly y: number;
  readonly height: number;
}

/** Full-width modules, sorted top-to-bottom, with alternation anchored at the bottom. */
export function alpineModuleLayout(height: number): readonly AlpineModulePlacement[] {
  if (!Number.isSafeInteger(height) || height < 12 || height > 512) throw new RangeError('Alpine module height must be an integer from 12 to 512');
  const count = Math.floor((height - 8) / 8);
  const remainder = (height - 8) % 8;
  const result: AlpineModulePlacement[] = [{ role: 'top', y: 0, height: 4 }];
  for (let index = 0; index < remainder; index++) result.push({ role: 'connector', y: 4 + index, height: 1 });
  for (let index = count - 1; index >= 0; index--) {
    result.push({ role: index % 2 === 0 ? 'middleA' : 'middleB', y: height - 4 - (index + 1) * 8, height: 8 });
  }
  result.push({ role: 'bottom', y: height - 4, height: 4 });
  return result;
}
