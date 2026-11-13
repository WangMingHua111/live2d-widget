/**
 * @file pose3.json part-opacity management for the Cubism 5 runtime.
 * @module runtime/cubism5/pose
 */

import logger from '../../core/logger.js';
import { fetchArrayBuffer } from '../../core/resources.js';
import type { Cubism5Model } from './model.js';

const EPSILON = 0.001;
const DEFAULT_FADE_IN_SECONDS = 0.5;

interface PartData {
  partId: string;
  parameterIndex: number;
  partIndex: number;
  link: PartData[];
}

/**
 * Manages mutually exclusive part groups with eased opacity transitions.
 */
export class Cubism5Pose {
  private partGroups: PartData[] = [];
  private partGroupCounts: number[] = [];
  private fadeTimeSeconds = DEFAULT_FADE_IN_SECONDS;
  private lastModel: Cubism5Model | null = null;

  static async load(url: string): Promise<Cubism5Pose | null> {
    try {
      const buffer = await fetchArrayBuffer(url);
      const text = new TextDecoder('utf-8').decode(buffer);
      const json = JSON.parse(text);
      const pose = new Cubism5Pose();
      pose.parse(json);
      return pose;
    } catch (err) {
      logger.error(`Failed to load pose ${url}`, err);
      return null;
    }
  }

  private parse(json: any): void {
    if (typeof json?.FadeInTime === 'number' && json.FadeInTime >= 0.0) {
      this.fadeTimeSeconds = json.FadeInTime;
    }
    for (const group of json?.Groups ?? []) {
      let groupCount = 0;
      for (const partInfo of group) {
        const partData: PartData = {
          partId: String(partInfo.Id ?? ''),
          parameterIndex: 0,
          partIndex: 0,
          link: (partInfo.Link ?? []).map(
            (linkId: string): PartData => ({
              partId: String(linkId),
              parameterIndex: 0,
              partIndex: 0,
              link: [],
            })
          ),
        };
        this.partGroups.push(partData);
        ++groupCount;
      }
      this.partGroupCounts.push(groupCount);
    }
  }

  updateParameters(model: Cubism5Model, deltaTimeSeconds: number): void {
    if (model !== this.lastModel) {
      this.reset(model);
    }
    this.lastModel = model;

    if (deltaTimeSeconds < 0.0) deltaTimeSeconds = 0.0;

    let beginIndex = 0;
    for (const partGroupCount of this.partGroupCounts) {
      this.doFade(model, deltaTimeSeconds, beginIndex, partGroupCount);
      beginIndex += partGroupCount;
    }
    this.copyPartOpacities(model);
  }

  private reset(model: Cubism5Model): void {
    let beginIndex = 0;
    for (const groupCount of this.partGroupCounts) {
      for (let j = beginIndex; j < beginIndex + groupCount; ++j) {
        const part = this.partGroups[j];
        part.parameterIndex = model.getParameterIndex(part.partId);
        part.partIndex = model.getPartIndex(part.partId);

        if (part.partIndex < 0) continue;

        model.setPartOpacity(part.partIndex, j === beginIndex ? 1.0 : 0.0);
        if (part.parameterIndex >= 0) {
          model.setParameterValue(part.parameterIndex, j === beginIndex ? 1.0 : 0.0);
        }

        for (const linkPart of part.link) {
          linkPart.parameterIndex = model.getParameterIndex(linkPart.partId);
          linkPart.partIndex = model.getPartIndex(linkPart.partId);
        }
      }
      beginIndex += groupCount;
    }
  }

  private copyPartOpacities(model: Cubism5Model): void {
    for (const partData of this.partGroups) {
      if (partData.link.length === 0) continue;
      if (partData.partIndex < 0) continue;
      const opacity = model.getPartOpacity(partData.partIndex);
      for (const linkPart of partData.link) {
        if (linkPart.partIndex < 0) continue;
        model.setPartOpacity(linkPart.partIndex, opacity);
      }
    }
  }

  private doFade(model: Cubism5Model, deltaTimeSeconds: number, beginIndex: number, partGroupCount: number): void {
    let visiblePartIndex = -1;
    let newOpacity = 1.0;

    const phi = 0.5;
    const backOpacityThreshold = 0.15;

    for (let i = beginIndex; i < beginIndex + partGroupCount; ++i) {
      const partIndex = this.partGroups[i].partIndex;
      const paramIndex = this.partGroups[i].parameterIndex;
      if (paramIndex < 0 || partIndex < 0) continue;

      if (model.getParameterValue(paramIndex) > EPSILON) {
        if (visiblePartIndex >= 0) break;
        visiblePartIndex = i;
        if (this.fadeTimeSeconds === 0) {
          newOpacity = 1.0;
          continue;
        }
        newOpacity = model.getPartOpacity(partIndex) + deltaTimeSeconds / this.fadeTimeSeconds;
        if (newOpacity > 1.0) newOpacity = 1.0;
      }
    }

    if (visiblePartIndex < 0) {
      visiblePartIndex = 0;
      newOpacity = 1.0;
    }

    for (let i = beginIndex; i < beginIndex + partGroupCount; ++i) {
      const partsIndex = this.partGroups[i].partIndex;
      if (partsIndex < 0) continue;

      if (visiblePartIndex === i) {
        model.setPartOpacity(partsIndex, newOpacity);
      } else {
        let opacity = model.getPartOpacity(partsIndex);
        let a1: number;
        if (newOpacity < phi) {
          a1 = (newOpacity * (phi - 1)) / phi + 1.0;
        } else {
          a1 = ((1 - newOpacity) * phi) / (1.0 - phi);
        }
        const backOpacity = (1.0 - a1) * (1.0 - newOpacity);
        if (backOpacity > backOpacityThreshold) {
          a1 = 1.0 - backOpacityThreshold / (1.0 - newOpacity);
        }
        if (opacity > a1) opacity = a1;
        model.setPartOpacity(partsIndex, opacity);
      }
    }
  }
}
