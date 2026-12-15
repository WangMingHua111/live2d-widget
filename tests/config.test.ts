import { describe, expect, it } from 'vitest';
import { normalizeConfig } from '../src/config.js';

describe('normalizeConfig', () => {
  it('applies defaults and preserves valid options', () => {
    expect(
      normalizeConfig({
        model: ' /models/haru.model3.json ',
        cubism5Core: '/core/live2dcubismcore.min.js',
        actions: {
          greet: { motion: 'Greeting' },
          wave: { motion: 'Greeting', index: 1 },
          shy: { expression: 'F01' },
        },
        waifuPath: '/waifu-tips.json',
      }),
    ).toEqual({
      model: '/models/haru.model3.json',
      cubism2Core: undefined,
      cubism5Core: '/core/live2dcubismcore.min.js',
      actions: {
        greet: { motion: 'Greeting' },
        wave: { motion: 'Greeting', index: 1 },
        shy: { expression: 'F01' },
      },
      waifuPath: '/waifu-tips.json',
      drag: true,
      logLevel: 'info',
    });
  });

  it('accepts drag false and a supported log level', () => {
    const config = normalizeConfig({ model: '/m.json', drag: false, logLevel: 'warn' });
    expect(config.drag).toBe(false);
    expect(config.logLevel).toBe('warn');
  });

  it.each([null, 'model.json', {}, { model: '' }, { model: 1 }])(
    'rejects an invalid configuration: %j',
    (input) => {
      expect(() => normalizeConfig(input)).toThrow(TypeError);
    },
  );

  it.each([
    { greet: null },
    { greet: {} },
    { greet: { motion: '' } },
    { greet: { motion: 'Greeting', index: -1 } },
    { greet: { motion: 'Greeting', index: 1.5 } },
    { greet: { motion: 'Greeting', expression: 'F01' } },
    { greet: { expression: '' } },
  ])('rejects an invalid action: %j', (actions) => {
    expect(() => normalizeConfig({ model: '/m.json', actions })).toThrow(TypeError);
  });

  it('rejects invalid optional fields', () => {
    expect(() => normalizeConfig({ model: '/m.json', cubism5Core: '' })).toThrow(TypeError);
    expect(() => normalizeConfig({ model: '/m.json', waifuPath: '' })).toThrow(TypeError);
    expect(() => normalizeConfig({ model: '/m.json', drag: 'yes' })).toThrow(TypeError);
    expect(() => normalizeConfig({ model: '/m.json', logLevel: 'debug' })).toThrow(TypeError);
  });
});
