/**
 * @file WebGL renderer for the Cubism 5 runtime.
 *
 * Implements the classic (non high-precision) clipping-mask pipeline: masks
 * are rendered once per frame into an offscreen RGBA buffer, packing up to
 * four mask groups per channel, then masked drawables sample their assigned
 * channel. Blend modes, culling and render ordering follow Cubism semantics.
 * @module runtime/cubism5/renderer
 */

import logger from '../../core/logger.js';
import { Matrix44 } from './math.js';
import type { Cubism5Model } from './model.js';
import type { TextureManager } from './textures.js';

// ------------------------------------------------------------------- shaders

const VERT_NORMAL = `
attribute vec4 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
uniform mat4 u_matrix;
void main() {
  gl_Position = u_matrix * a_position;
  v_texCoord = a_texCoord;
  v_texCoord.y = 1.0 - v_texCoord.y;
}`;

const VERT_MASKED = `
attribute vec4 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
varying vec4 v_clipPos;
uniform mat4 u_matrix;
uniform mat4 u_clipMatrix;
void main() {
  gl_Position = u_matrix * a_position;
  v_clipPos = u_clipMatrix * a_position;
  v_texCoord = a_texCoord;
  v_texCoord.y = 1.0 - v_texCoord.y;
}`;

const FRAG_NORMAL = `
precision mediump float;
varying vec2 v_texCoord;
uniform vec4 u_baseColor;
uniform sampler2D s_texture0;
uniform vec4 u_multiplyColor;
uniform vec4 u_screenColor;
void main() {
  vec4 texColor = texture2D(s_texture0, v_texCoord);
  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;
  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);
  vec4 color = texColor * u_baseColor;
  gl_FragColor = vec4(color.rgb, color.a);
}`;

const FRAG_MASKED = `
precision mediump float;
varying vec2 v_texCoord;
varying vec4 v_clipPos;
uniform vec4 u_baseColor;
uniform vec4 u_channelFlag;
uniform sampler2D s_texture0;
uniform sampler2D s_texture1;
uniform vec4 u_multiplyColor;
uniform vec4 u_screenColor;
void main() {
  vec4 texColor = texture2D(s_texture0, v_texCoord);
  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;
  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);
  vec4 col_formask = texColor * u_baseColor;
  vec4 clipMask = (1.0 - texture2D(s_texture1, v_clipPos.xy / v_clipPos.w)) * u_channelFlag;
  float maskVal = clipMask.r + clipMask.g + clipMask.b + clipMask.a;
  col_formask = col_formask * maskVal;
  gl_FragColor = col_formask;
}`;

const FRAG_MASKED_INVERTED = `
precision mediump float;
varying vec2 v_texCoord;
varying vec4 v_clipPos;
uniform vec4 u_baseColor;
uniform vec4 u_channelFlag;
uniform sampler2D s_texture0;
uniform sampler2D s_texture1;
uniform vec4 u_multiplyColor;
uniform vec4 u_screenColor;
void main() {
  vec4 texColor = texture2D(s_texture0, v_texCoord);
  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;
  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);
  vec4 col_formask = texColor * u_baseColor;
  vec4 clipMask = (1.0 - texture2D(s_texture1, v_clipPos.xy / v_clipPos.w)) * u_channelFlag;
  float maskVal = clipMask.r + clipMask.g + clipMask.b + clipMask.a;
  col_formask = col_formask * (1.0 - maskVal);
  gl_FragColor = col_formask;
}`;

const VERT_SETUP_MASK = `
attribute vec4 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;
varying vec4 v_myPos;
uniform mat4 u_clipMatrix;
void main() {
  gl_Position = u_clipMatrix * a_position;
  v_myPos = u_clipMatrix * a_position;
  v_texCoord = a_texCoord;
  v_texCoord.y = 1.0 - v_texCoord.y;
}`;

