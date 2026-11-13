/**
 * @file Texture loading for the Cubism 5 runtime.
 * @module runtime/cubism5/textures
 */

import logger from '../../core/logger.js';
import { loadImage } from '../../core/resources.js';

/**
 * Loads model textures into WebGL with premultiplied alpha and mipmaps,
 * matching the Cubism SDK's default (premultiplied) pipeline.
 */
export class TextureManager {
  private readonly gl: WebGL2RenderingContext;
  private readonly textures = new Map<number, WebGLTexture>();

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  async load(index: number, url: string): Promise<WebGLTexture> {
    const gl = this.gl;
    const image = await loadImage(url);

    const texture = gl.createTexture();
    if (!texture) {
      throw new Error('Failed to create WebGL texture.');
    }
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindTexture(gl.TEXTURE_2D, null);

    this.textures.set(index, texture);
    return texture;
  }

  get(index: number): WebGLTexture | undefined {
    return this.textures.get(index);
  }

  release(): void {
    for (const texture of this.textures.values()) {
      this.gl.deleteTexture(texture);
    }
    this.textures.clear();
    logger.trace('Cubism5 textures released');
  }
}
