export class AppDelegate extends LAppDelegate {
    _drawFrameId: number;
    _readyTimer: number;
    _released: boolean;
    loadModel(modelSettingPath: any): Promise<void>;
    waitForModel(manager: any): Promise<any>;
    playMotion(group: any, index: any): "started" | "motion-not-found";
    setExpression(name: any): "started" | "expression-not-found";
    currentModel(): LAppModel;
    stop(): void;
    get subdelegates(): import("@framework/type/csmvector").csmVector<LAppSubdelegate>;
}
import { LAppDelegate } from '@demo/lappdelegate.js';
import { LAppModel } from '@demo/lappmodel.js';
import { LAppSubdelegate } from '@demo/lappsubdelegate.js';
