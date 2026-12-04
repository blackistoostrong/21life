import {describe,expect,it} from 'vitest';
import {extractEstimatedBracketFromHtml} from '@/lib/archidekt-bracket-html.mjs';

describe('Archidekt bracket HTML text extraction',()=>{
  it('handles split React text, markup and encoded parentheses',()=>{
    expect(extractEstimatedBracketFromHtml('<b>Est<!-- -->imated</b><i>Bracket:</i><span>Core &#40;2&#41;</span>')).toBe('2');
    expect(extractEstimatedBracketFromHtml('Estimated Bracket: Upgraded (3)')).toBe('3');
  });
  it('ignores comments and script/style content instead of treating them as metadata',()=>{
    expect(extractEstimatedBracketFromHtml('<!-- Bracket: Core (5) --><script>"Bracket: Core (4)"</script><style>Bracket: Core (3)</style>')).toBeNull();
    expect(extractEstimatedBracketFromHtml('<script>alert(1)</script><b>Bracket:</b><span>Core (2)</span><img src=x onerror=alert(1)>')).toBe('2');
  });
  it('returns only numeric metadata, including on malformed or repeated input',()=>{
    expect(extractEstimatedBracketFromHtml('<b>Bracket: <i>Core (3)')).toBe('3');
    expect(extractEstimatedBracketFromHtml('Bracket: '.repeat(5000))).toBeNull();
  });
});
