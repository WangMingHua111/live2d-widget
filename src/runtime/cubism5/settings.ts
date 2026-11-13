/**
 * @file model3.json parsing for the Cubism 5 runtime.
 * @module runtime/cubism5/settings
 */

import type { ModelSetting } from '../types.js';

export interface MotionEntry {
  file: string;
  sound?: string;
  fadeInTime: number;
  fadeOutTime: number;
}

export interface ExpressionEntry {
  name: string;
  file: string;
}

export interface HitAreaEntry {
  id: string;
  name: string;
}

/**
 * Typed view over a parsed model3.json document.
 */
export class Model3Json {
  readonly raw: ModelSetting;

  readonly mocFile: string;
  readonly textures: string[];
  readonly physicsFile: string | null;
  readonly poseFile: string | null;
  readonly displayInfoFile: string | null;
  readonly userDataFile: string | null;
  readonly expressions: ExpressionEntry[];
  readonly motions: Record<string, MotionEntry[]>;
  readonly motionGroups: string[];
  readonly hitAreas: HitAreaEntry[];
  readonly eyeBlinkParameterIds: string[];
  readonly lipSyncParameterIds: string[];
  readonly layout: Record<string, number> | undefined;

  constructor(json: ModelSetting) {
    this.raw = json;
    const refs = json.FileReferences ?? {};

    this.mocFile = refs.Moc ?? '';
    this.textures = refs.Textures ?? [];
    this.physicsFile = refs.Physics ?? null;
    this.poseFile = refs.Pose ?? null;
    this.displayInfoFile = refs.DisplayInfo ?? null;
    this.userDataFile = refs.UserData ?? null;
    this.layout = json.Layout;

    this.expressions = (refs.Expressions ?? []).map((e: any) => ({
      name: String(e.Name ?? ''),
      file: String(e.File ?? ''),
    }));

    this.motions = {};
    const motions = refs.Motions ?? {};
    for (const group of Object.keys(motions)) {
      this.motions[group] = (motions[group] ?? []).map((m: any) => ({
        file: String(m.File ?? ''),
        sound: m.Sound ? String(m.Sound) : undefined,
        fadeInTime: typeof m.FadeInTime === 'number' ? m.FadeInTime : -1,
        fadeOutTime: typeof m.FadeOutTime === 'number' ? m.FadeOutTime : -1,
      }));
    }
    this.motionGroups = Object.keys(this.motions);

    this.hitAreas = (json.HitAreas ?? []).map((h: any) => ({
      id: String(h.Id ?? ''),
      name: String(h.Name ?? ''),
    }));

    this.eyeBlinkParameterIds = [];
    this.lipSyncParameterIds = [];
    for (const group of json.Groups ?? []) {
      if (group?.Target !== 'Parameter') continue;
      if (group.Name === 'EyeBlink') {
        this.eyeBlinkParameterIds.push(String(group.Id));
      } else if (group.Name === 'LipSync') {
        this.lipSyncParameterIds.push(String(group.Id));
      }
    }
  }

  getMotionCount(group: string): number {
    return this.motions[group]?.length ?? 0;
  }

  getMotion(group: string, index: number): MotionEntry | null {
    return this.motions[group]?.[index] ?? null;
  }
}
