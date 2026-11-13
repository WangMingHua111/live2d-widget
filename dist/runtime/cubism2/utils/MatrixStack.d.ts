/**
 *
 *  You can modify and use this source freely
 *  only for the development of application related Live2D.
 *
 *  (c) Live2D Inc. All rights reserved.
 */
declare class MatrixStack {
    private static matrixStack;
    private static depth;
    private static currentMatrix;
    private static tmp;
    static reset(): void;
    static loadIdentity(): void;
    static push(): void;
    static pop(): void;
    static getMatrix(): number[];
    static multMatrix(matNew: number[]): void;
}
export default MatrixStack;
