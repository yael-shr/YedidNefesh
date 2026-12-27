import { describe, expect, it } from 'vitest';
import { getCategoryColor } from '../components/admin/chartUtils';

describe('getCategoryColor', () => {
  it('uses exact category colors', () => {
    expect(getCategoryColor('חיזוק אישי', 0)).toBe('#D81B45');
  });

  it('uses fallback palette for unknown categories', () => {
    expect(getCategoryColor('קטגוריה חדשה', 1)).toMatch(/^#[0-9A-F]{6}$/);
  });
});
