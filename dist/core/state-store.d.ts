/**
 * @file Persistent UI state (repository over localStorage).
 * @module core/state-store
 */
/**
 * Keys kept compatible with previous releases so returning visitors keep
 * their model selection and quit state.
 */
export declare const STORAGE_KEYS: {
    readonly modelId: "modelId";
    readonly modelTexturesId: "modelTexturesId";
    readonly waifuDisplay: "waifu-display";
    readonly waifuDisabled: "waifu-disabled";
};
/**
 * Safe wrapper around localStorage. Every access is guarded because
 * localStorage may throw in private browsing modes or sandboxed frames.
 */
export declare class StateStore {
    private get storage();
    getNumber(key: string, fallback: number): number;
    setNumber(key: string, value: number): void;
    getString(key: string): string | null;
    setString(key: string, value: string): void;
    remove(key: string): void;
}
