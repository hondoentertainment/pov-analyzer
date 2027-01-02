import { describe, expect, it } from 'vitest';
import { replaceLine } from './browserReview';

describe('replaceLine', () => {
  it('changes one line and keeps every line ending', () => {
    expect(replaceLine('a\r\nb\n\nc', 2, 'B')).toBe('a\r\nB\n\nc');
    expect(replaceLine('a\n\nc', 3, 'C')).toBe('a\n\nC');
  });
  it('joins pasted line breaks, so later line numbers still match', () => {
    expect(replaceLine('a\nb', 1, 'x\n y')).toBe('x y\nb');
  });
  it('ignores a line that is not there', () => {
    expect(replaceLine('a', 9, 'z')).toBe('a');
  });
});
