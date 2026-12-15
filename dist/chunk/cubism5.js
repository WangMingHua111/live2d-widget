/*!
 * Live2D Widget
 * https://github.com/stevenjoezhang/live2d-widget
 */
import{c as e,W as t}from"./waifu-tips.js";class i{constructor(){this.delegate=null,this.canvas=null,this.capabilities={motions:{},expressions:[]}}async load(i,s,a){const o=i.ownerDocument.createElement("canvas");o.id="live2d",o.width=800,o.height=800,i.appendChild(o),this.canvas=o,this.capabilities=e(5,a);const{AppDelegate:n}=await(import("./index2.js")),l=new n;this.delegate=l;try{if(l.initialize(),!l.subdelegates.at(0))throw new t("WEBGL_UNAVAILABLE","WebGL2 is not available for the Cubism 5 model");await l.loadModel(s),l.run()}catch(e){if(this.destroy(),e instanceof t)throw e;throw new t("MODEL_LOAD_FAILED",`Failed to load Cubism 5 model ${s}`,{cause:e})}return this.capabilities}playMotion(e,t){return this.delegate?this.delegate.playMotion(e,t):"motion-not-found"}setExpression(e){return this.delegate?this.delegate.setExpression(e):"expression-not-found"}destroy(){try{this.delegate?.release()}catch{}this.delegate=null,this.canvas?.remove(),this.canvas=null}}export{i as Cubism5Runtime};
//# sourceMappingURL=cubism5.js.map
