import {describe,expect,it} from 'vitest';
import {EMAIL_PATTERN,isValidEmail} from '@/lib/auth-validation';

describe('bounded email validation',()=>{
  it('keeps normalized addresses and rejects ambiguous or overlong domain input',()=>{
    expect(isValidEmail('  player+deck@sub.example.com  ')).toBe(true);
    expect(isValidEmail('player@sub..example.com')).toBe(false);
    expect(isValidEmail('player@'+'a.'.repeat(5000))).toBe(false);
    expect(EMAIL_PATTERN.test('player@'+'a.'.repeat(5000))).toBe(false);
    expect(isValidEmail('a'.repeat(245)+'@example.com')).toBe(false);
  });
});
