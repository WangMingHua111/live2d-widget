/**
 * @file Texture loading for the Cubism 5 runtime.
 * @module runtime/cubism5/textures
 */
/**
 * Loads model textures into WebGL with premultiplied alpha and mipmaps,
 * matching the Cubism SDK's default (premultiplied) pipeline.
 */
export declare class TextureManager {
    private readonly gl;
    private readonly textures;
    constructor(gl: WebGL2RenderingContext);
    load(index: number, url: string): Promise<WebGLTexture>;
    get(index: number): WebGLTexture | undefined;
    release(): void;
}
