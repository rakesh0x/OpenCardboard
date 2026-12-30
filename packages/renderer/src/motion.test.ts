import { describe, expect, it } from 'vitest';
import { MOTION_SANDBOX_CSP, MOTION_SANDBOX_HTML } from './motion.ts';

describe('motion sandbox page', () => {
  it('allows evaluating code but no network access', () => {
    expect(MOTION_SANDBOX_CSP).toContain("default-src 'none'");
    expect(MOTION_SANDBOX_CSP).toContain("'unsafe-eval'");
    expect(MOTION_SANDBOX_CSP).not.toMatch(/connect-src|https?:|\*/);
  });

  it('evaluates a frame, answering only its parent', () => {
    const source = MOTION_SANDBOX_HTML.match(/<script>([\s\S]*)<\/script>/)![1]!;
    const replies: unknown[] = [];
    const parent = { postMessage: (m: unknown) => replies.push(m) };
    let listener: (ev: unknown) => void = () => undefined;
    const window = { addEventListener: (_t: string, fn: typeof listener) => (listener = fn) };
    new Function('window', 'parent', source)(window, parent);
    const data = {
      seq: 1,
      code: '(props) => Text({ text: props.title, x: useCurrentFrame() })',
      props: { title: 'Hi' },
      frame: 7,
      videoConfig: { width: 100, height: 100, fps: 30, durationInFrames: 30 },
    };
    listener({ source: {}, data });
    expect(replies).toEqual([]);
    listener({ source: parent, data });
    expect(replies).toEqual([{ seq: 1, ok: true, tree: { type: 'text', text: 'Hi', x: 7 } }]);
  });
});
