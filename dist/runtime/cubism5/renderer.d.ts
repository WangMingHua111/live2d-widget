import { Matrix44 } from './math.js';
import { Cubism5Model } from './model.js';
import { TextureManager } from './textures.js';
/**
 * Renders one Cubism5Model with a WebGL2 context.
 */
export declare class Cubism5Renderer {
    private readonly gl;
    private programNormal;
    private programMasked;
    private programMaskedInverted;
    private programMask;
    private vertexBuffer;
    private uvBuffer;
    private indexBuffer;
    private maskFrameBuffer;
    private maskTexture;
    private clippingManager;
    private sortedDrawableIndices;
    constructor(gl: WebGL2RenderingContext);
    private createProgram;
    /** Create shader programs, GL buffers and (when needed) the mask FBO. */
    initialize(model: Cubism5Model): void;
    release(): void;
    /** Render one frame of the model. */
    drawModel(model: Cubism5Model, mvp: Matrix44, textures: TextureManager): void;
    private bindMesh;
    /** Render all clipping mask groups into the offscreen mask buffer. */
    private drawClippingMasks;
}
