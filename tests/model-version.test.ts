import { describe, expect, it } from 'vitest';
import {
  capabilitiesFromModelJson,
  detectModelVersion,
} from '../src/model/version.js';

describe('detectModelVersion', () => {
  it('detects Cubism 5 from FileReferences regardless of file name', () => {
    expect(detectModelVersion({ FileReferences: {} })).toBe(5);
    expect(detectModelVersion({ Version: 3 })).toBe(5);
  });

  it('detects Cubism 2 when Cubism 5 markers are absent', () => {
    expect(detectModelVersion({ model: 'haru.moc', textures: ['a.png'] })).toBe(2);
    expect(detectModelVersion({ Version: 2, FileReferences: undefined })).toBe(2);
  });
});

describe('capabilitiesFromModelJson', () => {
  it('reads v2 motion groups and expression names', () => {
    expect(
      capabilitiesFromModelJson(2, {
        motions: { idle: [{ file: 'a.mtn' }], tap_body: [{}, {}, {}] },
        expressions: [{ name: 'F01', file: 'a.exp.json' }, { name: 'F02' }],
      }),
    ).toEqual({
      motions: { idle: 1, tap_body: 3 },
      expressions: ['F01', 'F02'],
    });
  });

  it('reads v5 motion groups and expression names', () => {
    expect(
      capabilitiesFromModelJson(5, {
        FileReferences: {
          Motions: { Idle: [{}], Greeting: [{}, {}] },
          Expressions: [{ Name: 'F01' }, { Name: 'F02' }],
        },
      }),
    ).toEqual({
      motions: { Idle: 1, Greeting: 2 },
      expressions: ['F01', 'F02'],
    });
  });

  it('returns empty capabilities for missing or malformed sections', () => {
    expect(capabilitiesFromModelJson(2, {})).toEqual({
      motions: {},
      expressions: [],
    });
    expect(
      capabilitiesFromModelJson(5, { FileReferences: { Motions: null } }),
    ).toEqual({ motions: {}, expressions: [] });
  });
});