const FRAG_SETUP_MASK = `
precision mediump float;
varying vec2 v_texCoord;
varying vec4 v_myPos;
uniform vec4 u_baseColor;
uniform vec4 u_channelFlag;
uniform sampler2D s_texture0;
void main() {
  float isInside =
    step(u_baseColor.x, v_myPos.x / v_myPos.w)
    * step(u_baseColor.y, v_myPos.y / v_myPos.w)
    * step(v_myPos.x / v_myPos.w, u_baseColor.z)
    * step(v_myPos.y / v_myPos.w, u_baseColor.w);
  gl_FragColor = u_channelFlag * texture2D(s_texture0, v_texCoord).a * isInside;
}`;

// ------------------------------------------------------------------ clipping

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One unique mask group shared by the drawables clipped by it. */
class ClippingContext {
  readonly clippingIdList: Int32Array;
  readonly clippingIdCount: number;
  readonly clippedDrawableIndices: number[] = [];
  isUsing = false;
  layoutChannelIndex = 0;
  layoutBounds: Rect = { x: 0, y: 0, width: 1, height: 1 };
  allClippedDrawRect: Rect = { x: 0, y: 0, width: 0, height: 0 };
  matrixForMask = new Matrix44();
  matrixForDraw = new Matrix44();

  constructor(maskIndices: Int32Array) {
    this.clippingIdList = maskIndices;
    this.clippingIdCount = maskIndices.length;
  }
}

const COLOR_CHANNEL_COUNT = 4;
const CLIPPING_MASK_MAX_COUNT_ON_DEFAULT = 36;
const CHANNEL_COLORS: ReadonlyArray<{ r: number; g: number; b: number; a: number }> = [
  { r: 1, g: 0, b: 0, a: 0 },
  { r: 0, g: 1, b: 0, a: 0 },
  { r: 0, g: 0, b: 1, a: 0 },
  { r: 0, g: 0, b: 0, a: 1 },
];

/**
 * Builds per-frame clipping contexts (mask layout, bounds and matrices).
 */
class ClippingManager {
  readonly contextsForMask: ClippingContext[] = [];
  contextsForDraw: (ClippingContext | null)[] = [];
  clippingMaskBufferSize = 256;

  initialize(model: Cubism5Model): void {
    this.contextsForMask.length = 0;
    const drawableCount = model.getDrawableCount();
    const masks = model.getDrawableMasks();
    const maskCounts = model.getDrawableMaskCounts();
    this.contextsForDraw = new Array(drawableCount).fill(null);

    for (let i = 0; i < drawableCount; ++i) {
      if (maskCounts[i] <= 0) continue;
      let context = this.findSameClip(masks[i]);
      if (!context) {
        context = new ClippingContext(masks[i]);
        this.contextsForMask.push(context);
      }
      context.clippedDrawableIndices.push(i);
      this.contextsForDraw[i] = context;
    }
  }

  private findSameClip(drawableMasks: Int32Array): ClippingContext | null {
    for (const context of this.contextsForMask) {
      if (context.clippingIdCount !== drawableMasks.length) continue;
      let sameCount = 0;
      for (let j = 0; j < context.clippingIdCount; ++j) {
        const clipId = context.clippingIdList[j];
        for (let k = 0; k < drawableMasks.length; ++k) {
          if (drawableMasks[k] === clipId) {
            sameCount++;
            break;
          }
        }
      }
      if (sameCount === context.clippingIdCount) return context;
    }
    return null;
  }

