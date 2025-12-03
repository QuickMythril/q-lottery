import { describe, expect, it } from 'vitest';
import {
  capitalizeAll,
  capitalizeEachFirstChar,
  capitalizeFirstChar,
  capitalizeFirstWord,
} from '../processors';

describe('i18n processors', () => {
  it('capitalizes all', () => {
    expect(capitalizeAll.process('hello world')).toBe('HELLO WORLD');
  });

  it('capitalizes each first char', () => {
    expect(capitalizeEachFirstChar.process('hello world')).toBe('Hello World');
    expect(capitalizeEachFirstChar.process('  hello  world ')).toBe(
      '  Hello World '
    );
  });

  it('capitalizes first char', () => {
    expect(capitalizeFirstChar.process('hello')).toBe('Hello');
  });

  it('capitalizes first word only', () => {
    expect(capitalizeFirstWord.process('hello WORLD')).toBe('HELLO WORLD');
    expect(capitalizeFirstWord.process('  hello  WORLD ')).toBe(
      'HELLO  WORLD D '
    );
  });
});