  /** Compute the total bounds of all drawables clipped by each context. */
  calcBounds(model: Cubism5Model): number {
    let usingClipCount = 0;
    for (const cc of this.contextsForMask) {
      let minX = Number.MAX_VALUE;
      let minY = Number.MAX_VALUE;
      let maxX = -Number.MAX_VALUE;
      let maxY = -Number.MAX_VALUE;

      for (const drawableIndex of cc.clippedDrawableIndices) {
        const vertexCount = model.getDrawableVertexCount(drawableIndex);
        const vertices = model.getDrawableVertices(drawableIndex);
        let any = false;
        for (let v = 0; v < vertexCount; ++v) {
          const x = vertices[v * 2];
          const y = vertices[v * 2 + 1];
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          any = true;
        }
        if (!any) continue;
      }

      if (minX === Number.MAX_VALUE) {
        cc.allClippedDrawRect = { x: 0, y: 0, width: 0, height: 0 };
        cc.isUsing = false;
        continue;
      }
      cc.isUsing = true;
      cc.allClippedDrawRect = {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
      usingClipCount++;
    }
    return usingClipCount;
  }

  /** Distribute contexts over RGBA channels and tiles of the mask buffer. */
  setupLayoutBounds(usingClipCount: number): void {
    if (usingClipCount <= 0 || usingClipCount > CLIPPING_MASK_MAX_COUNT_ON_DEFAULT) {
      for (const cc of this.contextsForMask) {
        cc.layoutChannelIndex = 0;
        cc.layoutBounds = { x: 0, y: 0, width: 1, height: 1 };
      }
      return;
    }

    const layoutCountMaxValue = 9;
    const countPerSheetDiv = Math.ceil(usingClipCount / COLOR_CHANNEL_COUNT);
    const divCount = Math.floor(countPerSheetDiv / COLOR_CHANNEL_COUNT);
    const modCount = countPerSheetDiv % COLOR_CHANNEL_COUNT;

    let curClipIndex = 0;
    for (let channelIndex = 0; channelIndex < COLOR_CHANNEL_COUNT; ++channelIndex) {
      const layoutCount = divCount + (channelIndex < modCount ? 1 : 0);
      if (layoutCount === 0) continue;

      if (layoutCount === 1) {
        const cc = this.contextsForMask[curClipIndex++];
        if (!cc) break;
        cc.layoutChannelIndex = channelIndex;
        cc.layoutBounds = { x: 0, y: 0, width: 1, height: 1 };
      } else if (layoutCount === 2) {
        for (let i = 0; i < layoutCount; ++i) {
          const cc = this.contextsForMask[curClipIndex++];
          if (!cc) break;
          cc.layoutChannelIndex = channelIndex;
          const xpos = Math.floor(i % 2);
          cc.layoutBounds = { x: xpos * 0.5, y: 0, width: 0.5, height: 1 };
        }
      } else if (layoutCount <= 4) {
        for (let i = 0; i < layoutCount; ++i) {
          const cc = this.contextsForMask[curClipIndex++];
          if (!cc) break;
          cc.layoutChannelIndex = channelIndex;
          const xpos = Math.floor(i % 2);
          const ypos = Math.floor(i / 2);
          cc.layoutBounds = { x: xpos * 0.5, y: ypos * 0.5, width: 0.5, height: 0.5 };
        }
      } else if (layoutCount <= layoutCountMaxValue) {
        for (let i = 0; i < layoutCount; ++i) {
          const cc = this.contextsForMask[curClipIndex++];
          if (!cc) break;
          cc.layoutChannelIndex = channelIndex;
          const xpos = Math.floor(i % 3);
          const ypos = Math.floor(i / 3);
          cc.layoutBounds = { x: xpos / 3.0, y: ypos / 3.0, width: 1 / 3, height: 1 / 3 };
        }
      } else {
        logger.error(`Cubism5: unsupported mask count ${usingClipCount}`);
        for (let i = 0; i < layoutCount; ++i) {
          const cc = this.contextsForMask[curClipIndex++];
          if (!cc) break;
          cc.layoutChannelIndex = 0;
          cc.layoutBounds = { x: 0, y: 0, width: 1, height: 1 };
        }
      }
    }
  }

  /** Compute matrixForMask / matrixForDraw for one context. */
  setupContextMatrices(cc: ClippingContext): void {
    const margin = 0.05;
    const lb = cc.layoutBounds;
    const rect = cc.allClippedDrawRect;

    const tmpBounds: Rect = {
      x: rect.x - rect.width * margin,
      y: rect.y - rect.height * margin,
      width: rect.width + rect.width * margin * 2,
      height: rect.height + rect.height * margin * 2,
    };

    const scaleX = tmpBounds.width === 0 ? 0 : lb.width / tmpBounds.width;
    const scaleY = tmpBounds.height === 0 ? 0 : lb.height / tmpBounds.height;

    // matrixForMask: model coords -> layout [0,1] -> NDC [-1,1]
    const m = cc.matrixForMask;
    m.loadIdentity();
    m.translateRelative(-1.0, -1.0);
    m.scaleRelative(2.0, 2.0);
    m.translateRelative(lb.x, lb.y);
    m.scaleRelative(scaleX, scaleY);
    m.translateRelative(-tmpBounds.x, -tmpBounds.y);

    // matrixForDraw: model coords -> mask texture uv [0,1]
    const d = cc.matrixForDraw;
    d.loadIdentity();
    d.translateRelative(lb.x, lb.y);
    d.scaleRelative(scaleX, scaleY);
    d.translateRelative(-tmpBounds.x, -tmpBounds.y);
  }
}

// ------------------------------------------------------------------ programs

interface ProgramSet {
  program: WebGLProgram;
  attributePosition: number;
  attributeTexCoord: number;
  uniformMatrix: number;
  uniformClipMatrix: number;
  uniformBaseColor: number;
  uniformChannelFlag: number;
  uniformMultiplyColor: number;
  uniformScreenColor: number;
  samplerTexture0: number;
  samplerTexture1: number;
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return shader;
}

// ------------------------------------------------------------------ renderer

/**
 * Renders one Cubism5Model with a WebGL2 context.
 */
export class Cubism5Renderer {
  private readonly gl: WebGL2RenderingContext;

  private programNormal: ProgramSet | null = null;
  private programMasked: ProgramSet | null = null;
  private programMaskedInverted: ProgramSet | null = null;
  private programMask: ProgramSet | null = null;

  private vertexBuffer: WebGLBuffer | null = null;
  private uvBuffer: WebGLBuffer | null = null;
  private indexBuffer: WebGLBuffer | null = null;

  private maskFrameBuffer: WebGLFramebuffer | null = null;
  private maskTexture: WebGLTexture | null = null;

  private clippingManager: ClippingManager | null = null;
  private sortedDrawableIndices: number[] = [];

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  private createProgram(vertSrc: string, fragSrc: string): ProgramSet {
    const gl = this.gl;
    const program = gl.createProgram();
    if (!program) throw new Error('Failed to create program');
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`Program link failed: ${log}`);
    }
    return {
      program,
      attributePosition: gl.getAttribLocation(program, 'a_position'),
      attributeTexCoord: gl.getAttribLocation(program, 'a_texCoord'),
      uniformMatrix: gl.getUniformLocation(program, 'u_matrix') as number,
      uniformClipMatrix: gl.getUniformLocation(program, 'u_clipMatrix') as number,
      uniformBaseColor: gl.getUniformLocation(program, 'u_baseColor') as number,
      uniformChannelFlag: gl.getUniformLocation(program, 'u_channelFlag') as number,
      uniformMultiplyColor: gl.getUniformLocation(program, 'u_multiplyColor') as number,
      uniformScreenColor: gl.getUniformLocation(program, 'u_screenColor') as number,
      samplerTexture0: gl.getUniformLocation(program, 's_texture0') as number,
      samplerTexture1: gl.getUniformLocation(program, 's_texture1') as number,
    };
  }

  /** Create shader programs, GL buffers and (when needed) the mask FBO. */
  initialize(model: Cubism5Model): void {
    const gl = this.gl;

    this.programNormal = this.createProgram(VERT_NORMAL, FRAG_NORMAL);
    this.programMasked = this.createProgram(VERT_MASKED, FRAG_MASKED);
    this.programMaskedInverted = this.createProgram(VERT_MASKED, FRAG_MASKED_INVERTED);
    this.programMask = this.createProgram(VERT_SETUP_MASK, FRAG_SETUP_MASK);

    this.vertexBuffer = gl.createBuffer();
    this.uvBuffer = gl.createBuffer();
    this.indexBuffer = gl.createBuffer();

    // Clipping
    const usesMask = (() => {
      const maskCounts = model.getDrawableMaskCounts();
      for (let i = 0; i < maskCounts.length; ++i) {
        if (maskCounts[i] > 0) return true;
      }
      return false;
    })();

    if (usesMask) {
      this.clippingManager = new ClippingManager();
      this.clippingManager.initialize(model);

      const size = this.clippingManager.clippingMaskBufferSize;
      this.maskTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);

      this.maskFrameBuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskFrameBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.maskTexture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    this.sortedDrawableIndices = new Array(model.getDrawableCount());
  }

  release(): void {
    const gl = this.gl;
    for (const set of [this.programNormal, this.programMasked, this.programMaskedInverted, this.programMask]) {
      if (set) gl.deleteProgram(set.program);
    }
    this.programNormal = this.programMasked = this.programMaskedInverted = this.programMask = null;
    if (this.vertexBuffer) gl.deleteBuffer(this.vertexBuffer);
    if (this.uvBuffer) gl.deleteBuffer(this.uvBuffer);
    if (this.indexBuffer) gl.deleteBuffer(this.indexBuffer);
    this.vertexBuffer = this.uvBuffer = this.indexBuffer = null;
    if (this.maskFrameBuffer) gl.deleteFramebuffer(this.maskFrameBuffer);
    if (this.maskTexture) gl.deleteTexture(this.maskTexture);
    this.maskFrameBuffer = null;
    this.maskTexture = null;
    this.clippingManager = null;
  }

  /** Render one frame of the model. */
  drawModel(model: Cubism5Model, mvp: Matrix44, textures: TextureManager): void {
    const gl = this.gl;
    if (!this.programNormal) return;

    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.colorMask(true, true, true, true);

    if (this.clippingManager && this.maskFrameBuffer) {
      this.drawClippingMasks(model, textures);
    }

    // sort drawables by render order
    const renderOrders = model.getDrawableRenderOrders();
    const count = model.getDrawableCount();
    const indices = this.sortedDrawableIndices;
    for (let i = 0; i < count; ++i) indices[i] = i;
    indices.sort((a, b) => renderOrders[a] - renderOrders[b]);

    for (let i = 0; i < count; ++i) {
      const drawableIndex = indices[i];
      if (!model.isDrawableVisible(drawableIndex)) continue;

      const clipContext = this.clippingManager ? this.clippingManager.contextsForDraw[drawableIndex] : null;
      const masked = clipContext != null && clipContext.isUsing && this.maskTexture != null;
      const inverted = model.isDrawableInvertedMask(drawableIndex);

      const program = masked
        ? inverted
          ? this.programMaskedInverted!
          : this.programMasked!
        : this.programNormal;

      gl.useProgram(program.program);
      this.bindMesh(model, drawableIndex, program);

      // blend mode
      if (model.isDrawableAdditiveBlend(drawableIndex)) {
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      } else if (model.isDrawableMultiplicativeBlend(drawableIndex)) {
        gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      } else {
        gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }

      // culling
      if (model.isDrawableDoubleSided(drawableIndex)) {
        gl.disable(gl.CULL_FACE);
      } else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
      }
      gl.frontFace(gl.CCW);

      // textures
      const textureNo = model.getDrawableTextureIndex(drawableIndex);
      const texture = textures.get(textureNo);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture ?? null);
      gl.uniform1i(program.samplerTexture0, 0);

      // uniforms
      gl.uniformMatrix4fv(program.uniformMatrix, false, mvp.getArray());
      const opacity = model.getDrawableOpacity(drawableIndex) * model.modelOpacity;
      gl.uniform4f(program.uniformBaseColor, 1.0, 1.0, 1.0, opacity);
      const multiplyColor = model.getDrawableMultiplyColor(drawableIndex);
      gl.uniform4f(program.uniformMultiplyColor, multiplyColor.r, multiplyColor.g, multiplyColor.b, multiplyColor.a);
      const screenColor = model.getDrawableScreenColor(drawableIndex);
      gl.uniform4f(program.uniformScreenColor, screenColor.r, screenColor.g, screenColor.b, screenColor.a);

      if (masked && clipContext) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
        gl.uniform1i(program.samplerTexture1, 1);
        gl.uniformMatrix4fv(program.uniformClipMatrix, false, clipContext.matrixForDraw.getArray());
        const channel = CHANNEL_COLORS[clipContext.layoutChannelIndex];
        gl.uniform4f(program.uniformChannelFlag, channel.r, channel.g, channel.b, channel.a);
      }

      gl.drawElements(gl.TRIANGLES, model.getDrawableVertexIndexCount(drawableIndex), gl.UNSIGNED_SHORT, 0);
    }

    gl.useProgram(null);
    gl.disable(gl.CULL_FACE);
  }

  private bindMesh(model: Cubism5Model, drawableIndex: number, program: ProgramSet): void {
    const gl = this.gl;

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, model.getDrawableVertices(drawableIndex), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(program.attributePosition);
    gl.vertexAttribPointer(program.attributePosition, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, model.getDrawableVertexUvs(drawableIndex), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(program.attributeTexCoord);
    gl.vertexAttribPointer(program.attributeTexCoord, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.getDrawableVertexIndices(drawableIndex), gl.DYNAMIC_DRAW);
  }

  /** Render all clipping mask groups into the offscreen mask buffer. */
  private drawClippingMasks(model: Cubism5Model, textures: TextureManager): void {
    const gl = this.gl;
    const manager = this.clippingManager!;

    const usingClipCount = manager.calcBounds(model);
    if (usingClipCount <= 0) return;

    manager.setupLayoutBounds(usingClipCount);
    for (const cc of manager.contextsForMask) {
      if (cc.isUsing) manager.setupContextMatrices(cc);
    }

    const size = manager.clippingMaskBufferSize;
    const lastViewport = gl.getParameter(gl.VIEWPORT) as Int32Array;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskFrameBuffer);
    gl.viewport(0, 0, size, size);
    gl.clearColor(1.0, 1.0, 1.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const maskProgram = this.programMask!;
    gl.useProgram(maskProgram.program);
    gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);

    for (const cc of manager.contextsForMask) {
      if (!cc.isUsing) continue;
      const channel = CHANNEL_COLORS[cc.layoutChannelIndex];
      const lb = cc.layoutBounds;

      gl.uniformMatrix4fv(maskProgram.uniformClipMatrix, false, cc.matrixForMask.getArray());
      gl.uniform4f(maskProgram.uniformChannelFlag, channel.r, channel.g, channel.b, channel.a);
      gl.uniform4f(
        maskProgram.uniformBaseColor,
        lb.x * 2.0 - 1.0,
        lb.y * 2.0 - 1.0,
        (lb.x + lb.width) * 2.0 - 1.0,
        (lb.y + lb.height) * 2.0 - 1.0
      );

      for (let i = 0; i < cc.clippingIdCount; ++i) {
        const maskDrawableIndex = cc.clippingIdList[i];

        this.bindMesh(model, maskDrawableIndex, maskProgram);

        if (model.isDrawableDoubleSided(maskDrawableIndex)) {
          gl.disable(gl.CULL_FACE);
        } else {
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.BACK);
        }
        gl.frontFace(gl.CCW);

        const textureNo = model.getDrawableTextureIndex(maskDrawableIndex);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures.get(textureNo) ?? null);
        gl.uniform1i(maskProgram.samplerTexture0, 0);

        gl.drawElements(gl.TRIANGLES, model.getDrawableVertexIndexCount(maskDrawableIndex), gl.UNSIGNED_SHORT, 0);
      }
    }

    gl.useProgram(null);
    gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(lastViewport[0], lastViewport[1], lastViewport[2], lastViewport[3]);
  }
}
