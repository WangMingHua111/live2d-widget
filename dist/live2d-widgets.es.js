/*!
* Live2D Widget v2.0.0
* https://github.com/stevenjoezhang/live2d-widget
*/
// src/core/logger.ts
var e = {
	error: 0,
	warn: 1,
	info: 2,
	trace: 3
}, t = class {
	constructor(e = "info") {
		this.level = e;
	}
	setLevel(e) {
		e && (this.level = e);
	}
	getLevel() {
		return this.level;
	}
	shouldLog(t) {
		return e[t] <= e[this.level];
	}
	error(e, ...t) {
		this.shouldLog("error") && console.error("[Live2D Widget][ERROR]", e, ...t);
	}
	warn(e, ...t) {
		this.shouldLog("warn") && console.warn("[Live2D Widget][WARN]", e, ...t);
	}
	info(e, ...t) {
		this.shouldLog("info") && console.log("[Live2D Widget][INFO]", e, ...t);
	}
	trace(e, ...t) {
		this.shouldLog("trace") && console.log("[Live2D Widget][TRACE]", e, ...t);
	}
}, n = new t(), r = {
	modelId: "modelId",
	modelTexturesId: "modelTexturesId",
	waifuDisplay: "waifu-display",
	waifuDisabled: "waifu-disabled"
}, i = class {
	get storage() {
		try {
			return window.localStorage;
		} catch (e) {
			return null;
		}
	}
	getNumber(e, t) {
		var n;
		let r = (n = this.storage) == null ? void 0 : n.getItem(e);
		if (r == null) return t;
		let i = parseInt(r, 10);
		return Number.isNaN(i) ? t : i;
	}
	setNumber(e, t) {
		try {
			var r;
			(r = this.storage) == null || r.setItem(e, String(t));
		} catch (e) {
			n.warn("StateStore.setNumber failed", e);
		}
	}
	getString(e) {
		try {
			var t, n;
			return (t = (n = this.storage) == null ? void 0 : n.getItem(e)) == null ? null : t;
		} catch (e) {
			return null;
		}
	}
	setString(e, t) {
		try {
			var r;
			(r = this.storage) == null || r.setItem(e, t);
		} catch (e) {
			n.warn("StateStore.setString failed", e);
		}
	}
	remove(e) {
		try {
			var t;
			(t = this.storage) == null || t.removeItem(e);
		} catch (e) {
			n.warn("StateStore.remove failed", e);
		}
	}
}, a = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 512\"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path d=\"M96 64a64 64 0 1 1 128 0A64 64 0 1 1 96 64zm48 320l0 96c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-192.2L59.1 321c-14.4 9.4-33.8 5.2-43.1-10S-4.5 287 4.9 278l39.9-63.3C69.7 176 113.2 160 160 160s90.3 16 115.2 54.7L315.1 287c9.4 15.2 4.9 34.7-10 44.1s-34.7 4.9-44.1-10L240 287.8 240 480c0 17.7-14.3 32-32 32s-32-14.3-32-32l0-96-32 0z\"/></svg>", o = class {
	constructor() {
		this.elements = null, this.toggleEl = null;
	}
	mount() {
		return document.body.insertAdjacentHTML("beforeend", "<div id=\"waifu\">\n         <div id=\"waifu-tips\"></div>\n         <div id=\"waifu-canvas\">\n           <canvas id=\"live2d\" width=\"800\" height=\"800\"></canvas>\n         </div>\n       </div>"), this.elements = {
			root: document.getElementById("waifu"),
			tips: document.getElementById("waifu-tips"),
			canvasWrap: document.getElementById("waifu-canvas"),
			canvas: document.getElementById("live2d"),
			toggle: this.toggleEl
		}, this.elements;
	}
	mountToggle(e) {
		document.body.insertAdjacentHTML("beforeend", `<div id="waifu-toggle">${a}</div>`);
		let t = document.getElementById("waifu-toggle");
		return t.addEventListener("click", e), this.toggleEl = t, this.elements && (this.elements.toggle = t), t;
	}
	get() {
		return this.elements;
	}
	activate() {
		var e;
		(e = this.elements) == null || e.root.classList.add("waifu-active");
	}
	hide(e = !0) {
		var t;
		let n = (t = this.elements) == null ? void 0 : t.root;
		n && (n.classList.remove("waifu-active"), e ? setTimeout(() => n.classList.add("waifu-hidden"), 3e3) : n.classList.add("waifu-hidden"));
	}
	show() {
		var e;
		let t = (e = this.elements) == null ? void 0 : e.root;
		t && (t.classList.remove("waifu-hidden"), setTimeout(() => t.classList.add("waifu-active"), 0));
	}
	showToggle() {
		var e;
		(e = this.toggleEl) == null || e.classList.add("waifu-toggle-active");
	}
	hideToggle() {
		var e;
		(e = this.toggleEl) == null || e.classList.remove("waifu-toggle-active");
	}
	destroy() {
		var e, t;
		(e = this.elements) == null || (e = e.root) == null || e.remove(), (t = this.toggleEl) == null || t.remove(), this.elements = null, this.toggleEl = null;
	}
}, s = class {
	constructor() {
		this.handlers = /* @__PURE__ */ new Map();
	}
	on(e, t) {
		let n = this.handlers.get(e);
		return n || (n = /* @__PURE__ */ new Set(), this.handlers.set(e, n)), n.add(t), () => this.off(e, t);
	}
	once(e, t) {
		let n = (r) => {
			this.off(e, n), t(r);
		};
		return this.on(e, n);
	}
	off(e, t) {
		var n;
		(n = this.handlers.get(e)) == null || n.delete(t);
	}
	emit(e, t) {
		let n = this.handlers.get(e);
		if (n) for (let e of Array.from(n)) e(t);
	}
	clear(e) {
		e === void 0 ? this.handlers.clear() : this.handlers.delete(e);
	}
}, c = /* @__PURE__ */ new Set(), l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
function d(e, t) {
	return t === "js" && c.has(e) ? Promise.resolve(e) : new Promise((n, r) => {
		let i;
		t === "css" ? (i = document.createElement("link"), i.rel = "stylesheet", i.href = e) : (i = document.createElement("script"), i.src = e), i.onload = () => {
			t === "js" && c.add(e), n(e);
		}, i.onerror = () => r(/* @__PURE__ */ Error(`Failed to load resource: ${e}`)), document.head.appendChild(i);
	});
}
async function f(e, t = !0) {
	if (t && l.has(e)) return l.get(e);
	let r;
	try {
		let t = await fetch(e);
		if (!t.ok) return n.warn(`fetchJson: HTTP ${t.status} for ${e}`), null;
		r = await t.json();
	} catch (t) {
		return n.warn(`fetchJson failed for ${e}`, t), null;
	}
	return t && l.set(e, r), r;
}
async function p(e) {
	let t = u.get(e);
	if (t) return t;
	let n = await fetch(e);
	if (!n.ok) throw Error(`Failed to fetch ${e}: HTTP ${n.status}`);
	let r = await n.arrayBuffer();
	return u.set(e, r), r;
}
function m(e) {
	return new Promise((t, n) => {
		let r = new Image();
		r.crossOrigin = "anonymous", r.onload = () => t(r), r.onerror = () => n(/* @__PURE__ */ Error(`Failed to load image: ${e}`)), r.src = e;
	});
}
// src/runtime/cubism2/Live2DFramework.ts
var h = class {
	constructor() {
		this.live2DModel = null, this.modelMatrix = null, this.eyeBlink = null, this.physics = null, this.pose = null, this.initialized = !1, this.updating = !1, this.alpha = 1, this.accAlpha = 0, this.lipSync = !1, this.lipSyncValue = 0, this.accelX = 0, this.accelY = 0, this.accelZ = 0, this.dragX = 0, this.dragY = 0, this.startTimeMSec = null;
		let e = ne();
		this.mainMotionManager = new e(), this.expressionManager = new e(), this.motions = {}, this.expressions = {}, this.isTexLoaded = !1;
	}
	getModelMatrix() {
		return this.modelMatrix;
	}
	setAlpha(e) {
		e > .999 && (e = 1), e < .001 && (e = 0), this.alpha = e;
	}
	getAlpha() {
		return this.alpha;
	}
	isInitialized() {
		return this.initialized;
	}
	setInitialized(e) {
		this.initialized = e;
	}
	isUpdating() {
		return this.updating;
	}
	setUpdating(e) {
		this.updating = e;
	}
	getLive2DModel() {
		return this.live2DModel;
	}
	setLipSync(e) {
		this.lipSync = e;
	}
	setLipSyncValue(e) {
		this.lipSyncValue = e;
	}
	setAccel(e, t, n) {
		this.accelX = e, this.accelY = t, this.accelZ = n;
	}
	setDrag(e, t) {
		this.dragX = e, this.dragY = t;
	}
	getMainMotionManager() {
		return this.mainMotionManager;
	}
	getExpressionManager() {
		return this.expressionManager;
	}
	loadModelData(e, t) {
		let r = T.getPlatformManager();
		n.info("Load model : " + e), r.loadLive2DModel(e, (e) => {
			this.live2DModel = e, this.live2DModel.saveParam(), Live2D.getError() == 0 ? (this.modelMatrix = new te(this.live2DModel.getCanvasWidth(), this.live2DModel.getCanvasHeight()), this.modelMatrix.setWidth(2), this.modelMatrix.setCenterPosition(0, 0), t(this.live2DModel)) : n.error("Error : Failed to loadModelData().");
		});
	}
	loadTexture(e, t, r) {
		g++;
		let i = T.getPlatformManager();
		n.info("Load Texture : " + t), i.loadTexture(this.live2DModel, e, t, () => {
			g--, g == 0 && (this.isTexLoaded = !0), typeof r == "function" && r();
		});
	}
	loadMotion(e, t, r) {
		let i = T.getPlatformManager();
		n.trace("Load Motion : " + t);
		let a = null;
		i.loadBytes(t, (t) => {
			a = Live2DMotion.loadMotion(t), e != null && (this.motions[e] = a), r(a);
		});
	}
	loadExpression(e, t, r) {
		let i = T.getPlatformManager();
		n.trace("Load Expression : " + t), i.loadBytes(t, (t) => {
			e != null && (this.expressions[e] = v().loadJson(t)), typeof r == "function" && r();
		});
	}
	loadPose(e, t) {
		let r = T.getPlatformManager();
		n.trace("Load Pose : " + e);
		try {
			r.loadBytes(e, (e) => {
				this.pose = ie.load(e), typeof t == "function" && t();
			});
		} catch (e) {
			n.warn(e);
		}
	}
	loadPhysics(e) {
		let t = T.getPlatformManager();
		n.trace("Load Physics : " + e);
		try {
			t.loadBytes(e, (e) => {
				this.physics = re.load(e);
			});
		} catch (e) {
			n.warn(e);
		}
	}
	hitTestSimple(e, t, n) {
		let r = this.live2DModel.getDrawDataIndex(e);
		if (r < 0) return !1;
		let i = this.live2DModel.getTransformedPoints(r), a = this.live2DModel.getCanvasWidth(), o = 0, s = this.live2DModel.getCanvasHeight(), c = 0;
		for (let e = 0; e < i.length; e += 2) {
			let t = i[e], n = i[e + 1];
			t < a && (a = t), t > o && (o = t), n < s && (s = n), n > c && (c = n);
		}
		let l = this.modelMatrix.invertTransformX(t), u = this.modelMatrix.invertTransformY(n);
		return a <= l && l <= o && s <= u && u <= c;
	}
}, g = 0, _ = null;
function v() {
	if (_) return _;
	class e extends AMotion {
		constructor() {
			super(), this.paramList = [];
		}
		static loadJson(t) {
			let n = new e(), r = T.getPlatformManager().jsonParseFromBytes(t);
			if (n.setFadeIn(parseInt(r.fade_in) > 0 ? parseInt(r.fade_in) : 1e3), n.setFadeOut(parseInt(r.fade_out) > 0 ? parseInt(r.fade_out) : 1e3), r.params == null) return n;
			let i = r.params, a = i.length;
			n.paramList = [];
			for (let t = 0; t < a; t++) {
				let r = i[t], a = r.id.toString(), o = parseFloat(r.val), s = r.calc == null ? "add" : r.calc.toString(), c = s === "mult" ? e.TYPE_MULT : s === "set" ? e.TYPE_SET : e.TYPE_ADD;
				if (c == e.TYPE_ADD) {
					let e = r.def == null ? 0 : parseFloat(r.def);
					o -= e;
				} else if (c == e.TYPE_MULT) {
					let e = r.def == null ? 1 : parseFloat(r.def);
					e == 0 && (e = 1), o /= e;
				}
				let l = new y();
				l.id = a, l.type = c, l.value = o, n.paramList.push(l);
			}
			return n;
		}
		updateParamExe(t, n, r, i) {
			for (let n = this.paramList.length - 1; n >= 0; --n) {
				let i = this.paramList[n];
				i.type == e.TYPE_ADD ? t.addToParamFloat(i.id, i.value, r) : i.type == e.TYPE_MULT ? t.multParamFloat(i.id, i.value, r) : i.type == e.TYPE_SET && t.setParamFloat(i.id, i.value, r);
			}
		}
	}
	return e.EXPRESSION_DEFAULT = "DEFAULT", e.TYPE_SET = 0, e.TYPE_ADD = 1, e.TYPE_MULT = 2, _ = e, _;
}
function y() {
	this.id = "", this.type = -1, this.value = null;
}
var ee = class {
	constructor() {
		this.nextBlinkTime = null, this.stateStartTime = null, this.blinkIntervalMsec = null, this.eyeState = b.STATE_FIRST, this.blinkIntervalMsec = 4e3, this.closingMotionMsec = 100, this.closedMotionMsec = 50, this.openingMotionMsec = 150, this.closeIfZero = !0, this.eyeID_L = "PARAM_EYE_L_OPEN", this.eyeID_R = "PARAM_EYE_R_OPEN";
	}
	calcNextBlink() {
		return UtSystem.getUserTimeMSec() + Math.random() * (2 * this.blinkIntervalMsec - 1);
	}
	setInterval(e) {
		this.blinkIntervalMsec = e;
	}
	setEyeMotion(e, t, n) {
		this.closingMotionMsec = e, this.closedMotionMsec = t, this.openingMotionMsec = n;
	}
	updateParam(e) {
		let t = UtSystem.getUserTimeMSec(), n, r;
		switch (this.eyeState) {
			case b.STATE_CLOSING:
				r = (t - this.stateStartTime) / this.closingMotionMsec, r >= 1 && (r = 1, this.eyeState = b.STATE_CLOSED, this.stateStartTime = t), n = 1 - r;
				break;
			case b.STATE_CLOSED:
				r = (t - this.stateStartTime) / this.closedMotionMsec, r >= 1 && (this.eyeState = b.STATE_OPENING, this.stateStartTime = t), n = 0;
				break;
			case b.STATE_OPENING:
				r = (t - this.stateStartTime) / this.openingMotionMsec, r >= 1 && (r = 1, this.eyeState = b.STATE_INTERVAL, this.nextBlinkTime = this.calcNextBlink()), n = r;
				break;
			case b.STATE_INTERVAL:
				this.nextBlinkTime < t && (this.eyeState = b.STATE_CLOSING, this.stateStartTime = t), n = 1;
				break;
			case b.STATE_FIRST:
			default: this.eyeState = b.STATE_INTERVAL, this.nextBlinkTime = this.calcNextBlink(), n = 1;
		}
		this.closeIfZero || (n = -n), e.setParamFloat(this.eyeID_L, n), e.setParamFloat(this.eyeID_R, n);
	}
}, b = () => {};
b.STATE_FIRST = "STATE_FIRST", b.STATE_INTERVAL = "STATE_INTERVAL", b.STATE_CLOSING = "STATE_CLOSING", b.STATE_CLOSED = "STATE_CLOSED", b.STATE_OPENING = "STATE_OPENING";
var x = class e {
	constructor() {
		this.tr = /* @__PURE__ */ new Float32Array(16), this.identity();
	}
	static mul(e, t, n) {
		let r = [
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0,
			0
		], i, a, o;
		for (i = 0; i < 4; i++) for (a = 0; a < 4; a++) for (o = 0; o < 4; o++) r[i + a * 4] += e[i + o * 4] * t[o + a * 4];
		for (i = 0; i < 16; i++) n[i] = r[i];
	}
	identity() {
		for (let e = 0; e < 16; e++) this.tr[e] = +(e % 5 == 0);
	}
	getArray() {
		return this.tr;
	}
	getCopyMatrix() {
		return new Float32Array(this.tr);
	}
	setMatrix(e) {
		if (this.tr != null && this.tr.length == this.tr.length) for (let t = 0; t < 16; t++) this.tr[t] = e[t];
	}
	getScaleX() {
		return this.tr[0];
	}
	getScaleY() {
		return this.tr[5];
	}
	transformX(e) {
		return this.tr[0] * e + this.tr[12];
	}
	transformY(e) {
		return this.tr[5] * e + this.tr[13];
	}
	invertTransformX(e) {
		return (e - this.tr[12]) / this.tr[0];
	}
	invertTransformY(e) {
		return (e - this.tr[13]) / this.tr[5];
	}
	multTranslate(t, n) {
		let r = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			t,
			n,
			0,
			1
		];
		e.mul(r, this.tr, this.tr);
	}
	translate(e, t) {
		this.tr[12] = e, this.tr[13] = t;
	}
	translateX(e) {
		this.tr[12] = e;
	}
	translateY(e) {
		this.tr[13] = e;
	}
	multScale(t, n) {
		let r = [
			t,
			0,
			0,
			0,
			0,
			n,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		];
		e.mul(r, this.tr, this.tr);
	}
	scale(e, t) {
		this.tr[0] = e, this.tr[5] = t;
	}
}, te = class extends x {
	constructor(e, t) {
		super(), this.width = e, this.height = t;
	}
	setPosition(e, t) {
		this.translate(e, t);
	}
	setCenterPosition(e, t) {
		let n = this.width * this.getScaleX(), r = this.height * this.getScaleY();
		this.translate(e - n / 2, t - r / 2);
	}
	top(e) {
		this.setY(e);
	}
	bottom(e) {
		let t = this.height * this.getScaleY();
		this.translateY(e - t);
	}
	left(e) {
		this.setX(e);
	}
	right(e) {
		let t = this.width * this.getScaleX();
		this.translateX(e - t);
	}
	centerX(e) {
		let t = this.width * this.getScaleX();
		this.translateX(e - t / 2);
	}
	centerY(e) {
		let t = this.height * this.getScaleY();
		this.translateY(e - t / 2);
	}
	setX(e) {
		this.translateX(e);
	}
	setY(e) {
		this.translateY(e);
	}
	setHeight(e) {
		let t = e / this.height, n = -t;
		this.scale(t, n);
	}
	setWidth(e) {
		let t = e / this.width, n = -t;
		this.scale(t, n);
	}
}, S = null;
function ne() {
	if (S) return S;
	class e extends MotionQueueManager {
		constructor() {
			super(), this.currentPriority = null, this.reservePriority = null, this.super = MotionQueueManager.prototype;
		}
		getCurrentPriority() {
			return this.currentPriority;
		}
		getReservePriority() {
			return this.reservePriority;
		}
		reserveMotion(e) {
			return this.reservePriority >= e || this.currentPriority >= e ? !1 : (this.reservePriority = e, !0);
		}
		setReservePriority(e) {
			this.reservePriority = e;
		}
		updateParam(e) {
			let t = MotionQueueManager.prototype.updateParam.call(this, e);
			return this.isFinished() && (this.currentPriority = 0), t;
		}
		startMotionPrio(e, t) {
			return t == this.reservePriority && (this.reservePriority = 0), this.currentPriority = t, this.startMotion(e, !1);
		}
	}
	return S = e, S;
}
var re = class e {
	constructor() {
		this.physicsList = [], this.startTimeMSec = UtSystem.getUserTimeMSec();
	}
	static load(t) {
		let n = new e(), r = T.getPlatformManager().jsonParseFromBytes(t).physics_hair, i = r.length;
		for (let e = 0; e < i; e++) {
			let t = r[e], i = new PhysicsHair(), a = t.setup, o = parseFloat(a.length), s = parseFloat(a.regist), c = parseFloat(a.mass);
			i.setup(o, s, c);
			let l = t.src, u = l.length;
			for (let e = 0; e < u; e++) {
				let t = l[e], n = t.id, r = PhysicsHair.Src.SRC_TO_X, a = t.ptype;
				a === "x" ? r = PhysicsHair.Src.SRC_TO_X : a === "y" ? r = PhysicsHair.Src.SRC_TO_Y : a === "angle" ? r = PhysicsHair.Src.SRC_TO_G_ANGLE : UtDebug.error("live2d", "Invalid parameter:PhysicsHair.Src");
				let o = parseFloat(t.scale), s = parseFloat(t.weight);
				i.addSrcParam(r, n, o, s);
			}
			let d = t.targets, f = d.length;
			for (let e = 0; e < f; e++) {
				let t = d[e], n = t.id, r = PhysicsHair.Target.TARGET_FROM_ANGLE, a = t.ptype;
				a === "angle" ? r = PhysicsHair.Target.TARGET_FROM_ANGLE : a === "angle_v" ? r = PhysicsHair.Target.TARGET_FROM_ANGLE_V : UtDebug.error("live2d", "Invalid parameter:PhysicsHair.Target");
				let o = parseFloat(t.scale), s = parseFloat(t.weight);
				i.addTargetParam(r, n, o, s);
			}
			n.physicsList.push(i);
		}
		return n;
	}
	updateParam(e) {
		let t = UtSystem.getUserTimeMSec() - this.startTimeMSec;
		for (let n = 0; n < this.physicsList.length; n++) this.physicsList[n].update(e, t);
	}
}, ie = class e {
	constructor() {
		this.lastTime = 0, this.lastModel = null, this.partsGroups = [];
	}
	static load(t) {
		let n = new e(), r = T.getPlatformManager().jsonParseFromBytes(t).parts_visible, i = r.length;
		for (let e = 0; e < i; e++) {
			let t = r[e].group, i = t.length, a = [];
			for (let e = 0; e < i; e++) {
				let n = t[e], r = new C(n.id);
				if (a[e] = r, n.link == null) continue;
				let i = n.link, o = i.length;
				r.link = [];
				for (let e = 0; e < o; e++) {
					let t = new C(i[e]);
					r.link.push(t);
				}
			}
			n.partsGroups.push(a);
		}
		return n;
	}
	updateParam(e) {
		if (e == null) return;
		e != this.lastModel && this.initParam(e), this.lastModel = e;
		let t = UtSystem.getUserTimeMSec(), n = this.lastTime == 0 ? 0 : (t - this.lastTime) / 1e3;
		this.lastTime = t, n < 0 && (n = 0);
		for (let t = 0; t < this.partsGroups.length; t++) this.normalizePartsOpacityGroup(e, this.partsGroups[t], n), this.copyOpacityOtherParts(e, this.partsGroups[t]);
	}
	initParam(e) {
		if (e != null) for (let t = 0; t < this.partsGroups.length; t++) {
			let n = this.partsGroups[t];
			for (let t = 0; t < n.length; t++) {
				n[t].initIndex(e);
				let r = n[t].partsIndex, i = n[t].paramIndex;
				if (r < 0) continue;
				let a = e.getParamFloat(i) != 0;
				if (e.setPartsOpacity(r, +!!a), e.setParamFloat(i, +!!a), n[t].link != null) for (let r = 0; r < n[t].link.length; r++) n[t].link[r].initIndex(e);
			}
		}
	}
	normalizePartsOpacityGroup(e, t, n) {
		let r = -1, i = 1, a = .5, o = .15;
		for (let a = 0; a < t.length; a++) {
			let o = t[a].partsIndex, s = t[a].paramIndex;
			if (!(o < 0) && e.getParamFloat(s) != 0) {
				if (r >= 0) break;
				r = a, i = e.getPartsOpacity(o), i += n / .5, i > 1 && (i = 1);
			}
		}
		r < 0 && (r = 0, i = 1);
		for (let n = 0; n < t.length; n++) {
			let s = t[n].partsIndex;
			if (!(s < 0)) {
				if (r == n) e.setPartsOpacity(s, i);
				else {
					let t = e.getPartsOpacity(s), n;
					n = i < a ? i * -.5 / a + 1 : (1 - i) * a / .5, (1 - n) * (1 - i) > o && (n = 1 - o / (1 - i)), t > n && (t = n), e.setPartsOpacity(s, t);
				}
			}
		}
	}
	copyOpacityOtherParts(e, t) {
		for (let n = 0; n < t.length; n++) {
			let r = t[n];
			if (r.link == null || r.partsIndex < 0) continue;
			let i = e.getPartsOpacity(r.partsIndex);
			for (let t = 0; t < r.link.length; t++) {
				let n = r.link[t];
				n.partsIndex < 0 || e.setPartsOpacity(n.partsIndex, i);
			}
		}
	}
}, C = class {
	constructor(e) {
		this.paramIndex = -1, this.partsIndex = -1, this.link = null, this.id = e;
	}
	initIndex(e) {
		this.paramIndex = e.getParamIndex("VISIBLE:" + this.id), this.partsIndex = e.getPartsDataIndex(PartsDataID.getID(this.id)), e.setParamFloat(this.paramIndex, 1);
	}
}, w = class e {
	constructor() {
		this.EPSILON = .01, this.faceTargetX = 0, this.faceTargetY = 0, this.faceX = 0, this.faceY = 0, this.faceVX = 0, this.faceVY = 0, this.lastTimeSec = 0;
	}
	setPoint(e, t) {
		this.faceTargetX = e, this.faceTargetY = t;
	}
	getX() {
		return this.faceX;
	}
	getY() {
		return this.faceY;
	}
	update() {
		let t = 40 / 7.5 / e.FRAME_RATE;
		if (this.lastTimeSec == 0) {
			this.lastTimeSec = UtSystem.getUserTimeMSec();
			return;
		}
		let n = UtSystem.getUserTimeMSec(), r = (n - this.lastTimeSec) * e.FRAME_RATE / 1e3;
		this.lastTimeSec = n;
		let i = .15 * e.FRAME_RATE, a = r * t / i, o = this.faceTargetX - this.faceX, s = this.faceTargetY - this.faceY;
		if (Math.abs(o) <= this.EPSILON && Math.abs(s) <= this.EPSILON) return;
		let c = Math.sqrt(o * o + s * s), l = t * o / c, u = t * s / c, d = l - this.faceVX, f = u - this.faceVY, p = Math.sqrt(d * d + f * f);
		(p < -a || p > a) && (d *= a / p, f *= a / p), this.faceVX += d, this.faceVY += f;
		{
			let e = .5 * (Math.sqrt(a * a + 16 * a * c - 8 * a * c) - a), t = Math.sqrt(this.faceVX * this.faceVX + this.faceVY * this.faceVY);
			t > e && (this.faceVX *= e / t, this.faceVY *= e / t);
		}
		this.faceX += this.faceVX, this.faceY += this.faceVY;
	}
};
w.FRAME_RATE = 30;
var ae = class extends x {
	constructor() {
		super(), this.screenLeft = null, this.screenRight = null, this.screenTop = null, this.screenBottom = null, this.maxLeft = null, this.maxRight = null, this.maxTop = null, this.maxBottom = null, this.max = Number.MAX_VALUE, this.min = 0;
	}
	getMaxScale() {
		return this.max;
	}
	getMinScale() {
		return this.min;
	}
	setMaxScale(e) {
		this.max = e;
	}
	setMinScale(e) {
		this.min = e;
	}
	isMaxScale() {
		return this.getScaleX() == this.max;
	}
	isMinScale() {
		return this.getScaleX() == this.min;
	}
	adjustTranslate(e, t) {
		this.tr[0] * this.maxLeft + (this.tr[12] + e) > this.screenLeft && (e = this.screenLeft - this.tr[0] * this.maxLeft - this.tr[12]), this.tr[0] * this.maxRight + (this.tr[12] + e) < this.screenRight && (e = this.screenRight - this.tr[0] * this.maxRight - this.tr[12]), this.tr[5] * this.maxTop + (this.tr[13] + t) < this.screenTop && (t = this.screenTop - this.tr[5] * this.maxTop - this.tr[13]), this.tr[5] * this.maxBottom + (this.tr[13] + t) > this.screenBottom && (t = this.screenBottom - this.tr[5] * this.maxBottom - this.tr[13]);
		let n = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			e,
			t,
			0,
			1
		];
		x.mul(n, this.tr, this.tr);
	}
	adjustScale(e, t, n) {
		let r = n * this.tr[0];
		r < this.min ? this.tr[0] > 0 && (n = this.min / this.tr[0]) : r > this.max && this.tr[0] > 0 && (n = this.max / this.tr[0]);
		let i = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			e,
			t,
			0,
			1
		], a = [
			n,
			0,
			0,
			0,
			0,
			n,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		], o = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			-e,
			-t,
			0,
			1
		];
		x.mul(o, this.tr, this.tr), x.mul(a, this.tr, this.tr), x.mul(i, this.tr, this.tr);
	}
	setScreenRect(e, t, n, r) {
		this.screenLeft = e, this.screenRight = t, this.screenTop = r, this.screenBottom = n;
	}
	setMaxScreenRect(e, t, n, r) {
		this.maxLeft = e, this.maxRight = t, this.maxTop = r, this.maxBottom = n;
	}
	getScreenLeft() {
		return this.screenLeft;
	}
	getScreenRight() {
		return this.screenRight;
	}
	getScreenBottom() {
		return this.screenBottom;
	}
	getScreenTop() {
		return this.screenTop;
	}
	getMaxLeft() {
		return this.maxLeft;
	}
	getMaxRight() {
		return this.maxRight;
	}
	getMaxBottom() {
		return this.maxBottom;
	}
	getMaxTop() {
		return this.maxTop;
	}
}, T = class e {
	static getPlatformManager() {
		return e.platformManager;
	}
	static setPlatformManager(t) {
		e.platformManager = t;
	}
};
T.platformManager = null;
// src/runtime/cubism2/LAppDefine.ts
var E = {
	VIEW_MAX_SCALE: 1.5,
	VIEW_MIN_SCALE: 1,
	VIEW_LOGICAL_LEFT: -1,
	VIEW_LOGICAL_RIGHT: 1,
	VIEW_LOGICAL_MAX_LEFT: -2,
	VIEW_LOGICAL_MAX_RIGHT: 2,
	VIEW_LOGICAL_MAX_BOTTOM: -2,
	VIEW_LOGICAL_MAX_TOP: 2,
	PRIORITY_NONE: 0,
	PRIORITY_IDLE: 1,
	PRIORITY_NORMAL: 2,
	PRIORITY_FORCE: 3,
	MOTION_GROUP_IDLE: "idle",
	MOTION_GROUP_TAP_BODY: "tap_body",
	MOTION_GROUP_FLICK_HEAD: "flick_head",
	MOTION_GROUP_PINCH_IN: "pinch_in",
	MOTION_GROUP_PINCH_OUT: "pinch_out",
	MOTION_GROUP_SHAKE: "shake",
	HIT_AREA_HEAD: "head",
	HIT_AREA_BODY: "body"
}, D, O = class {
	static reset() {
		this.depth = 0;
	}
	static loadIdentity() {
		for (let e = 0; e < 16; e++) this.currentMatrix[e] = +(e % 5 == 0);
	}
	static push() {
		this.depth * 16;
		let e = (this.depth + 1) * 16;
		this.matrixStack.length < e + 16 && (this.matrixStack.length = e + 16);
		for (let t = 0; t < 16; t++) this.matrixStack[e + t] = this.currentMatrix[t];
		this.depth++;
	}
	static pop() {
		this.depth--, this.depth < 0 && (this.depth = 0);
		let e = this.depth * 16;
		for (let t = 0; t < 16; t++) this.currentMatrix[t] = this.matrixStack[e + t];
	}
	static getMatrix() {
		return this.currentMatrix;
	}
	static multMatrix(e) {
		let t, n, r;
		for (t = 0; t < 16; t++) this.tmp[t] = 0;
		for (t = 0; t < 4; t++) for (n = 0; n < 4; n++) for (r = 0; r < 4; r++) this.tmp[t + n * 4] += this.currentMatrix[t + r * 4] * e[r + n * 4];
		for (t = 0; t < 16; t++) this.currentMatrix[t] = this.tmp[t];
	}
};
D = O, D.matrixStack = [
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	1
], D.depth = 0, D.currentMatrix = [
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	1
], D.tmp = Array(16);
// src/runtime/cubism2/utils/ModelSettingJson.ts
var k = class {
	constructor() {
		this.NAME = "name", this.ID = "id", this.MODEL = "model", this.TEXTURES = "textures", this.HIT_AREAS = "hit_areas", this.HIT_AREAS_CUSTOM = "hit_areas_custom", this.PHYSICS = "physics", this.POSE = "pose", this.EXPRESSIONS = "expressions", this.MOTION_GROUPS = "motions", this.SOUND = "sound", this.FADE_IN = "fade_in", this.FADE_OUT = "fade_out", this.LAYOUT = "layout", this.INIT_PARAM = "init_param", this.INIT_PARTS_VISIBLE = "init_parts_visible", this.VALUE = "val", this.FILE = "file", this.json = {};
	}
	loadModelSetting(e, t) {
		T.getPlatformManager().loadBytes(e, (e) => {
			let n = String.fromCharCode.apply(null, new Uint8Array(e));
			this.json = JSON.parse(n), t();
		});
	}
	getTextureFile(e) {
		return this.json[this.TEXTURES] == null || this.json[this.TEXTURES][e] == null ? null : this.json[this.TEXTURES][e];
	}
	getModelFile() {
		return this.json[this.MODEL];
	}
	getTextureNum() {
		return this.json[this.TEXTURES] == null ? 0 : this.json[this.TEXTURES].length;
	}
	getHitAreaNum() {
		return this.json[this.HIT_AREAS] == null ? 0 : this.json[this.HIT_AREAS].length;
	}
	getHitAreaCustom() {
		return this.json[this.HIT_AREAS_CUSTOM];
	}
	getHitAreaID(e) {
		return this.json[this.HIT_AREAS] == null || this.json[this.HIT_AREAS][e] == null ? null : this.json[this.HIT_AREAS][e][this.ID];
	}
	getHitAreaName(e) {
		return this.json[this.HIT_AREAS] == null || this.json[this.HIT_AREAS][e] == null ? null : this.json[this.HIT_AREAS][e][this.NAME];
	}
	getPhysicsFile() {
		return this.json[this.PHYSICS];
	}
	getPoseFile() {
		return this.json[this.POSE];
	}
	getExpressionNum() {
		return this.json[this.EXPRESSIONS] == null ? 0 : this.json[this.EXPRESSIONS].length;
	}
	getExpressionFile(e) {
		return this.json[this.EXPRESSIONS] == null ? null : this.json[this.EXPRESSIONS][e][this.FILE];
	}
	getExpressionName(e) {
		return this.json[this.EXPRESSIONS] == null ? null : this.json[this.EXPRESSIONS][e][this.NAME];
	}
	getLayout() {
		return this.json[this.LAYOUT];
	}
	getInitParamNum() {
		return this.json[this.INIT_PARAM] == null ? 0 : this.json[this.INIT_PARAM].length;
	}
	getMotionNum(e) {
		return this.json[this.MOTION_GROUPS] == null || this.json[this.MOTION_GROUPS][e] == null ? 0 : this.json[this.MOTION_GROUPS][e].length;
	}
	getMotionFile(e, t) {
		return this.json[this.MOTION_GROUPS] == null || this.json[this.MOTION_GROUPS][e] == null || this.json[this.MOTION_GROUPS][e][t] == null ? null : this.json[this.MOTION_GROUPS][e][t][this.FILE];
	}
	getMotionSound(e, t) {
		return this.json[this.MOTION_GROUPS] == null || this.json[this.MOTION_GROUPS][e] == null || this.json[this.MOTION_GROUPS][e][t] == null || this.json[this.MOTION_GROUPS][e][t][this.SOUND] == null ? null : this.json[this.MOTION_GROUPS][e][t][this.SOUND];
	}
	getMotionFadeIn(e, t) {
		return this.json[this.MOTION_GROUPS] == null || this.json[this.MOTION_GROUPS][e] == null || this.json[this.MOTION_GROUPS][e][t] == null || this.json[this.MOTION_GROUPS][e][t][this.FADE_IN] == null ? 1e3 : this.json[this.MOTION_GROUPS][e][t][this.FADE_IN];
	}
	getMotionFadeOut(e, t) {
		return this.json[this.MOTION_GROUPS] == null || this.json[this.MOTION_GROUPS][e] == null || this.json[this.MOTION_GROUPS][e][t] == null || this.json[this.MOTION_GROUPS][e][t][this.FADE_OUT] == null ? 1e3 : this.json[this.MOTION_GROUPS][e][t][this.FADE_OUT];
	}
	getInitParamID(e) {
		return this.json[this.INIT_PARAM] == null || this.json[this.INIT_PARAM][e] == null ? null : this.json[this.INIT_PARAM][e][this.ID];
	}
	getInitParamValue(e) {
		return this.json[this.INIT_PARAM] == null || this.json[this.INIT_PARAM][e] == null ? NaN : this.json[this.INIT_PARAM][e][this.VALUE];
	}
	getInitPartsVisibleNum() {
		return this.json[this.INIT_PARTS_VISIBLE] == null ? 0 : this.json[this.INIT_PARTS_VISIBLE].length;
	}
	getInitPartsVisibleID(e) {
		return this.json[this.INIT_PARTS_VISIBLE] == null || this.json[this.INIT_PARTS_VISIBLE][e] == null ? null : this.json[this.INIT_PARTS_VISIBLE][e][this.ID];
	}
	getInitPartsVisibleValue(e) {
		return this.json[this.INIT_PARTS_VISIBLE] == null || this.json[this.INIT_PARTS_VISIBLE][e] == null ? NaN : this.json[this.INIT_PARTS_VISIBLE][e][this.VALUE];
	}
}, A = class extends h {
	constructor() {
		super(), this.modelHomeDir = "", this.modelSetting = null, this.tmpMatrix = [];
	}
	loadJSON(e) {
		let t = this.modelSetting;
		if (!t) return;
		let n = this.modelHomeDir + t.getModelFile();
		this.loadModelData(n, (n) => {
			for (let n = 0; n < t.getTextureNum(); n++) {
				let r = this.modelHomeDir + t.getTextureFile(n);
				this.loadTexture(n, r, () => {
					if (this.isTexLoaded) {
						if (t.getExpressionNum() > 0) {
							this.expressions = {};
							for (let e = 0; e < t.getExpressionNum(); e++) {
								let n = t.getExpressionName(e), r = this.modelHomeDir + t.getExpressionFile(e);
								this.loadExpression(n, r);
							}
						} else this.expressionManager = null, this.expressions = {};
						if (this.eyeBlink == null && (this.eyeBlink = new ee()), t.getPhysicsFile() == null ? this.physics = null : this.loadPhysics(this.modelHomeDir + t.getPhysicsFile()), t.getPoseFile() == null ? this.pose = null : this.loadPose(this.modelHomeDir + t.getPoseFile(), () => {
							this.pose && this.live2DModel && this.pose.updateParam(this.live2DModel);
						}), t.getLayout() != null) {
							let e = t.getLayout();
							e.width != null && this.modelMatrix.setWidth(e.width), e.height != null && this.modelMatrix.setHeight(e.height), e.x != null && this.modelMatrix.setX(e.x), e.y != null && this.modelMatrix.setY(e.y), e.center_x != null && this.modelMatrix.centerX(e.center_x), e.center_y != null && this.modelMatrix.centerY(e.center_y), e.top != null && this.modelMatrix.top(e.top), e.bottom != null && this.modelMatrix.bottom(e.bottom), e.left != null && this.modelMatrix.left(e.left), e.right != null && this.modelMatrix.right(e.right);
						}
						for (let e = 0; e < t.getInitParamNum(); e++) this.live2DModel.setParamFloat(t.getInitParamID(e), t.getInitParamValue(e));
						for (let e = 0; e < t.getInitPartsVisibleNum(); e++) this.live2DModel.setPartsOpacity(t.getInitPartsVisibleID(e), t.getInitPartsVisibleValue(e));
						this.live2DModel.saveParam(), this.preloadMotionGroup(E.MOTION_GROUP_IDLE), this.mainMotionManager.stopAllMotions(), this.setUpdating(!1), this.setInitialized(!0), typeof e == "function" && e();
					}
				});
			}
		});
	}
	async loadModelSetting(e, t) {
		this.setUpdating(!0), this.setInitialized(!1), this.modelHomeDir = e.substring(0, e.lastIndexOf("/") + 1), this.modelSetting = new k(), this.modelSetting.json = t, await new Promise((e) => this.loadJSON(() => e()));
	}
	load(e, t, n) {
		this.setUpdating(!0), this.setInitialized(!1), this.modelHomeDir = t.substring(0, t.lastIndexOf("/") + 1), this.modelSetting = new k(), this.modelSetting.loadModelSetting(t, () => {
			this.loadJSON(n);
		});
	}
	release(e) {
		let t = T.getPlatformManager();
		e.deleteTexture(t.texture);
	}
	preloadMotionGroup(e) {
		let t = this.modelSetting;
		if (t) for (let n = 0; n < t.getMotionNum(e); n++) {
			let r = t.getMotionFile(e, n);
			this.loadMotion(r, this.modelHomeDir + r, (r) => {
				r.setFadeIn(t.getMotionFadeIn(e, n)), r.setFadeOut(t.getMotionFadeOut(e, n));
			});
		}
	}
	update() {
		if (this.live2DModel == null) {
			n.error("Failed to update.");
			return;
		}
		let e = (UtSystem.getUserTimeMSec() - this.startTimeMSec) / 1e3 * 2 * Math.PI;
		this.mainMotionManager.isFinished() && this.startRandomMotion(E.MOTION_GROUP_IDLE, E.PRIORITY_IDLE), this.live2DModel.loadParam(), this.mainMotionManager.updateParam(this.live2DModel) || this.eyeBlink != null && this.eyeBlink.updateParam(this.live2DModel), this.live2DModel.saveParam(), this.expressionManager != null && this.expressions != null && !this.expressionManager.isFinished() && this.expressionManager.updateParam(this.live2DModel), this.live2DModel.addToParamFloat("PARAM_ANGLE_X", this.dragX * 30, 1), this.live2DModel.addToParamFloat("PARAM_ANGLE_Y", this.dragY * 30, 1), this.live2DModel.addToParamFloat("PARAM_ANGLE_Z", this.dragX * this.dragY * -30, 1), this.live2DModel.addToParamFloat("PARAM_BODY_ANGLE_X", this.dragX * 10, 1), this.live2DModel.addToParamFloat("PARAM_EYE_BALL_X", this.dragX, 1), this.live2DModel.addToParamFloat("PARAM_EYE_BALL_Y", this.dragY, 1), this.live2DModel.addToParamFloat("PARAM_ANGLE_X", Number(15 * Math.sin(e / 6.5345)), .5), this.live2DModel.addToParamFloat("PARAM_ANGLE_Y", Number(8 * Math.sin(e / 3.5345)), .5), this.live2DModel.addToParamFloat("PARAM_ANGLE_Z", Number(10 * Math.sin(e / 5.5345)), .5), this.live2DModel.addToParamFloat("PARAM_BODY_ANGLE_X", Number(4 * Math.sin(e / 15.5345)), .5), this.live2DModel.setParamFloat("PARAM_BREATH", Number(.5 + .5 * Math.sin(e / 3.2345)), 1), this.physics != null && this.physics.updateParam(this.live2DModel), this.lipSync == null && this.live2DModel.setParamFloat("PARAM_MOUTH_OPEN_Y", this.lipSyncValue), this.pose != null && this.pose.updateParam(this.live2DModel), this.live2DModel.update();
	}
	setRandomExpression() {
		let e = [];
		for (let t in this.expressions) e.push(t);
		let t = Math.floor(Math.random() * e.length);
		this.setExpression(e[t]);
	}
	startRandomMotion(e, t) {
		if (!this.modelSetting) return;
		let n = this.modelSetting.getMotionNum(e), r = Math.floor(Math.random() * n);
		this.startMotion(e, r, t);
	}
	startMotion(e, t, r) {
		let i = this.modelSetting.getMotionFile(e, t);
		if (i == null || i == "") return;
		if (r == E.PRIORITY_FORCE) this.mainMotionManager.setReservePriority(r);
		else if (!this.mainMotionManager.reserveMotion(r)) {
			n.trace("Motion is running.");
			return;
		}
		let a;
		this.motions[e] == null ? this.loadMotion(null, this.modelHomeDir + i, (n) => {
			a = n, this.setFadeInFadeOut(e, t, r, a);
		}) : (a = this.motions[e], this.setFadeInFadeOut(e, t, r, a));
	}
	setFadeInFadeOut(e, t, r, i) {
		if (!this.modelSetting) return;
		let a = this.modelSetting.getMotionFile(e, t);
		if (i.setFadeIn(this.modelSetting.getMotionFadeIn(e, t)), i.setFadeOut(this.modelSetting.getMotionFadeOut(e, t)), n.trace("Start motion : " + a), this.modelSetting.getMotionSound(e, t) == null) this.mainMotionManager.startMotionPrio(i, r);
		else {
			let a = this.modelSetting.getMotionSound(e, t), o = document.createElement("audio");
			o.src = this.modelHomeDir + a, n.trace("Start sound : " + a), o.play(), this.mainMotionManager.startMotionPrio(i, r);
		}
	}
	setExpression(e) {
		var t;
		let r = this.expressions[e];
		n.trace("Expression : " + e), (t = this.expressionManager) == null || t.startMotion(r, !1);
	}
	draw(e) {
		O.push(), O.multMatrix(this.modelMatrix.getArray()), this.tmpMatrix = O.getMatrix(), this.live2DModel.setMatrix(this.tmpMatrix), this.live2DModel.draw(), O.pop();
	}
	hitTest(e, t, n) {
		let r = this.modelSetting.getHitAreaNum();
		if (r == 0) {
			let r = this.modelSetting.getHitAreaCustom();
			if (r) {
				let i = r[e + "_x"], a = r[e + "_y"];
				if (t > Math.min(...i) && t < Math.max(...i) && n > Math.min(...a) && n < Math.max(...a)) return !0;
			}
		}
		for (let i = 0; i < r; i++) if (e == this.modelSetting.getHitAreaName(i)) {
			let e = this.modelSetting.getHitAreaID(i);
			return this.hitTestSimple(e, t, n);
		}
		return !1;
	}
}, oe = class {
	constructor() {
		this.cache = {};
	}
	loadBytes(e, t) {
		if (e in this.cache) return t(this.cache[e]);
		fetch(e).then((e) => e.arrayBuffer()).then((n) => {
			this.cache[e] = n, t(n);
		});
	}
	loadLive2DModel(e, t) {
		let n = null;
		this.loadBytes(e, (e) => {
			n = Live2DModelWebGL.loadModel(e), t(n);
		});
	}
	loadTexture(e, t, r, i) {
		let a = new Image();
		a.crossOrigin = "anonymous", a.src = r, a.onload = () => {
			let r = document.getElementById("live2d");
			if (!r) return n.error("Canvas live2d not found."), -1;
			let o = r.getContext("webgl2", {
				premultipliedAlpha: !0,
				preserveDrawingBuffer: !0
			});
			if (!o) return n.error("Failed to create WebGL context."), -1;
			let s = o.createTexture();
			if (!s) return n.error("Failed to generate gl texture name."), -1;
			e.isPremultipliedAlpha() == 0 && o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1), o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL, 1), o.activeTexture(o.TEXTURE0), o.bindTexture(o.TEXTURE_2D, s), o.texImage2D(o.TEXTURE_2D, 0, o.RGBA, o.RGBA, o.UNSIGNED_BYTE, a), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MAG_FILTER, o.LINEAR), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MIN_FILTER, o.LINEAR_MIPMAP_NEAREST), o.generateMipmap(o.TEXTURE_2D), e.setTexture(t, s), typeof i == "function" && i();
		}, a.onerror = () => {
			n.error("Failed to load image : " + r), typeof i == "function" && i();
		};
	}
	jsonParseFromBytes(e) {
		let t, n = new Uint8Array(e, 0, 3);
		return t = n[0] == 239 && n[1] == 187 && n[2] == 191 ? String.fromCharCode.apply(null, new Uint8Array(e, 3)) : String.fromCharCode.apply(null, new Uint8Array(e)), JSON.parse(t);
	}
}, se = class {
	constructor() {
		this.model = null, this.reloading = !1, Live2D.init(), T.setPlatformManager(new oe());
	}
	getModel() {
		return this.model;
	}
	releaseModel(e) {
		this.model && (this.model.release(e), this.model = null);
	}
	async changeModel(e, t) {
		return new Promise((n, r) => {
			if (this.reloading) return;
			this.reloading = !0;
			let i = this.model, a = new A();
			a.load(e, t, () => {
				i && i.release(e), this.model = a, this.reloading = !1, n();
			});
		});
	}
	async changeModelWithJSON(e, t, n) {
		if (this.reloading) return;
		this.reloading = !0;
		let r = this.model, i = new A();
		await i.loadModelSetting(t, n), r && r.release(e), this.model = i, this.reloading = !1;
	}
	setDrag(e, t) {
		this.model && this.model.setDrag(e, t);
	}
	maxScaleEvent() {
		n.trace("Max scale event."), this.model && this.model.startRandomMotion(E.MOTION_GROUP_PINCH_IN, E.PRIORITY_NORMAL);
	}
	minScaleEvent() {
		n.trace("Min scale event."), this.model && this.model.startRandomMotion(E.MOTION_GROUP_PINCH_OUT, E.PRIORITY_NORMAL);
	}
	tapEvent(e, t) {
		return n.trace("tapEvent view x:" + e + " y:" + t), this.model ? (this.model.hitTest(E.HIT_AREA_HEAD, e, t) ? (n.trace("Tap face."), this.model.setRandomExpression()) : this.model.hitTest(E.HIT_AREA_BODY, e, t) && (n.trace("Tap body."), this.model.startRandomMotion(E.MOTION_GROUP_TAP_BODY, E.PRIORITY_NORMAL)), !0) : !1;
	}
};
// src/runtime/cubism2/cubism2-model.ts
function ce(e, t, n, r, i, a) {
	let o = e - n, s = t - r, c, l;
	return c = o >= 0 ? o / (i - n) : o / n, l = s >= 0 ? s / (a - r) : s / r, {
		vx: c,
		vy: -l
	};
}
var le = class {
	constructor(e = null) {
		this._drawFrameId = null, this.live2DMgr = new se(), this.isDrawStart = !1, this.gl = null, this.canvas = null, this.events = e, this.dragMgr = null, this.viewMatrix = null, this.projMatrix = null, this.deviceToScreen = null, this.oldLen = 0, this._boundMouseEvent = this.mouseEvent.bind(this), this._boundTouchEvent = this.touchEvent.bind(this);
	}
	bindCanvasEvents() {
		this.canvas && (this.canvas.addEventListener("mousewheel", this._boundMouseEvent, !1), this.canvas.addEventListener("click", this._boundMouseEvent, !1), document.addEventListener("mousemove", this._boundMouseEvent, !1), document.addEventListener("mouseout", this._boundMouseEvent, !1), this.canvas.addEventListener("contextmenu", this._boundMouseEvent, !1), this.canvas.addEventListener("touchstart", this._boundTouchEvent, !1), this.canvas.addEventListener("touchend", this._boundTouchEvent, !1), this.canvas.addEventListener("touchmove", this._boundTouchEvent, !1));
	}
	unbindCanvasEvents() {
		this.canvas && (this.canvas.removeEventListener("mousewheel", this._boundMouseEvent, !1), this.canvas.removeEventListener("click", this._boundMouseEvent, !1), document.removeEventListener("mousemove", this._boundMouseEvent, !1), document.removeEventListener("mouseout", this._boundMouseEvent, !1), this.canvas.removeEventListener("contextmenu", this._boundMouseEvent, !1), this.canvas.removeEventListener("touchstart", this._boundTouchEvent, !1), this.canvas.removeEventListener("touchend", this._boundTouchEvent, !1), this.canvas.removeEventListener("touchmove", this._boundTouchEvent, !1));
	}
	async attach(e) {
		this.canvas = e, this.bindCanvasEvents();
		let t = e.width, r = e.height;
		this.dragMgr = new w();
		let i = r / t, a = E.VIEW_LOGICAL_LEFT, o = E.VIEW_LOGICAL_RIGHT, s = -i, c = i;
		this.viewMatrix = new ae(), this.viewMatrix.setScreenRect(a, o, s, c), this.viewMatrix.setMaxScreenRect(E.VIEW_LOGICAL_MAX_LEFT, E.VIEW_LOGICAL_MAX_RIGHT, E.VIEW_LOGICAL_MAX_BOTTOM, E.VIEW_LOGICAL_MAX_TOP), this.viewMatrix.setMaxScale(E.VIEW_MAX_SCALE), this.viewMatrix.setMinScale(E.VIEW_MIN_SCALE), this.projMatrix = new x(), this.projMatrix.multScale(1, t / r), this.deviceToScreen = new x(), this.deviceToScreen.multTranslate(-t / 2, -r / 2), this.deviceToScreen.multScale(2 / t, -2 / t), this.gl = e.getContext("webgl2", {
			premultipliedAlpha: !0,
			preserveDrawingBuffer: !0
		}), this.gl ? (Live2D.setGL(this.gl), this.gl.clearColor(0, 0, 0, 0)) : n.error("Failed to create WebGL context.");
	}
	async loadModel(e, t) {
		this.gl ? (await this.changeModelWithJSON(e, t), this.startDraw()) : n.error("attach() must succeed before loadModel().");
	}
	destroy() {
		this.unbindCanvasEvents(), this._drawFrameId && (window.cancelAnimationFrame(this._drawFrameId), this._drawFrameId = null), this.isDrawStart = !1;
		let e = this.live2DMgr;
		typeof e.release == "function" && e.release(), this.canvas = null, this.gl = null, this.events = null, this.dragMgr = null, this.viewMatrix = null, this.projMatrix = null, this.deviceToScreen = null;
	}
	startDraw() {
		if (!this.isDrawStart) {
			this.isDrawStart = !0;
			let e = () => {
				this.draw(), this._drawFrameId = window.requestAnimationFrame(e);
			};
			e();
		}
	}
	stopDraw() {
		this._drawFrameId && (window.cancelAnimationFrame(this._drawFrameId), this._drawFrameId = null), this.isDrawStart = !1;
	}
	draw() {
		if (!this.dragMgr || !this.gl || !this.projMatrix || !this.viewMatrix) return;
		O.reset(), O.loadIdentity(), this.dragMgr.update(), this.live2DMgr.setDrag(this.dragMgr.getX(), this.dragMgr.getY()), this.gl.clear(this.gl.COLOR_BUFFER_BIT), O.multMatrix(this.projMatrix.getArray()), O.multMatrix(this.viewMatrix.getArray()), O.push();
		let e = this.live2DMgr.getModel();
		e != null && (e.initialized && !e.updating && (e.update(), e.draw(this.gl)), O.pop());
	}
	async changeModel(e) {
		this.gl && await this.live2DMgr.changeModel(this.gl, e);
	}
	async changeModelWithJSON(e, t) {
		this.gl && await this.live2DMgr.changeModelWithJSON(this.gl, e, t);
	}
	modelScaling(e) {
		if (!this.viewMatrix) return;
		let t = this.viewMatrix.isMaxScale(), n = this.viewMatrix.isMinScale();
		this.viewMatrix.adjustScale(0, 0, e), t || this.viewMatrix.isMaxScale() && this.live2DMgr.maxScaleEvent(), n || this.viewMatrix.isMinScale() && this.live2DMgr.minScaleEvent();
	}
	modelTurnHead(e) {
		var t;
		if (!this.canvas || !this.dragMgr) return;
		let r = this.canvas.getBoundingClientRect(), { vx: i, vy: a } = ce(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2, window.innerWidth, window.innerHeight);
		if (n.trace("onMouseDown device( x:" + e.clientX + " y:" + e.clientY + " ) view( x:" + i + " y:" + a + ")"), this.dragMgr.setPoint(i, a), this.live2DMgr.tapEvent(i, a), (t = this.live2DMgr.model) != null && t.hitTest(E.HIT_AREA_BODY, i, a)) {
			var o;
			(o = this.events) == null || o.emit("tapBody", void 0);
		}
	}
	followPointer(e) {
		var t;
		if (!this.canvas || !this.dragMgr) return;
		let r = this.canvas.getBoundingClientRect(), { vx: i, vy: a } = ce(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2, window.innerWidth, window.innerHeight);
		if (n.trace("onMouseMove device( x:" + e.clientX + " y:" + e.clientY + " ) view( x:" + i + " y:" + a + ")"), this.dragMgr.setPoint(i, a), (t = this.live2DMgr.model) != null && t.hitTest(E.HIT_AREA_BODY, i, a)) {
			var o;
			(o = this.events) == null || o.emit("hoverBody", void 0);
		}
	}
	lookFront() {
		var e;
		(e = this.dragMgr) == null || e.setPoint(0, 0);
	}
	setDragTarget(e, t) {
		var n;
		(n = this.dragMgr) == null || n.setPoint(e, t);
	}
	mouseEvent(e) {
		e.preventDefault(), e.type == "mousewheel" ? e.wheelDelta > 0 ? this.modelScaling(1.1) : this.modelScaling(.9) : e.type == "click" || e.type == "contextmenu" ? this.modelTurnHead(e) : e.type == "mousemove" ? this.followPointer(e) : e.type == "mouseout" && this.lookFront();
	}
	touchEvent(e) {
		e.preventDefault();
		let t = e.touches[0];
		if (e.type == "touchstart") e.touches.length == 1 && this.modelTurnHead(t);
		else if (e.type == "touchmove") {
			if (this.followPointer(t), e.touches.length == 2) {
				let t = e.touches[0], n = e.touches[1], r = (t.pageX - n.pageX) ** 2 + (t.pageY - n.pageY) ** 2;
				this.oldLen - r < 0 ? this.modelScaling(1.025) : this.modelScaling(.975), this.oldLen = r;
			}
		} else e.type == "touchend" && this.lookFront();
	}
	transformViewX(e) {
		if (!this.deviceToScreen || !this.viewMatrix) return 0;
		let t = this.deviceToScreen.transformX(e);
		return this.viewMatrix.invertTransformX(t);
	}
	transformViewY(e) {
		if (!this.deviceToScreen || !this.viewMatrix) return 0;
		let t = this.deviceToScreen.transformY(e);
		return this.viewMatrix.invertTransformY(t);
	}
	transformScreenX(e) {
		var t, n;
		return (t = (n = this.deviceToScreen) == null ? void 0 : n.transformX(e)) == null ? 0 : t;
	}
	transformScreenY(e) {
		var t, n;
		return (t = (n = this.deviceToScreen) == null ? void 0 : n.transformY(e)) == null ? 0 : t;
	}
}, j = {
	idle: 1,
	normal: 2,
	force: 3
}, ue = class {
	constructor() {
		this.version = 2, this.events = new s(), this.model = new le(this.events);
	}
	async attach(e) {
		await this.model.attach(e);
	}
	async loadModel(e, t) {
		await this.model.loadModel(e, t);
	}
	async startMotion(e, t, n = "normal") {
		let r = this.model.live2DMgr.model;
		if (!r || !r.modelSetting) return !1;
		let i = e == null ? this.randomMotionGroup(r) : e;
		if (!i) return !1;
		let a = r.modelSetting.getMotionNum(i);
		if (a <= 0) return !1;
		let o = t == null ? Math.floor(Math.random() * a) : t;
		return o < 0 || o >= a ? !1 : (r.startMotion(i, o, j[n]), !0);
	}
	randomMotionGroup(e) {
		var t;
		let n = Object.keys((t = e.modelSetting.json.motions) == null ? {} : t).filter((t) => {
			var n;
			return t !== E.MOTION_GROUP_IDLE && ((n = e.modelSetting.json.motions[t]) == null ? void 0 : n.length) > 0;
		});
		return n.length ? n[Math.floor(Math.random() * n.length)] : "";
	}
	async setExpression(e) {
		let t = this.model.live2DMgr.model;
		t && (e ? t.setExpression(e) : t.setRandomExpression());
	}
	getMotionGroups() {
		var e, t;
		let n = (e = this.model.live2DMgr.model) == null || (e = e.modelSetting) == null ? void 0 : e.json;
		return Object.keys((t = n == null ? void 0 : n.motions) == null ? {} : t);
	}
	getExpressions() {
		var e, t;
		return Object.keys((e = (t = this.model.live2DMgr.model) == null ? void 0 : t.expressions) == null ? {} : e);
	}
	hitTest(e, t, n) {
		let r = this.model.live2DMgr.model;
		if (!r) return !1;
		let { vx: i, vy: a } = this.toViewCoords(t, n);
		return r.hitTest(e.toLowerCase(), i, a);
	}
	toViewCoords(e, t) {
		let n = this.model.canvas;
		if (!n) return {
			vx: 0,
			vy: 0
		};
		let r = n.getBoundingClientRect(), i = (e - r.left) / r.width * n.width, a = (t - r.top) / r.height * n.height;
		return {
			vx: this.model.transformViewX(i),
			vy: this.model.transformViewY(a)
		};
	}
	setDrag(e, t) {
		this.model.setDragTarget(e, t);
	}
	lookFront() {
		this.model.lookFront();
	}
	adjustScale(e) {
		this.model.modelScaling(e);
	}
	snapshot() {
		try {
			var e, t;
			return (e = (t = this.model.canvas) == null ? void 0 : t.toDataURL()) == null ? null : e;
		} catch (e) {
			return n.warn("snapshot failed", e), null;
		}
	}
	releaseModel() {
		this.model.stopDraw(), this.model.gl && this.model.live2DMgr.releaseModel(this.model.gl);
	}
	destroy() {
		this.model.destroy(), this.events.clear();
	}
}, de = class {
	constructor(e) {
		this.parameterIds = e, this.blinkingState = 0, this.nextBlinkingTime = 0, this.stateStartTimeSeconds = 0, this.blinkingIntervalSeconds = 4, this.closingSeconds = .1, this.closedSeconds = .05, this.openingSeconds = .15, this.userTimeSeconds = 0;
	}
	updateParameters(e, t) {
		this.userTimeSeconds += t;
		let n, r;
		switch (this.blinkingState) {
			case 2:
				r = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.closingSeconds, r >= 1 && (r = 1, this.blinkingState = 3, this.stateStartTimeSeconds = this.userTimeSeconds), n = 1 - r;
				break;
			case 3:
				r = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.closedSeconds, r >= 1 && (this.blinkingState = 4, this.stateStartTimeSeconds = this.userTimeSeconds), n = 0;
				break;
			case 4:
				r = (this.userTimeSeconds - this.stateStartTimeSeconds) / this.openingSeconds, r >= 1 && (r = 1, this.blinkingState = 1, this.nextBlinkingTime = this.determineNextBlinkingTiming()), n = r;
				break;
			case 1:
				this.nextBlinkingTime < this.userTimeSeconds && (this.blinkingState = 2, this.stateStartTimeSeconds = this.userTimeSeconds), n = 1;
				break;
			default: this.blinkingState = 1, this.nextBlinkingTime = this.determineNextBlinkingTiming(), n = 1;
		}
		for (let t of this.parameterIds) e.setParameterValueById(t, n);
	}
	determineNextBlinkingTiming() {
		let e = Math.random();
		return this.userTimeSeconds + e * (2 * this.blinkingIntervalSeconds - 1);
	}
}, fe = class e {
	constructor() {
		this.currentTime = 0, this.breathParameters = [];
	}
	static createDefault() {
		let t = new e();
		return t.breathParameters = [
			{
				parameterId: "ParamAngleX",
				offset: 0,
				peak: 15,
				cycle: 6.5345,
				weight: .5
			},
			{
				parameterId: "ParamAngleY",
				offset: 0,
				peak: 8,
				cycle: 3.5345,
				weight: .5
			},
			{
				parameterId: "ParamAngleZ",
				offset: 0,
				peak: 10,
				cycle: 5.5345,
				weight: .5
			},
			{
				parameterId: "ParamBodyAngleX",
				offset: 0,
				peak: 4,
				cycle: 15.5345,
				weight: .5
			},
			{
				parameterId: "ParamBreath",
				offset: .5,
				peak: .5,
				cycle: 3.2345,
				weight: 1
			}
		], t;
	}
	updateParameters(e, t) {
		this.currentTime += t;
		let n = this.currentTime * 2 * Math.PI;
		for (let t of this.breathParameters) e.addParameterValueById(t.parameterId, t.offset + t.peak * Math.sin(n / t.cycle), t.weight);
	}
}, M = 30, N = .01, pe = class {
	constructor() {
		this.faceTargetX = 0, this.faceTargetY = 0, this.faceX = 0, this.faceY = 0, this.faceVX = 0, this.faceVY = 0, this.lastTimeSeconds = 0, this.userTimeSeconds = 0;
	}
	set(e, t) {
		this.faceTargetX = e, this.faceTargetY = t;
	}
	getX() {
		return this.faceX;
	}
	getY() {
		return this.faceY;
	}
	update(e) {
		this.userTimeSeconds += e;
		let t = 4 / M;
		if (this.lastTimeSeconds === 0) {
			this.lastTimeSeconds = this.userTimeSeconds;
			return;
		}
		let n = (this.userTimeSeconds - this.lastTimeSeconds) * M;
		this.lastTimeSeconds = this.userTimeSeconds;
		let r = .15 * M, i = n * t / r, a = this.faceTargetX - this.faceX, o = this.faceTargetY - this.faceY;
		if (Math.abs(a) <= N && Math.abs(o) <= N) return;
		let s = Math.sqrt(a * a + o * o), c = t * a / s, l = t * o / s, u = c - this.faceVX, d = l - this.faceVY, f = Math.sqrt(u * u + d * d);
		(f < -i || f > i) && (u *= i / f, d *= i / f), this.faceVX += u, this.faceVY += d;
		{
			let e = .5 * (Math.sqrt(i * i + 16 * i * s - 8 * i * s) - i), t = Math.sqrt(this.faceVX * this.faceVX + this.faceVY * this.faceVY);
			t > e && (this.faceVX *= e / t, this.faceVY *= e / t);
		}
		this.faceX += this.faceVX, this.faceY += this.faceVY;
	}
};
function me(e, t, n) {
	e.addParameterValueById("ParamAngleX", 30 * t), e.addParameterValueById("ParamAngleY", 30 * n), e.addParameterValueById("ParamAngleZ", -30 * t * n), e.addParameterValueById("ParamBodyAngleX", 10 * t), e.addParameterValueById("ParamEyeBallX", t), e.addParameterValueById("ParamEyeBallY", n);
}
var he = class {
	constructor() {
		this.context = null, this.analyser = null, this.source = null, this.dataArray = null, this.currentUrl = "", this.volume = 1;
	}
	async play(e) {
		if (this.stop(), e) {
			this.currentUrl = e;
			try {
				let r = await fetch(e);
				if (!r.ok) {
					n.warn(`Lip sync: failed to fetch sound ${e}`);
					return;
				}
				let i = await r.arrayBuffer();
				if (!this.context) {
					var t;
					let e = (t = window.AudioContext) == null ? window.webkitAudioContext : t;
					if (!e) return;
					this.context = new e();
				}
				this.context.state === "suspended" && await this.context.resume().catch(() => void 0);
				let a = await this.context.decodeAudioData(i);
				this.analyser = this.context.createAnalyser(), this.analyser.fftSize = 512, this.dataArray = new Uint8Array(this.analyser.fftSize), this.source = this.context.createBufferSource(), this.source.buffer = a, this.source.connect(this.analyser), this.analyser.connect(this.context.destination), this.source.start(0), this.source.onended = () => {
					this.source = null;
				};
			} catch (t) {
				n.warn(`Lip sync: failed to play ${e}`, t);
			}
		}
	}
	stop() {
		if (this.source) {
			try {
				this.source.stop();
			} catch (e) {}
			this.source.disconnect(), this.source = null;
		}
		this.analyser && (this.analyser.disconnect(), this.analyser = null), this.dataArray = null, this.currentUrl = "";
	}
	getRms() {
		if (!this.analyser || !this.dataArray) return 0;
		this.analyser.getByteTimeDomainData(this.dataArray);
		let e = 0;
		for (let t = 0; t < this.dataArray.length; ++t) {
			let n = (this.dataArray[t] - 128) / 128;
			e += n * n;
		}
		let t = Math.sqrt(e / this.dataArray.length);
		return Math.min(1, t * 3) * this.volume;
	}
	apply(e, t) {
		let n = this.getRms();
		if (!(n <= 0)) for (let r of t) e.addParameterValueById(r, n);
	}
	release() {
		this.stop(), this.context && (this.context.close().catch(() => void 0), this.context = null);
	}
};
function P(e, t, n) {
	return e < t ? t : e > n ? n : e;
}
function F(e, t, n) {
	return P(e, t, n);
}
function I(e) {
	return e < 0 ? 0 : e > 1 ? 1 : .5 - .5 * Math.cos(e * Math.PI);
}
function L(e, t, n, r) {
	let i = Math.atan2(r, n) - Math.atan2(t, e);
	for (; i < -Math.PI;) i += Math.PI * 2;
	for (; i > Math.PI;) i -= Math.PI * 2;
	return i;
}
function ge(e) {
	return {
		x: Math.sin(e),
		y: Math.cos(e)
	};
}
function R(e) {
	if (e === 0) return e;
	let t = e, n = t < 0;
	n && (t = -t);
	let r;
	return t === Infinity ? r = Infinity : (r = Math.exp(Math.log(t) / 3), r = (t / (r * r) + 2 * r) / 3), n ? -r : r;
}
function _e(e, t, n) {
	return Math.abs(e) < 1e-5 ? Math.abs(t) < 1e-5 ? -n : -n / t : -(t + Math.sqrt(t * t - 4 * e * n)) / (2 * e);
}
function ve(e, t, n, r) {
	if (Math.abs(e) < 1e-5) return F(_e(t, n, r), 0, 1);
	let i = t / e, a = n / e, o = r / e, s = (3 * a - i * i) / 3, c = s / 3, l = (2 * i * i * i - 9 * i * a + 27 * o) / 27, u = l / 2, d = u * u + c * c * c, f = .5, p = .51;
	if (d < 0) {
		let e = -s / 3, t = e * e * e, n = Math.sqrt(t), r = F(-l / (2 * n), -1, 1), a = Math.acos(r), o = 2 * R(n), c = o * Math.cos(a / 3) - i / 3;
		if (Math.abs(c - f) < p) return F(c, 0, 1);
		let u = o * Math.cos((a + 2 * Math.PI) / 3) - i / 3;
		return Math.abs(u - f) < p ? F(u, 0, 1) : F(o * Math.cos((a + 4 * Math.PI) / 3) - i / 3, 0, 1);
	}
	if (d === 0) {
		let e;
		e = u < 0 ? R(-u) : -R(u);
		let t = 2 * e - i / 3;
		return Math.abs(t - f) < p ? F(t, 0, 1) : F(-e - i / 3, 0, 1);
	}
	let m = Math.sqrt(d);
	return F(R(m - u) - R(m + u) - i / 3, 0, 1);
}
var z = class e {
	constructor() {
		this.tr = /* @__PURE__ */ new Float32Array(16), this.loadIdentity();
	}
	static multiply(e, t, n) {
		let r = /* @__PURE__ */ new Float32Array(16);
		for (let n = 0; n < 4; ++n) for (let i = 0; i < 4; ++i) for (let a = 0; a < 4; ++a) r[i + n * 4] += e[a + n * 4] * t[i + a * 4];
		n.set(r);
	}
	loadIdentity() {
		this.tr.fill(0), this.tr[0] = this.tr[5] = this.tr[10] = this.tr[15] = 1;
	}
	setMatrix(e) {
		for (let t = 0; t < 16; ++t) this.tr[t] = e[t];
	}
	getArray() {
		return this.tr;
	}
	getScaleX() {
		return this.tr[0];
	}
	getScaleY() {
		return this.tr[5];
	}
	getTranslateX() {
		return this.tr[12];
	}
	getTranslateY() {
		return this.tr[13];
	}
	transformX(e) {
		return this.tr[0] * e + this.tr[12];
	}
	transformY(e) {
		return this.tr[5] * e + this.tr[13];
	}
	invertTransformX(e) {
		return (e - this.tr[12]) / this.tr[0];
	}
	invertTransformY(e) {
		return (e - this.tr[13]) / this.tr[5];
	}
	translateRelative(t, n) {
		let r = new Float32Array([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			t,
			n,
			0,
			1
		]);
		e.multiply(r, this.tr, this.tr);
	}
	translate(e, t) {
		this.tr[12] = e, this.tr[13] = t;
	}
	translateX(e) {
		this.tr[12] = e;
	}
	translateY(e) {
		this.tr[13] = e;
	}
	scaleRelative(t, n) {
		let r = new Float32Array([
			t,
			0,
			0,
			0,
			0,
			n,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		]);
		e.multiply(r, this.tr, this.tr);
	}
	scale(e, t) {
		this.tr[0] = e, this.tr[5] = t;
	}
	multiplyByMatrix(t) {
		e.multiply(t.getArray(), this.tr, this.tr);
	}
	clone() {
		let t = new e();
		return t.setMatrix(this.tr), t;
	}
}, ye = class extends z {
	constructor(e, t) {
		super(), this._width = e, this._height = t, this.setHeight(2);
	}
	setWidth(e) {
		let t = e / this._width;
		this.scale(t, t);
	}
	setHeight(e) {
		let t = e / this._height;
		this.scale(t, t);
	}
	setPosition(e, t) {
		this.translate(e, t);
	}
	setCenterPosition(e, t) {
		this.centerX(e), this.centerY(t);
	}
	top(e) {
		this.setY(e);
	}
	bottom(e) {
		let t = this._height * this.getScaleY();
		this.translateY(e - t);
	}
	left(e) {
		this.setX(e);
	}
	right(e) {
		let t = this._width * this.getScaleX();
		this.translateX(e - t);
	}
	centerX(e) {
		let t = this._width * this.getScaleX();
		this.translateX(e - t / 2);
	}
	centerY(e) {
		let t = this._height * this.getScaleY();
		this.translateY(e - t / 2);
	}
	setX(e) {
		this.translateX(e);
	}
	setY(e) {
		this.translateY(e);
	}
	setupFromLayout(e) {
		e && (e.width !== void 0 && this.setWidth(e.width), e.height !== void 0 && this.setHeight(e.height), e.x !== void 0 && this.setX(e.x), e.y !== void 0 && this.setY(e.y), e.center_x !== void 0 && this.centerX(e.center_x), e.center_y !== void 0 && this.centerY(e.center_y), e.top !== void 0 && this.top(e.top), e.bottom !== void 0 && this.bottom(e.bottom), e.left !== void 0 && this.left(e.left), e.right !== void 0 && this.right(e.right));
	}
}, be = class extends z {
	constructor(...e) {
		super(...e), this.maxScaleValue = Number.MAX_VALUE, this.minScaleValue = 0, this.screenLeft = 0, this.screenRight = 0, this.screenTop = 0, this.screenBottom = 0, this.maxLeft = 0, this.maxRight = 0, this.maxTop = 0, this.maxBottom = 0;
	}
	setMaxScale(e) {
		this.maxScaleValue = e;
	}
	setMinScale(e) {
		this.minScaleValue = e;
	}
	isMaxScale() {
		return this.getScaleX() >= this.maxScaleValue;
	}
	isMinScale() {
		return this.getScaleX() <= this.minScaleValue;
	}
	setScreenRect(e, t, n, r) {
		this.screenLeft = e, this.screenRight = t, this.screenTop = r, this.screenBottom = n;
	}
	setMaxScreenRect(e, t, n, r) {
		this.maxLeft = e, this.maxRight = t, this.maxTop = r, this.maxBottom = n;
	}
	adjustTranslate(e, t) {
		this.tr[0] * this.maxLeft + (this.tr[12] + e) > this.screenLeft && (e = this.screenLeft - this.tr[0] * this.maxLeft - this.tr[12]), this.tr[0] * this.maxRight + (this.tr[12] + e) < this.screenRight && (e = this.screenRight - this.tr[0] * this.maxRight - this.tr[12]), this.tr[5] * this.maxTop + (this.tr[13] + t) < this.screenTop && (t = this.screenTop - this.tr[5] * this.maxTop - this.tr[13]), this.tr[5] * this.maxBottom + (this.tr[13] + t) > this.screenBottom && (t = this.screenBottom - this.tr[5] * this.maxBottom - this.tr[13]);
		let n = new Float32Array([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			e,
			t,
			0,
			1
		]);
		z.multiply(n, this.tr, this.tr);
	}
	adjustScale(e, t, n) {
		let r = n * this.tr[0], i = n;
		r < this.minScaleValue ? this.tr[0] > 0 && (i = this.minScaleValue / this.tr[0]) : r > this.maxScaleValue && this.tr[0] > 0 && (i = this.maxScaleValue / this.tr[0]);
		let a = new Float32Array([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			e,
			t,
			0,
			1
		]), o = new Float32Array([
			i,
			0,
			0,
			0,
			0,
			i,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		]), s = new Float32Array([
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			-e,
			-t,
			0,
			1
		]);
		z.multiply(s, this.tr, this.tr), z.multiply(o, this.tr, this.tr), z.multiply(a, this.tr, this.tr);
	}
}, xe = class e {
	constructor(e, t) {
		this.parameterIndices = /* @__PURE__ */ new Map(), this.partIndices = /* @__PURE__ */ new Map(), this.drawableIndices = /* @__PURE__ */ new Map(), this.modelOpacity = 1, this.moc = e, this.coreModel = t, this.parameterValues = t.parameters.values, this.savedParameters = new Float32Array(t.parameters.count), this.saveParameters();
		let { parameters: n, parts: r, drawables: i } = t;
		for (let e = 0; e < n.count; ++e) this.parameterIndices.set(n.ids[e], e);
		for (let e = 0; e < r.count; ++e) this.partIndices.set(r.ids[e], e);
		for (let e = 0; e < i.count; ++e) this.drawableIndices.set(i.ids[e], e);
	}
	static create(t) {
		let n = Live2DCubismCore.Moc.fromArrayBuffer(t);
		if (!n) return null;
		let r = Live2DCubismCore.Model.fromMoc(n);
		return r ? new e(n, r) : (n._release(), null);
	}
	release() {
		this.coreModel.release(), this.moc._release();
	}
	getParameterCount() {
		return this.coreModel.parameters.count;
	}
	getParameterIndex(e) {
		var t;
		return (t = this.parameterIndices.get(e)) == null ? -1 : t;
	}
	getParameterValue(e) {
		return e < 0 ? 0 : this.parameterValues[e];
	}
	getParameterValueById(e) {
		return this.getParameterValue(this.getParameterIndex(e));
	}
	getParameterMinimum(e) {
		return this.coreModel.parameters.minimumValues[e];
	}
	getParameterMaximum(e) {
		return this.coreModel.parameters.maximumValues[e];
	}
	setParameterValue(e, t, n = 1) {
		if (e < 0) return;
		let { minimumValues: r, maximumValues: i, repeats: a } = this.coreModel.parameters;
		if (a && a[e] !== 0) {
			let n = r[e], a = i[e], o = a - n;
			o > 0 && (t > a ? t = n + (t - a) % o : t < n && (t = a - (n - t) % o));
		} else t = P(t, r[e], i[e]);
		this.parameterValues[e] = n === 1 ? t : this.parameterValues[e] * (1 - n) + t * n;
	}
	setParameterValueById(e, t, n = 1) {
		this.setParameterValue(this.getParameterIndex(e), t, n);
	}
	addParameterValue(e, t, n = 1) {
		e < 0 || this.setParameterValue(e, this.getParameterValue(e) + t * n);
	}
	addParameterValueById(e, t, n = 1) {
		this.addParameterValue(this.getParameterIndex(e), t, n);
	}
	multiplyParameterValue(e, t, n = 1) {
		e < 0 || this.setParameterValue(e, this.getParameterValue(e) * (1 + (t - 1) * n));
	}
	multiplyParameterValueById(e, t, n = 1) {
		this.multiplyParameterValue(this.getParameterIndex(e), t, n);
	}
	saveParameters() {
		this.savedParameters = new Float32Array(this.parameterValues);
	}
	loadParameters() {
		let e = Math.min(this.savedParameters.length, this.parameterValues.length);
		for (let t = 0; t < e; ++t) this.parameterValues[t] = this.savedParameters[t];
	}
	getPartIndex(e) {
		var t;
		return (t = this.partIndices.get(e)) == null ? -1 : t;
	}
	getPartOpacity(e) {
		return e < 0 ? 0 : this.coreModel.parts.opacities[e];
	}
	setPartOpacity(e, t) {
		e < 0 || (this.coreModel.parts.opacities[e] = P(t, 0, 1));
	}
	getDrawableCount() {
		return this.coreModel.drawables.count;
	}
	getDrawableIndex(e) {
		var t;
		return (t = this.drawableIndices.get(e)) == null ? -1 : t;
	}
	getDrawableVertices(e) {
		return this.coreModel.drawables.vertexPositions[e];
	}
	getDrawableVertexUvs(e) {
		return this.coreModel.drawables.vertexUvs[e];
	}
	getDrawableVertexIndices(e) {
		return this.coreModel.drawables.indices[e];
	}
	getDrawableVertexIndexCount(e) {
		return this.coreModel.drawables.indexCounts[e];
	}
	getDrawableVertexCount(e) {
		return this.coreModel.drawables.vertexCounts[e];
	}
	getDrawableOpacity(e) {
		return this.coreModel.drawables.opacities[e];
	}
	getDrawableTextureIndex(e) {
		return this.coreModel.drawables.textureIndices[e];
	}
	getDrawableRenderOrders() {
		let e = this.coreModel;
		return typeof e.getRenderOrders == "function" ? e.getRenderOrders() : this.coreModel.drawables.renderOrders;
	}
	getDrawableDynamicFlags() {
		return this.coreModel.drawables.dynamicFlags;
	}
	getDrawableConstantFlags() {
		return this.coreModel.drawables.constantFlags;
	}
	getDrawableMasks() {
		return this.coreModel.drawables.masks;
	}
	getDrawableMaskCounts() {
		return this.coreModel.drawables.maskCounts;
	}
	getDrawableMultiplyColor(e) {
		let t = this.coreModel.drawables.multiplyColors;
		if (!t) return {
			r: 1,
			g: 1,
			b: 1,
			a: 1
		};
		let n = e * 4;
		return {
			r: t[n],
			g: t[n + 1],
			b: t[n + 2],
			a: t[n + 3]
		};
	}
	getDrawableScreenColor(e) {
		let t = this.coreModel.drawables.screenColors;
		if (!t) return {
			r: 0,
			g: 0,
			b: 0,
			a: 0
		};
		let n = e * 4;
		return {
			r: t[n],
			g: t[n + 1],
			b: t[n + 2],
			a: t[n + 3]
		};
	}
	isDrawableVisible(e) {
		return Live2DCubismCore.Utils.hasIsVisibleBit(this.coreModel.drawables.dynamicFlags[e]);
	}
	isDrawableInvertedMask(e) {
		return Live2DCubismCore.Utils.hasIsInvertedMaskBit(this.coreModel.drawables.constantFlags[e]);
	}
	isDrawableDoubleSided(e) {
		return Live2DCubismCore.Utils.hasIsDoubleSidedBit(this.coreModel.drawables.constantFlags[e]);
	}
	isDrawableAdditiveBlend(e) {
		return Live2DCubismCore.Utils.hasBlendAdditiveBit(this.coreModel.drawables.constantFlags[e]);
	}
	isDrawableMultiplicativeBlend(e) {
		return Live2DCubismCore.Utils.hasBlendMultiplicativeBit(this.coreModel.drawables.constantFlags[e]);
	}
	getPixelsPerUnit() {
		return this.coreModel.canvasinfo.PixelsPerUnit;
	}
	getCanvasWidth() {
		return this.coreModel.canvasinfo.CanvasWidth / this.coreModel.canvasinfo.PixelsPerUnit;
	}
	getCanvasHeight() {
		return this.coreModel.canvasinfo.CanvasHeight / this.coreModel.canvasinfo.PixelsPerUnit;
	}
	createModelMatrix() {
		return new ye(this.getCanvasWidth(), this.getCanvasHeight());
	}
	update() {
		this.coreModel.update(), this.coreModel.drawables.resetDynamicFlags();
	}
};
// src/runtime/cubism5/motion.ts
function B(e, t, n) {
	return {
		time: e.time + (t.time - e.time) * n,
		value: e.value + (t.value - e.value) * n
	};
}
function Se(e, t, n) {
	let r = e[t], i = e[t + 1], a = (n - r.time) / (i.time - r.time);
	return a < 0 && (a = 0), r.value + (i.value - r.value) * a;
}
function Ce(e, t, n, r) {
	let i = e[t], a = e[t + 1], o = e[t + 2], s = e[t + 3], c;
	r ? (c = (n - i.time) / (s.time - i.time), c < 0 && (c = 0)) : c = ve(s.time - 3 * o.time + 3 * a.time - i.time, 3 * o.time - 6 * a.time + 3 * i.time, 3 * a.time - 3 * i.time, i.time - n);
	let l = B(i, a, c), u = B(a, o, c), d = B(o, s, c);
	return B(B(l, u, c), B(u, d, c), c).value;
}
function we(e, t) {
	return e[t].value;
}
function Te(e, t) {
	return e[t + 1].value;
}
var V = class e {
	constructor() {
		this.fadeInSeconds = 1, this.fadeOutSeconds = 1, this.weight = 1, this.offsetSeconds = 0, this.isLoop = !1, this.isLoopFadeIn = !0, this.areBeziersRestricted = !1, this.modelCurveIdEyeBlink = "EyeBlink", this.modelCurveIdLipSync = "LipSync", this.modelCurveIdOpacity = "Opacity", this.eyeBlinkParameterIds = [], this.lipSyncParameterIds = [];
	}
	static async load(t) {
		try {
			let n = await p(t), r = new TextDecoder("utf-8").decode(n), i = JSON.parse(r), a = new e();
			return a.parse(i), a;
		} catch (e) {
			return n.error(`Failed to load motion ${t}`, e), null;
		}
	}
	setEffectIds(e, t) {
		this.eyeBlinkParameterIds = e, this.lipSyncParameterIds = t;
	}
	getDuration() {
		return this.isLoop ? -1 : this.data.duration;
	}
	parse(e) {
		var t, r, i, a, o;
		let s = (t = e.Meta) == null ? {} : t;
		this.data = {
			duration: (r = s.Duration) == null ? 0 : r,
			loop: !!s.Loop,
			loopFadeIn: s.LoopFadeIn !== !1,
			fps: (i = s.Fps) == null ? 30 : i,
			curveCount: (a = s.CurveCount) == null ? 0 : a,
			curves: [],
			segments: [],
			points: []
		}, this.isLoop = this.data.loop, this.isLoopFadeIn = s.LoopFadeIn !== !1, this.areBeziersRestricted = !!s.AreBeziersRestricted, this.fadeInSeconds = typeof s.FadeInTime == "number" ? s.FadeInTime < 0 ? 1 : s.FadeInTime : 1, this.fadeOutSeconds = typeof s.FadeOutTime == "number" ? s.FadeOutTime < 0 ? 1 : s.FadeOutTime : 1;
		let c = (o = e.Curves) == null ? [] : o;
		for (let e = 0; e < c.length; ++e) {
			var l;
			let t = c[e], r;
			if (t.Target === "Model") r = 0;
			else if (t.Target === "Parameter") r = 1;
			else if (t.Target === "PartOpacity") r = 2;
			else continue;
			let i = {
				target: r,
				id: String(t.Id),
				baseSegmentIndex: this.data.segments.length,
				segmentCount: 0,
				fadeInTime: typeof t.FadeInTime == "number" ? t.FadeInTime : -1,
				fadeOutTime: typeof t.FadeOutTime == "number" ? t.FadeOutTime : -1
			}, a = (l = t.Segments) == null ? [] : l;
			i.baseSegmentIndex = this.data.segments.length;
			let o = 0;
			for (a.length >= 2 && (this.data.points.push({
				time: a[0],
				value: a[1]
			}), o = 2); o < a.length;) {
				let e = a[o], t = {
					type: e,
					basePointIndex: this.data.points.length - 1
				};
				switch (e) {
					case 0:
						this.data.points.push({
							time: a[o + 1],
							value: a[o + 2]
						}), o += 3;
						break;
					case 1:
						this.data.points.push({
							time: a[o + 1],
							value: a[o + 2]
						}, {
							time: a[o + 3],
							value: a[o + 4]
						}, {
							time: a[o + 5],
							value: a[o + 6]
						}), o += 7;
						break;
					case 2:
					case 3:
						this.data.points.push({
							time: a[o + 1],
							value: a[o + 2]
						}), o += 3;
						break;
					default:
						n.warn(`Unknown motion segment type ${e}`), o = a.length;
						continue;
				}
				this.data.segments.push(t), i.segmentCount++;
			}
			this.data.curves.push(i);
		}
		this.data.curveCount = this.data.curves.length;
	}
	evaluateCurve(e, t) {
		let n = this.data.curves[e], r = n.baseSegmentIndex + n.segmentCount, i = -1, a = 0;
		for (let e = n.baseSegmentIndex; e < r; ++e) {
			let n = this.data.segments[e];
			if (a = n.basePointIndex + (n.type === 1 ? 3 : 1), this.data.points[a].time > t) {
				i = e;
				break;
			}
		}
		if (i === -1) {
			var o, s;
			return (o = (s = this.data.points[a]) == null ? void 0 : s.value) == null ? 0 : o;
		}
		let c = this.data.segments[i];
		switch (c.type) {
			case 0: return Se(this.data.points, c.basePointIndex, t);
			case 1: return Ce(this.data.points, c.basePointIndex, t, this.areBeziersRestricted);
			case 2: return we(this.data.points, c.basePointIndex);
			case 3: return Te(this.data.points, c.basePointIndex);
		}
		return 0;
	}
	apply(e, t, n, r) {
		let i = t - n.startTime;
		i < 0 && (i = 0);
		let a = Number.MAX_VALUE, o = Number.MAX_VALUE, s = this.fadeInSeconds <= 0 ? 1 : I((t - n.fadeInStartTime) / this.fadeInSeconds), c = this.fadeOutSeconds <= 0 || n.endTime < 0 ? 1 : I((n.endTime - t) / this.fadeOutSeconds), l = i, u = this.data.duration;
		if (this.isLoop) {
			let e = u;
			for (this.data.fps > 0 && (e += 1 / this.data.fps); l > e;) l -= e;
		}
		let d = this.data.curves, f = 0;
		for (; f < d.length && d[f].target === 0; ++f) {
			let t = this.evaluateCurve(f, l);
			d[f].id === this.modelCurveIdEyeBlink ? o = t : d[f].id === this.modelCurveIdLipSync ? a = t : d[f].id === this.modelCurveIdOpacity && (e.modelOpacity = t);
		}
		let p = 0, m = 0;
		for (; f < d.length && d[f].target === 1; ++f) {
			let i = d[f], u = e.getParameterIndex(i.id);
			if (u === -1) continue;
			let h = e.getParameterValue(u), g = this.evaluateCurve(f, l);
			if (o !== Number.MAX_VALUE) {
				for (let e = 0; e < this.eyeBlinkParameterIds.length && e < 64; ++e) if (this.eyeBlinkParameterIds[e] === i.id) {
					g *= o, m |= 1 << e;
					break;
				}
			}
			if (a !== Number.MAX_VALUE) {
				for (let e = 0; e < this.lipSyncParameterIds.length && e < 64; ++e) if (this.lipSyncParameterIds[e] === i.id) {
					g += a, p |= 1 << e;
					break;
				}
			}
			let _;
			if (i.fadeInTime < 0 && i.fadeOutTime < 0) _ = h + (g - h) * r;
			else {
				let e = i.fadeInTime < 0 ? s : i.fadeInTime === 0 ? 1 : I((t - n.fadeInStartTime) / i.fadeInTime), r = i.fadeOutTime < 0 ? c : i.fadeOutTime === 0 || n.endTime < 0 ? 1 : I((n.endTime - t) / i.fadeOutTime), a = this.weight * e * r;
				_ = h + (g - h) * a;
			}
			e.setParameterValue(u, _, 1);
		}
		if (o !== Number.MAX_VALUE) for (let t = 0; t < this.eyeBlinkParameterIds.length && t < 64; ++t) {
			if (m >> t & 1) continue;
			let n = this.eyeBlinkParameterIds[t], i = e.getParameterValueById(n);
			e.setParameterValueById(n, i + (o - i) * r);
		}
		if (a !== Number.MAX_VALUE) for (let t = 0; t < this.lipSyncParameterIds.length && t < 64; ++t) {
			if (p >> t & 1) continue;
			let n = this.lipSyncParameterIds[t], i = e.getParameterValueById(n);
			e.setParameterValueById(n, i + (a - i) * r);
		}
		for (; f < d.length && d[f].target === 2; ++f) {
			let t = d[f], n = e.getParameterIndex(t.id);
			n !== -1 && e.setParameterValue(n, this.evaluateCurve(f, l));
		}
		i >= u && (this.isLoop ? (n.startTime = t - l, this.isLoopFadeIn && (n.fadeInStartTime = t - l)) : n.finished = !0);
	}
}, H = class {
	constructor(e) {
		this.motion = e, this.available = !0, this.finished = !1, this.started = !1, this.startTime = -1, this.fadeInStartTime = 0, this.endTime = -1, this.fadeOutSeconds = 0, this.isTriggeredFadeOut = !1;
	}
	startFadeOut(e, t) {
		let n = t + e;
		this.isTriggeredFadeOut = !0, (this.endTime < 0 || n < this.endTime) && (this.endTime = n);
	}
}, U = class {
	constructor() {
		this.motions = [], this.userTimeSeconds = 0;
	}
	isFinished() {
		for (; 0 < this.motions.length;) {
			if (!this.motions[0].finished) return !1;
			this.motions.splice(0, 1);
		}
		return !0;
	}
	stopAllMotions() {
		this.motions.length = 0;
	}
	setupEntry(e, t, n) {
		if (!e.started && (e.started = !0, e.startTime = t - n.offsetSeconds, e.fadeInStartTime = t, e.endTime < 0)) {
			let t = n.getDuration();
			e.endTime = t <= 0 ? -1 : e.startTime + t;
		}
	}
	updateFadeWeight(e, t, n) {
		let r = n.fadeInSeconds === 0 ? 1 : I((t - e.fadeInStartTime) / n.fadeInSeconds), i = n.fadeOutSeconds === 0 || e.endTime < 0 ? 1 : I((e.endTime - t) / n.fadeOutSeconds);
		return n.weight * r * i;
	}
}, Ee = class extends U {
	constructor(...e) {
		super(...e), this.currentPriority = 0, this.reservePriority = 0;
	}
	reserveMotion(e) {
		return e <= this.reservePriority || e <= this.currentPriority ? !1 : (this.reservePriority = e, !0);
	}
	startMotionPriority(e, t) {
		t === this.reservePriority && (this.reservePriority = 0), this.currentPriority = t;
		for (let e of this.motions) e.fadeOutSeconds = e.motion.fadeOutSeconds, e.isTriggeredFadeOut = !0;
		let n = new H(e);
		return this.motions.push(n), n;
	}
	updateMotion(e, t, n) {
		this.userTimeSeconds += t;
		let r = !1;
		for (let t = 0; t < this.motions.length;) {
			let i = this.motions[t], a = i.motion;
			this.setupEntry(i, this.userTimeSeconds, a);
			let o = this.updateFadeWeight(i, this.userTimeSeconds, a);
			a.apply(e, this.userTimeSeconds, i, o), r = !0, i.endTime > 0 && i.endTime < this.userTimeSeconds && (i.finished = !0), i.finished ? (this.motions.splice(t, 1), n == null || n()) : (i.isTriggeredFadeOut && i.startFadeOut(i.fadeOutSeconds, this.userTimeSeconds), ++t);
		}
		return this.motions.length === 0 && (this.currentPriority = 0), r;
	}
}, De = class e {
	constructor() {
		this.fadeInSeconds = 1, this.fadeOutSeconds = 1, this.parameters = [];
	}
	static async load(t) {
		try {
			var r;
			let n = await p(t), a = new TextDecoder("utf-8").decode(n), o = JSON.parse(a), s = new e();
			s.fadeInSeconds = typeof o.FadeInTime == "number" ? o.FadeInTime : 1, s.fadeOutSeconds = typeof o.FadeOutTime == "number" ? o.FadeOutTime : 1;
			for (let e of (r = o.Parameters) == null ? [] : r) {
				var i;
				let t = 0;
				e.Blend === "Multiply" ? t = 1 : e.Blend === "Overwrite" && (t = 2), s.parameters.push({
					parameterId: String(e.Id),
					blendType: t,
					value: Number((i = e.Value) == null ? 0 : i)
				});
			}
			return s;
		} catch (e) {
			return n.error(`Failed to load expression ${t}`, e), null;
		}
	}
}, Oe = class extends U {
	constructor(...e) {
		super(...e), this.expressionParameterValues = [], this.fadeWeights = [];
	}
	startExpression(e) {
		for (let e of this.motions) e.isTriggeredFadeOut = !0, e.fadeOutSeconds = e.motion.fadeOutSeconds;
		let t = new H(e);
		return this.motions.push(t), t;
	}
	updateMotion(e, t) {
		this.userTimeSeconds += t;
		let n = !1, r = 0, i = 0;
		for (let t = 0; t < this.motions.length;) {
			let a = this.motions[t], o = a.motion;
			for (let t of o.parameters) this.expressionParameterValues.some((e) => e.parameterId === t.parameterId) || this.expressionParameterValues.push({
				parameterId: t.parameterId,
				additiveValue: 0,
				multiplyValue: 1,
				overwriteValue: e.getParameterValueById(t.parameterId)
			});
			a.started || (a.started = !0, a.startTime = this.userTimeSeconds, a.fadeInStartTime = this.userTimeSeconds, a.endTime = -1);
			let s = o.fadeInSeconds === 0 ? 1 : I((this.userTimeSeconds - a.fadeInStartTime) / o.fadeInSeconds), c = o.fadeOutSeconds === 0 || a.endTime < 0 ? 1 : I((a.endTime - this.userTimeSeconds) / o.fadeOutSeconds), l = Math.min(1, s * c);
			this.fadeWeights[i] = l, this.calculateExpressionParameters(e, a, o, i, l), r += s, n = !0, a.finished ? (this.motions.splice(t, 1), this.fadeWeights.splice(i, 1)) : (a.isTriggeredFadeOut && a.endTime < 0 && a.startFadeOut(a.fadeOutSeconds, this.userTimeSeconds), a.endTime > 0 && a.endTime < this.userTimeSeconds ? (a.finished = !0, this.motions.splice(t, 1), this.fadeWeights.splice(i, 1)) : (++t, ++i));
		}
		if (this.motions.length > 1) {
			var a;
			if (((a = this.fadeWeights[this.fadeWeights.length - 1]) == null ? 0 : a) >= 1) for (let e = this.motions.length - 2; e >= 0; --e) this.motions.splice(e, 1), this.fadeWeights.splice(e, 1);
		}
		r > 1 && (r = 1);
		for (let t of this.expressionParameterValues) e.setParameterValueById(t.parameterId, (t.overwriteValue + t.additiveValue) * t.multiplyValue, r), t.additiveValue = 0, t.multiplyValue = 1;
		return n;
	}
	calculateExpressionParameters(e, t, n, r, i) {
		for (let t of this.expressionParameterValues) {
			let a = t.overwriteValue = e.getParameterValueById(t.parameterId), o = n.parameters.find((e) => e.parameterId === t.parameterId);
			if (!o) {
				r === 0 ? (t.additiveValue = 0, t.multiplyValue = 1, t.overwriteValue = a) : (t.additiveValue = this.calculateValue(t.additiveValue, 0, i), t.multiplyValue = this.calculateValue(t.multiplyValue, 1, i), t.overwriteValue = this.calculateValue(t.overwriteValue, a, i));
				continue;
			}
			let s = o.value, c, l, u;
			switch (o.blendType) {
				case 0:
					c = s, l = 1, u = a;
					break;
				case 1:
					c = 0, l = s, u = a;
					break;
				case 2:
					c = 0, l = 1, u = s;
					break;
				default: return;
			}
			r === 0 ? (t.additiveValue = c, t.multiplyValue = l, t.overwriteValue = u) : (t.additiveValue = this.calculateValue(t.additiveValue, c, i), t.multiplyValue = this.calculateValue(t.multiplyValue, l, i), t.overwriteValue = this.calculateValue(t.overwriteValue, u, i));
		}
	}
	calculateValue(e, t, n) {
		return e * (1 - n) + t * n;
	}
};
// \0@oxc-project+runtime@0.156.0/helpers/esm/typeof.js
function W(e) {
	"@babel/helpers - typeof";
	return W = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == "function" && e.constructor === Symbol && e !== Symbol.prototype ? "symbol" : typeof e;
	}, W(e);
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/toPrimitive.js
function ke(e, t) {
	if (W(e) != "object" || !e) return e;
	var n = e[Symbol.toPrimitive];
	if (n !== void 0) {
		var r = n.call(e, t || "default");
		if (W(r) != "object") return r;
		throw TypeError("@@toPrimitive must return a primitive value.");
	}
	return (t === "string" ? String : Number)(e);
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/toPropertyKey.js
function Ae(e) {
	var t = ke(e, "string");
	return W(t) == "symbol" ? t : t + "";
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/defineProperty.js
function je(e, t, n) {
	return (t = Ae(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
// \0@oxc-project+runtime@0.156.0/helpers/esm/objectSpread2.js
function G(e, t) {
	var n = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var r = Object.getOwnPropertySymbols(e);
		t && (r = r.filter(function(t) {
			return Object.getOwnPropertyDescriptor(e, t).enumerable;
		})), n.push.apply(n, r);
	}
	return n;
}
function K(e) {
	for (var t = 1; t < arguments.length; t++) {
		var n = arguments[t] == null ? {} : arguments[t];
		t % 2 ? G(Object(n), !0).forEach(function(t) {
			je(e, t, n[t]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(n)) : G(Object(n)).forEach(function(t) {
			Object.defineProperty(e, t, Object.getOwnPropertyDescriptor(n, t));
		});
	}
	return e;
}
// src/runtime/cubism5/physics.ts
var Me = 5, Ne = 100, Pe = .001, Fe = 5;
function Ie(e) {
	return e > 0 ? 1 : e < 0 ? -1 : 0;
}
function Le(e, t) {
	return Math.abs(Math.max(e, t) - Math.min(e, t));
}
function Re(e, t) {
	return Math.min(e, t) + Le(e, t) / 2;
}
function q(e, t, n, r, i, a, o) {
	let s = 0, c = Math.max(n, t);
	c < e && (e = c);
	let l = Math.min(n, t);
	l > e && (e = l);
	let u = Math.min(r, i), d = Math.max(r, i), f = a, p = Re(l, c), m = e - p;
	switch (Ie(m)) {
		case 1: {
			let e = d - f, t = c - p;
			t !== 0 && (s = e / t * m + f);
			break;
		}
		case -1: {
			let e = u - f, t = l - p;
			t !== 0 && (s = e / t * m + f);
			break;
		}
		case 0: s = f;
	}
	return o ? s : s * -1;
}
var ze = class e {
	constructor() {
		this.subRigs = [], this.fps = 0, this.gravity = {
			x: 0,
			y: -1
		}, this.wind = {
			x: 0,
			y: 0
		}, this.currentRemainTime = 0, this.parameterCaches = null, this.parameterInputCaches = null, this.currentRigOutputs = [], this.previousRigOutputs = [];
	}
	static async load(t) {
		try {
			let n = await p(t), r = new TextDecoder("utf-8").decode(n), i = JSON.parse(r), a = new e();
			return a.parse(i), a;
		} catch (e) {
			return n.error(`Failed to load physics ${t}`, e), null;
		}
	}
	parse(e) {
		var t, n, r;
		let i = (t = e == null ? void 0 : e.PhysicsSettings) == null ? [] : t;
		this.fps = (n = e == null || (r = e.Meta) == null ? void 0 : r.Fps) == null ? 0 : n;
		for (let e of i) {
			var a, o, s, c, l, u, d, f, p, m, h, g, _, v, y;
			let t = {
				inputs: ((a = e.Input) == null ? [] : a).map((e) => {
					var t, n, r;
					return {
						sourceId: String((t = (n = e.Source) == null ? void 0 : n.Id) == null ? "" : t),
						sourceParameterIndex: -1,
						weight: Number((r = e.Weight) == null ? 0 : r),
						type: e.Type === "X" ? 0 : e.Type === "Y" ? 1 : 2,
						reflect: !!e.Reflect
					};
				}),
				outputs: ((o = e.Output) == null ? [] : o).map((e) => {
					var t, n, r, i, a;
					return {
						destinationId: String((t = (n = e.Destination) == null ? void 0 : n.Id) == null ? "" : t),
						destinationParameterIndex: -1,
						vertexIndex: Number((r = e.VertexIndex) == null ? 0 : r),
						scale: Number((i = e.Scale) == null ? 0 : i),
						weight: Number((a = e.Weight) == null ? 0 : a),
						type: e.Type === "X" ? 0 : e.Type === "Y" ? 1 : 2,
						reflect: !!e.Reflect,
						valueBelowMinimum: 0,
						valueExceededMaximum: 0
					};
				}),
				particles: ((s = e.Vertices) == null ? [] : s).map((e) => {
					var t, n, r, i, a, o, s, c;
					return {
						initialPosition: {
							x: 0,
							y: 0
						},
						position: {
							x: Number((t = (n = e.Position) == null ? void 0 : n.X) == null ? 0 : t),
							y: Number((r = (i = e.Position) == null ? void 0 : i.Y) == null ? 0 : r)
						},
						lastPosition: {
							x: 0,
							y: 0
						},
						lastGravity: {
							x: 0,
							y: 1
						},
						velocity: {
							x: 0,
							y: 0
						},
						force: {
							x: 0,
							y: 0
						},
						mobility: Number((a = e.Mobility) == null ? 1 : a),
						delay: Number((o = e.Delay) == null ? 1 : o),
						acceleration: Number((s = e.Acceleration) == null ? 1 : s),
						radius: Number((c = e.Radius) == null ? 0 : c)
					};
				}),
				normalizationPosition: {
					minimum: Number((c = (l = e.Normalization) == null || (l = l.Position) == null ? void 0 : l.Minimum) == null ? -10 : c),
					defalut: Number((u = (d = e.Normalization) == null || (d = d.Position) == null ? void 0 : d.Default) == null ? 0 : u),
					maximum: Number((f = (p = e.Normalization) == null || (p = p.Position) == null ? void 0 : p.Maximum) == null ? 10 : f)
				},
				normalizationAngle: {
					minimum: Number((m = (h = e.Normalization) == null || (h = h.Angle) == null ? void 0 : h.Minimum) == null ? -10 : m),
					defalut: Number((g = (_ = e.Normalization) == null || (_ = _.Angle) == null ? void 0 : _.Default) == null ? 0 : g),
					maximum: Number((v = (y = e.Normalization) == null || (y = y.Angle) == null ? void 0 : y.Maximum) == null ? 10 : v)
				}
			};
			this.subRigs.push(t), this.currentRigOutputs.push(Array(t.outputs.length).fill(0)), this.previousRigOutputs.push(Array(t.outputs.length).fill(0));
		}
		this.initializeStrands();
	}
	initializeStrands() {
		for (let e of this.subRigs) {
			let t = e.particles;
			if (t.length !== 0) {
				t[0].initialPosition = {
					x: 0,
					y: 0
				}, t[0].position = {
					x: 0,
					y: 0
				}, t[0].lastPosition = {
					x: 0,
					y: 0
				}, t[0].lastGravity = {
					x: 0,
					y: 1
				}, t[0].velocity = {
					x: 0,
					y: 0
				}, t[0].force = {
					x: 0,
					y: 0
				};
				for (let e = 1; e < t.length; ++e) {
					let n = {
						x: 0,
						y: t[e].radius
					};
					t[e].initialPosition = {
						x: t[e - 1].initialPosition.x + n.x,
						y: t[e - 1].initialPosition.y + n.y
					}, t[e].position = K({}, t[e].initialPosition), t[e].lastPosition = K({}, t[e].initialPosition), t[e].lastGravity = {
						x: 0,
						y: 1
					}, t[e].velocity = {
						x: 0,
						y: 0
					}, t[e].force = {
						x: 0,
						y: 0
					};
				}
			}
		}
	}
	evaluate(e, t) {
		if (t <= 0 || this.subRigs.length === 0) return;
		let n = e.getParameterCount();
		if ((!this.parameterCaches || this.parameterCaches.length < n) && (this.parameterCaches = new Float32Array(n)), !this.parameterInputCaches || this.parameterInputCaches.length < n) {
			this.parameterInputCaches = new Float32Array(n);
			for (let t = 0; t < n; ++t) this.parameterInputCaches[t] = e.getParameterValue(t);
		}
		this.currentRemainTime += t, this.currentRemainTime > Fe && (this.currentRemainTime = 0);
		let r = this.fps > 0 ? 1 / this.fps : t;
		for (; this.currentRemainTime >= r;) {
			for (let e = 0; e < this.subRigs.length; ++e) for (let t = 0; t < this.currentRigOutputs[e].length; ++t) this.previousRigOutputs[e][t] = this.currentRigOutputs[e][t];
			let t = r / this.currentRemainTime;
			for (let r = 0; r < n; ++r) this.parameterCaches[r] = this.parameterInputCaches[r] * (1 - t) + e.getParameterValue(r) * t, this.parameterInputCaches[r] = this.parameterCaches[r];
			for (let t = 0; t < this.subRigs.length; ++t) {
				let n = this.subRigs[t], i = 0, a = {
					x: 0,
					y: 0
				};
				for (let t of n.inputs) {
					if (t.sourceParameterIndex === -1 && (t.sourceParameterIndex = e.getParameterIndex(t.sourceId)), t.sourceParameterIndex < 0) continue;
					let r = t.weight / Ne, o = this.parameterCaches[t.sourceParameterIndex], s = e.getParameterMinimum(t.sourceParameterIndex), c = e.getParameterMaximum(t.sourceParameterIndex);
					t.type === 0 ? a.x += q(o, s, c, n.normalizationPosition.minimum, n.normalizationPosition.maximum, n.normalizationPosition.defalut, t.reflect) * r : t.type === 1 ? a.y += q(o, s, c, n.normalizationPosition.minimum, n.normalizationPosition.maximum, n.normalizationPosition.defalut, t.reflect) * r : i += q(o, s, c, n.normalizationAngle.minimum, n.normalizationAngle.maximum, n.normalizationAngle.defalut, t.reflect) * r;
				}
				let o = -i * Math.PI / 180, s = a.x * Math.cos(o) - a.y * Math.sin(o);
				a.y = s * Math.sin(o) + a.y * Math.cos(o), a.x = s, this.updateParticles(n.particles, a, i, Pe * n.normalizationPosition.maximum, r);
				for (let r = 0; r < n.outputs.length; ++r) {
					let i = n.outputs[r], a = i.vertexIndex;
					if (i.destinationParameterIndex === -1 && (i.destinationParameterIndex = e.getParameterIndex(i.destinationId)), a < 1 || a >= n.particles.length) continue;
					let o = {
						x: n.particles[a].position.x - n.particles[a - 1].position.x,
						y: n.particles[a].position.y - n.particles[a - 1].position.y
					}, s = this.getOutputValue(i, o, n.particles, a);
					this.currentRigOutputs[t][r] = s, i.destinationParameterIndex >= 0 && (this.parameterCaches[i.destinationParameterIndex] = this.updateOutputParameterValue(this.parameterCaches[i.destinationParameterIndex], e.getParameterMinimum(i.destinationParameterIndex), e.getParameterMaximum(i.destinationParameterIndex), s, i));
				}
			}
			if (this.currentRemainTime -= r, r <= 0) break;
		}
		let i = r > 0 ? this.currentRemainTime / r : 0;
		this.interpolate(e, i);
	}
	getOutputValue(e, t, n, r) {
		let i;
		if (e.type === 0) i = t.x;
		else if (e.type === 1) i = t.y;
		else {
			let e;
			e = r >= 2 ? {
				x: n[r - 1].position.x - n[r - 2].position.x,
				y: n[r - 1].position.y - n[r - 2].position.y
			} : {
				x: -this.gravity.x,
				y: -this.gravity.y
			}, i = L(e.x, e.y, t.x, t.y);
		}
		return e.reflect && (i *= -1), i;
	}
	updateOutputParameterValue(e, t, n, r, i) {
		let a = r * i.scale;
		a < t ? (a < i.valueBelowMinimum && (i.valueBelowMinimum = a), a = t) : a > n && (a > i.valueExceededMaximum && (i.valueExceededMaximum = a), a = n);
		let o = i.weight / Ne;
		return o >= 1 ? a : e * (1 - o) + a * o;
	}
	updateParticles(e, t, n, r, i) {
		e[0].position = {
			x: t.x,
			y: t.y
		};
		let a = ge(n * Math.PI / 180), o = Math.sqrt(a.x * a.x + a.y * a.y);
		o > 0 && (a.x /= o, a.y /= o);
		for (let t = 1; t < e.length; ++t) {
			let n = e[t];
			n.force = {
				x: a.x * n.acceleration + this.wind.x,
				y: a.y * n.acceleration + this.wind.y
			}, n.lastPosition = {
				x: n.position.x,
				y: n.position.y
			};
			let o = n.delay * i * 30, s = {
				x: n.position.x - e[t - 1].position.x,
				y: n.position.y - e[t - 1].position.y
			}, c = L(n.lastGravity.x, n.lastGravity.y, a.x, a.y) / Me, l = Math.cos(c) * s.x - s.y * Math.sin(c);
			s = {
				x: l,
				y: Math.sin(c) * l + s.y * Math.cos(c)
			}, n.position = {
				x: e[t - 1].position.x + s.x,
				y: e[t - 1].position.y + s.y
			};
			let u = {
				x: n.velocity.x * o,
				y: n.velocity.y * o
			}, d = {
				x: n.force.x * o * o,
				y: n.force.y * o * o
			};
			n.position = {
				x: n.position.x + u.x + d.x,
				y: n.position.y + u.y + d.y
			};
			let f = {
				x: n.position.x - e[t - 1].position.x,
				y: n.position.y - e[t - 1].position.y
			}, p = Math.sqrt(f.x * f.x + f.y * f.y);
			p > 0 && (f = {
				x: f.x / p,
				y: f.y / p
			}), n.position = {
				x: e[t - 1].position.x + f.x * n.radius,
				y: e[t - 1].position.y + f.y * n.radius
			}, Math.abs(n.position.x) < r && (n.position.x = 0), o !== 0 && (n.velocity = {
				x: (n.position.x - n.lastPosition.x) / o * n.mobility,
				y: (n.position.y - n.lastPosition.y) / o * n.mobility
			}), n.force = {
				x: 0,
				y: 0
			}, n.lastGravity = {
				x: a.x,
				y: a.y
			};
		}
	}
	interpolate(e, t) {
		for (let n = 0; n < this.subRigs.length; ++n) {
			let r = this.subRigs[n];
			for (let i = 0; i < r.outputs.length; ++i) {
				let a = r.outputs[i];
				if (a.destinationParameterIndex < 0) continue;
				let o = this.previousRigOutputs[n][i] * (1 - t) + this.currentRigOutputs[n][i] * t, s = e.getParameterValue(a.destinationParameterIndex), c = this.updateOutputParameterValue(s, e.getParameterMinimum(a.destinationParameterIndex), e.getParameterMaximum(a.destinationParameterIndex), o, a);
				e.setParameterValue(a.destinationParameterIndex, c);
			}
		}
	}
}, Be = .001, Ve = .5, He = class e {
	constructor() {
		this.partGroups = [], this.partGroupCounts = [], this.fadeTimeSeconds = Ve, this.lastModel = null;
	}
	static async load(t) {
		try {
			let n = await p(t), r = new TextDecoder("utf-8").decode(n), i = JSON.parse(r), a = new e();
			return a.parse(i), a;
		} catch (e) {
			return n.error(`Failed to load pose ${t}`, e), null;
		}
	}
	parse(e) {
		var t;
		typeof (e == null ? void 0 : e.FadeInTime) == "number" && e.FadeInTime >= 0 && (this.fadeTimeSeconds = e.FadeInTime);
		for (let i of (t = e == null ? void 0 : e.Groups) == null ? [] : t) {
			let e = 0;
			for (let t of i) {
				var n, r;
				let i = {
					partId: String((n = t.Id) == null ? "" : n),
					parameterIndex: 0,
					partIndex: 0,
					link: ((r = t.Link) == null ? [] : r).map((e) => ({
						partId: String(e),
						parameterIndex: 0,
						partIndex: 0,
						link: []
					}))
				};
				this.partGroups.push(i), ++e;
			}
			this.partGroupCounts.push(e);
		}
	}
	updateParameters(e, t) {
		e !== this.lastModel && this.reset(e), this.lastModel = e, t < 0 && (t = 0);
		let n = 0;
		for (let r of this.partGroupCounts) this.doFade(e, t, n, r), n += r;
		this.copyPartOpacities(e);
	}
	reset(e) {
		let t = 0;
		for (let n of this.partGroupCounts) {
			for (let r = t; r < t + n; ++r) {
				let n = this.partGroups[r];
				if (n.parameterIndex = e.getParameterIndex(n.partId), n.partIndex = e.getPartIndex(n.partId), !(n.partIndex < 0)) {
					e.setPartOpacity(n.partIndex, +(r === t)), n.parameterIndex >= 0 && e.setParameterValue(n.parameterIndex, +(r === t));
					for (let t of n.link) t.parameterIndex = e.getParameterIndex(t.partId), t.partIndex = e.getPartIndex(t.partId);
				}
			}
			t += n;
		}
	}
	copyPartOpacities(e) {
		for (let t of this.partGroups) {
			if (t.link.length === 0 || t.partIndex < 0) continue;
			let n = e.getPartOpacity(t.partIndex);
			for (let r of t.link) r.partIndex < 0 || e.setPartOpacity(r.partIndex, n);
		}
	}
	doFade(e, t, n, r) {
		let i = -1, a = 1, o = .5, s = .15;
		for (let o = n; o < n + r; ++o) {
			let n = this.partGroups[o].partIndex, r = this.partGroups[o].parameterIndex;
			if (!(r < 0 || n < 0) && e.getParameterValue(r) > Be) {
				if (i >= 0) break;
				if (i = o, this.fadeTimeSeconds === 0) {
					a = 1;
					continue;
				}
				a = e.getPartOpacity(n) + t / this.fadeTimeSeconds, a > 1 && (a = 1);
			}
		}
		i < 0 && (i = 0, a = 1);
		for (let t = n; t < n + r; ++t) {
			let n = this.partGroups[t].partIndex;
			if (!(n < 0)) {
				if (i === t) e.setPartOpacity(n, a);
				else {
					let t = e.getPartOpacity(n), r;
					r = a < o ? a * -.5 / o + 1 : (1 - a) * o / .5, (1 - r) * (1 - a) > s && (r = 1 - s / (1 - a)), t > r && (t = r), e.setPartOpacity(n, t);
				}
			}
		}
	}
}, Ue = "\nattribute vec4 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nuniform mat4 u_matrix;\nvoid main() {\n  gl_Position = u_matrix * a_position;\n  v_texCoord = a_texCoord;\n  v_texCoord.y = 1.0 - v_texCoord.y;\n}", We = "\nattribute vec4 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nvarying vec4 v_clipPos;\nuniform mat4 u_matrix;\nuniform mat4 u_clipMatrix;\nvoid main() {\n  gl_Position = u_matrix * a_position;\n  v_clipPos = u_clipMatrix * a_position;\n  v_texCoord = a_texCoord;\n  v_texCoord.y = 1.0 - v_texCoord.y;\n}", Ge = "\nprecision mediump float;\nvarying vec2 v_texCoord;\nuniform vec4 u_baseColor;\nuniform sampler2D s_texture0;\nuniform vec4 u_multiplyColor;\nuniform vec4 u_screenColor;\nvoid main() {\n  vec4 texColor = texture2D(s_texture0, v_texCoord);\n  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;\n  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);\n  vec4 color = texColor * u_baseColor;\n  gl_FragColor = vec4(color.rgb, color.a);\n}", Ke = "\nprecision mediump float;\nvarying vec2 v_texCoord;\nvarying vec4 v_clipPos;\nuniform vec4 u_baseColor;\nuniform vec4 u_channelFlag;\nuniform sampler2D s_texture0;\nuniform sampler2D s_texture1;\nuniform vec4 u_multiplyColor;\nuniform vec4 u_screenColor;\nvoid main() {\n  vec4 texColor = texture2D(s_texture0, v_texCoord);\n  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;\n  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);\n  vec4 col_formask = texColor * u_baseColor;\n  vec4 clipMask = (1.0 - texture2D(s_texture1, v_clipPos.xy / v_clipPos.w)) * u_channelFlag;\n  float maskVal = clipMask.r + clipMask.g + clipMask.b + clipMask.a;\n  col_formask = col_formask * maskVal;\n  gl_FragColor = col_formask;\n}", qe = "\nprecision mediump float;\nvarying vec2 v_texCoord;\nvarying vec4 v_clipPos;\nuniform vec4 u_baseColor;\nuniform vec4 u_channelFlag;\nuniform sampler2D s_texture0;\nuniform sampler2D s_texture1;\nuniform vec4 u_multiplyColor;\nuniform vec4 u_screenColor;\nvoid main() {\n  vec4 texColor = texture2D(s_texture0, v_texCoord);\n  texColor.rgb = texColor.rgb * u_multiplyColor.rgb;\n  texColor.rgb = (texColor.rgb + u_screenColor.rgb * texColor.a) - (texColor.rgb * u_screenColor.rgb);\n  vec4 col_formask = texColor * u_baseColor;\n  vec4 clipMask = (1.0 - texture2D(s_texture1, v_clipPos.xy / v_clipPos.w)) * u_channelFlag;\n  float maskVal = clipMask.r + clipMask.g + clipMask.b + clipMask.a;\n  col_formask = col_formask * (1.0 - maskVal);\n  gl_FragColor = col_formask;\n}", Je = "\nattribute vec4 a_position;\nattribute vec2 a_texCoord;\nvarying vec2 v_texCoord;\nvarying vec4 v_myPos;\nuniform mat4 u_clipMatrix;\nvoid main() {\n  gl_Position = u_clipMatrix * a_position;\n  v_myPos = u_clipMatrix * a_position;\n  v_texCoord = a_texCoord;\n  v_texCoord.y = 1.0 - v_texCoord.y;\n}", Ye = "\nprecision mediump float;\nvarying vec2 v_texCoord;\nvarying vec4 v_myPos;\nuniform vec4 u_baseColor;\nuniform vec4 u_channelFlag;\nuniform sampler2D s_texture0;\nvoid main() {\n  float isInside =\n    step(u_baseColor.x, v_myPos.x / v_myPos.w)\n    * step(u_baseColor.y, v_myPos.y / v_myPos.w)\n    * step(v_myPos.x / v_myPos.w, u_baseColor.z)\n    * step(v_myPos.y / v_myPos.w, u_baseColor.w);\n  gl_FragColor = u_channelFlag * texture2D(s_texture0, v_texCoord).a * isInside;\n}", Xe = class {
	constructor(e) {
		this.clippedDrawableIndices = [], this.isUsing = !1, this.layoutChannelIndex = 0, this.layoutBounds = {
			x: 0,
			y: 0,
			width: 1,
			height: 1
		}, this.allClippedDrawRect = {
			x: 0,
			y: 0,
			width: 0,
			height: 0
		}, this.matrixForMask = new z(), this.matrixForDraw = new z(), this.clippingIdList = e, this.clippingIdCount = e.length;
	}
}, J = 4, Ze = 36, Qe = [
	{
		r: 1,
		g: 0,
		b: 0,
		a: 0
	},
	{
		r: 0,
		g: 1,
		b: 0,
		a: 0
	},
	{
		r: 0,
		g: 0,
		b: 1,
		a: 0
	},
	{
		r: 0,
		g: 0,
		b: 0,
		a: 1
	}
], $e = class {
	constructor() {
		this.contextsForMask = [], this.contextsForDraw = [], this.clippingMaskBufferSize = 256;
	}
	initialize(e) {
		this.contextsForMask.length = 0;
		let t = e.getDrawableCount(), n = e.getDrawableMasks(), r = e.getDrawableMaskCounts();
		this.contextsForDraw = Array(t).fill(null);
		for (let e = 0; e < t; ++e) {
			if (r[e] <= 0) continue;
			let t = this.findSameClip(n[e]);
			t || (t = new Xe(n[e]), this.contextsForMask.push(t)), t.clippedDrawableIndices.push(e), this.contextsForDraw[e] = t;
		}
	}
	findSameClip(e) {
		for (let t of this.contextsForMask) {
			if (t.clippingIdCount !== e.length) continue;
			let n = 0;
			for (let r = 0; r < t.clippingIdCount; ++r) {
				let i = t.clippingIdList[r];
				for (let t = 0; t < e.length; ++t) if (e[t] === i) {
					n++;
					break;
				}
			}
			if (n === t.clippingIdCount) return t;
		}
		return null;
	}
	calcBounds(e) {
		let t = 0;
		for (let n of this.contextsForMask) {
			let r = Number.MAX_VALUE, i = Number.MAX_VALUE, a = -Number.MAX_VALUE, o = -Number.MAX_VALUE;
			for (let t of n.clippedDrawableIndices) {
				let n = e.getDrawableVertexCount(t), s = e.getDrawableVertices(t);
				for (let e = 0; e < n; ++e) {
					let t = s[e * 2], n = s[e * 2 + 1];
					t < r && (r = t), t > a && (a = t), n < i && (i = n), n > o && (o = n);
				}
			}
			r === Number.MAX_VALUE ? (n.allClippedDrawRect = {
				x: 0,
				y: 0,
				width: 0,
				height: 0
			}, n.isUsing = !1) : (n.isUsing = !0, n.allClippedDrawRect = {
				x: r,
				y: i,
				width: a - r,
				height: o - i
			}, t++);
		}
		return t;
	}
	setupLayoutBounds(e) {
		if (e <= 0 || e > Ze) {
			for (let e of this.contextsForMask) e.layoutChannelIndex = 0, e.layoutBounds = {
				x: 0,
				y: 0,
				width: 1,
				height: 1
			};
			return;
		}
		let t = Math.ceil(e / J), r = Math.floor(t / J), i = t % J, a = 0;
		for (let t = 0; t < J; ++t) {
			let o = r + +(t < i);
			if (o !== 0) {
				if (o === 1) {
					let e = this.contextsForMask[a++];
					if (!e) break;
					e.layoutChannelIndex = t, e.layoutBounds = {
						x: 0,
						y: 0,
						width: 1,
						height: 1
					};
				} else if (o === 2) for (let e = 0; e < o; ++e) {
					let n = this.contextsForMask[a++];
					if (!n) break;
					n.layoutChannelIndex = t, n.layoutBounds = {
						x: Math.floor(e % 2) * .5,
						y: 0,
						width: .5,
						height: 1
					};
				}
				else if (o <= 4) for (let e = 0; e < o; ++e) {
					let n = this.contextsForMask[a++];
					if (!n) break;
					n.layoutChannelIndex = t;
					let r = Math.floor(e % 2), i = Math.floor(e / 2);
					n.layoutBounds = {
						x: r * .5,
						y: i * .5,
						width: .5,
						height: .5
					};
				}
				else if (o <= 9) for (let e = 0; e < o; ++e) {
					let n = this.contextsForMask[a++];
					if (!n) break;
					n.layoutChannelIndex = t;
					let r = Math.floor(e % 3), i = Math.floor(e / 3);
					n.layoutBounds = {
						x: r / 3,
						y: i / 3,
						width: 1 / 3,
						height: 1 / 3
					};
				}
				else {
					n.error(`Cubism5: unsupported mask count ${e}`);
					for (let e = 0; e < o; ++e) {
						let e = this.contextsForMask[a++];
						if (!e) break;
						e.layoutChannelIndex = 0, e.layoutBounds = {
							x: 0,
							y: 0,
							width: 1,
							height: 1
						};
					}
				}
			}
		}
	}
	setupContextMatrices(e) {
		let t = .05, n = e.layoutBounds, r = e.allClippedDrawRect, i = {
			x: r.x - r.width * t,
			y: r.y - r.height * t,
			width: r.width + r.width * t * 2,
			height: r.height + r.height * t * 2
		}, a = i.width === 0 ? 0 : n.width / i.width, o = i.height === 0 ? 0 : n.height / i.height, s = e.matrixForMask;
		s.loadIdentity(), s.translateRelative(-1, -1), s.scaleRelative(2, 2), s.translateRelative(n.x, n.y), s.scaleRelative(a, o), s.translateRelative(-i.x, -i.y);
		let c = e.matrixForDraw;
		c.loadIdentity(), c.translateRelative(n.x, n.y), c.scaleRelative(a, o), c.translateRelative(-i.x, -i.y);
	}
};
function et(e, t, n) {
	let r = e.createShader(t);
	if (!r) throw Error("Failed to create shader");
	if (e.shaderSource(r, n), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS)) {
		let t = e.getShaderInfoLog(r);
		throw e.deleteShader(r), Error(`Shader compile failed: ${t}`);
	}
	return r;
}
var tt = class {
	constructor(e) {
		this.programNormal = null, this.programMasked = null, this.programMaskedInverted = null, this.programMask = null, this.vertexBuffer = null, this.uvBuffer = null, this.indexBuffer = null, this.maskFrameBuffer = null, this.maskTexture = null, this.clippingManager = null, this.sortedDrawableIndices = [], this.gl = e;
	}
	createProgram(e, t) {
		let n = this.gl, r = n.createProgram();
		if (!r) throw Error("Failed to create program");
		let i = et(n, n.VERTEX_SHADER, e), a = et(n, n.FRAGMENT_SHADER, t);
		if (n.attachShader(r, i), n.attachShader(r, a), n.linkProgram(r), n.deleteShader(i), n.deleteShader(a), !n.getProgramParameter(r, n.LINK_STATUS)) {
			let e = n.getProgramInfoLog(r);
			throw n.deleteProgram(r), Error(`Program link failed: ${e}`);
		}
		return {
			program: r,
			attributePosition: n.getAttribLocation(r, "a_position"),
			attributeTexCoord: n.getAttribLocation(r, "a_texCoord"),
			uniformMatrix: n.getUniformLocation(r, "u_matrix"),
			uniformClipMatrix: n.getUniformLocation(r, "u_clipMatrix"),
			uniformBaseColor: n.getUniformLocation(r, "u_baseColor"),
			uniformChannelFlag: n.getUniformLocation(r, "u_channelFlag"),
			uniformMultiplyColor: n.getUniformLocation(r, "u_multiplyColor"),
			uniformScreenColor: n.getUniformLocation(r, "u_screenColor"),
			samplerTexture0: n.getUniformLocation(r, "s_texture0"),
			samplerTexture1: n.getUniformLocation(r, "s_texture1")
		};
	}
	initialize(e) {
		let t = this.gl;
		if (this.programNormal = this.createProgram(Ue, Ge), this.programMasked = this.createProgram(We, Ke), this.programMaskedInverted = this.createProgram(We, qe), this.programMask = this.createProgram(Je, Ye), this.vertexBuffer = t.createBuffer(), this.uvBuffer = t.createBuffer(), this.indexBuffer = t.createBuffer(), (() => {
			let t = e.getDrawableMaskCounts();
			for (let e = 0; e < t.length; ++e) if (t[e] > 0) return !0;
			return !1;
		})()) {
			this.clippingManager = new $e(), this.clippingManager.initialize(e);
			let n = this.clippingManager.clippingMaskBufferSize;
			this.maskTexture = t.createTexture(), t.bindTexture(t.TEXTURE_2D, this.maskTexture), t.texImage2D(t.TEXTURE_2D, 0, t.RGBA, n, n, 0, t.RGBA, t.UNSIGNED_BYTE, null), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, t.LINEAR), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, t.LINEAR), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, t.CLAMP_TO_EDGE), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, t.CLAMP_TO_EDGE), t.bindTexture(t.TEXTURE_2D, null), this.maskFrameBuffer = t.createFramebuffer(), t.bindFramebuffer(t.FRAMEBUFFER, this.maskFrameBuffer), t.framebufferTexture2D(t.FRAMEBUFFER, t.COLOR_ATTACHMENT0, t.TEXTURE_2D, this.maskTexture, 0), t.bindFramebuffer(t.FRAMEBUFFER, null);
		}
		this.sortedDrawableIndices = Array(e.getDrawableCount());
	}
	release() {
		let e = this.gl;
		for (let t of [
			this.programNormal,
			this.programMasked,
			this.programMaskedInverted,
			this.programMask
		]) t && e.deleteProgram(t.program);
		this.programNormal = this.programMasked = this.programMaskedInverted = this.programMask = null, this.vertexBuffer && e.deleteBuffer(this.vertexBuffer), this.uvBuffer && e.deleteBuffer(this.uvBuffer), this.indexBuffer && e.deleteBuffer(this.indexBuffer), this.vertexBuffer = this.uvBuffer = this.indexBuffer = null, this.maskFrameBuffer && e.deleteFramebuffer(this.maskFrameBuffer), this.maskTexture && e.deleteTexture(this.maskTexture), this.maskFrameBuffer = null, this.maskTexture = null, this.clippingManager = null;
	}
	drawModel(e, t, n) {
		let r = this.gl;
		if (!this.programNormal) return;
		r.disable(r.SCISSOR_TEST), r.disable(r.STENCIL_TEST), r.disable(r.DEPTH_TEST), r.enable(r.BLEND), r.colorMask(!0, !0, !0, !0), this.clippingManager && this.maskFrameBuffer && this.drawClippingMasks(e, n);
		let i = e.getDrawableRenderOrders(), a = e.getDrawableCount(), o = this.sortedDrawableIndices;
		for (let e = 0; e < a; ++e) o[e] = e;
		o.sort((e, t) => i[e] - i[t]);
		for (let i = 0; i < a; ++i) {
			let a = o[i];
			if (!e.isDrawableVisible(a)) continue;
			let s = this.clippingManager ? this.clippingManager.contextsForDraw[a] : null, c = s != null && s.isUsing && this.maskTexture != null, l = e.isDrawableInvertedMask(a), u = c ? l ? this.programMaskedInverted : this.programMasked : this.programNormal;
			r.useProgram(u.program), this.bindMesh(e, a, u), e.isDrawableAdditiveBlend(a) ? r.blendFuncSeparate(r.ONE, r.ONE, r.ZERO, r.ONE) : e.isDrawableMultiplicativeBlend(a) ? r.blendFuncSeparate(r.DST_COLOR, r.ONE_MINUS_SRC_ALPHA, r.ZERO, r.ONE) : r.blendFuncSeparate(r.ONE, r.ONE_MINUS_SRC_ALPHA, r.ONE, r.ONE_MINUS_SRC_ALPHA), e.isDrawableDoubleSided(a) ? r.disable(r.CULL_FACE) : (r.enable(r.CULL_FACE), r.cullFace(r.BACK)), r.frontFace(r.CCW);
			let d = e.getDrawableTextureIndex(a), f = n.get(d);
			r.activeTexture(r.TEXTURE0), r.bindTexture(r.TEXTURE_2D, f == null ? null : f), r.uniform1i(u.samplerTexture0, 0), r.uniformMatrix4fv(u.uniformMatrix, !1, t.getArray());
			let p = e.getDrawableOpacity(a) * e.modelOpacity;
			r.uniform4f(u.uniformBaseColor, 1, 1, 1, p);
			let m = e.getDrawableMultiplyColor(a);
			r.uniform4f(u.uniformMultiplyColor, m.r, m.g, m.b, m.a);
			let h = e.getDrawableScreenColor(a);
			if (r.uniform4f(u.uniformScreenColor, h.r, h.g, h.b, h.a), c && s) {
				r.activeTexture(r.TEXTURE1), r.bindTexture(r.TEXTURE_2D, this.maskTexture), r.uniform1i(u.samplerTexture1, 1), r.uniformMatrix4fv(u.uniformClipMatrix, !1, s.matrixForDraw.getArray());
				let e = Qe[s.layoutChannelIndex];
				r.uniform4f(u.uniformChannelFlag, e.r, e.g, e.b, e.a);
			}
			r.drawElements(r.TRIANGLES, e.getDrawableVertexIndexCount(a), r.UNSIGNED_SHORT, 0);
		}
		r.useProgram(null), r.disable(r.CULL_FACE);
	}
	bindMesh(e, t, n) {
		let r = this.gl;
		r.bindBuffer(r.ARRAY_BUFFER, this.vertexBuffer), r.bufferData(r.ARRAY_BUFFER, e.getDrawableVertices(t), r.DYNAMIC_DRAW), r.enableVertexAttribArray(n.attributePosition), r.vertexAttribPointer(n.attributePosition, 2, r.FLOAT, !1, 0, 0), r.bindBuffer(r.ARRAY_BUFFER, this.uvBuffer), r.bufferData(r.ARRAY_BUFFER, e.getDrawableVertexUvs(t), r.DYNAMIC_DRAW), r.enableVertexAttribArray(n.attributeTexCoord), r.vertexAttribPointer(n.attributeTexCoord, 2, r.FLOAT, !1, 0, 0), r.bindBuffer(r.ELEMENT_ARRAY_BUFFER, this.indexBuffer), r.bufferData(r.ELEMENT_ARRAY_BUFFER, e.getDrawableVertexIndices(t), r.DYNAMIC_DRAW);
	}
	drawClippingMasks(e, t) {
		let n = this.gl, r = this.clippingManager, i = r.calcBounds(e);
		if (i <= 0) return;
		r.setupLayoutBounds(i);
		for (let e of r.contextsForMask) e.isUsing && r.setupContextMatrices(e);
		let a = r.clippingMaskBufferSize, o = n.getParameter(n.VIEWPORT);
		n.bindFramebuffer(n.FRAMEBUFFER, this.maskFrameBuffer), n.viewport(0, 0, a, a), n.clearColor(1, 1, 1, 1), n.clear(n.COLOR_BUFFER_BIT);
		let s = this.programMask;
		n.useProgram(s.program), n.blendFuncSeparate(n.ZERO, n.ONE_MINUS_SRC_COLOR, n.ZERO, n.ONE_MINUS_SRC_ALPHA);
		for (let i of r.contextsForMask) {
			if (!i.isUsing) continue;
			let r = Qe[i.layoutChannelIndex], a = i.layoutBounds;
			n.uniformMatrix4fv(s.uniformClipMatrix, !1, i.matrixForMask.getArray()), n.uniform4f(s.uniformChannelFlag, r.r, r.g, r.b, r.a), n.uniform4f(s.uniformBaseColor, a.x * 2 - 1, a.y * 2 - 1, (a.x + a.width) * 2 - 1, (a.y + a.height) * 2 - 1);
			for (let r = 0; r < i.clippingIdCount; ++r) {
				var c;
				let a = i.clippingIdList[r];
				this.bindMesh(e, a, s), e.isDrawableDoubleSided(a) ? n.disable(n.CULL_FACE) : (n.enable(n.CULL_FACE), n.cullFace(n.BACK)), n.frontFace(n.CCW);
				let o = e.getDrawableTextureIndex(a);
				n.activeTexture(n.TEXTURE0), n.bindTexture(n.TEXTURE_2D, (c = t.get(o)) == null ? null : c), n.uniform1i(s.samplerTexture0, 0), n.drawElements(n.TRIANGLES, e.getDrawableVertexIndexCount(a), n.UNSIGNED_SHORT, 0);
			}
		}
		n.useProgram(null), n.disable(n.CULL_FACE), n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(o[0], o[1], o[2], o[3]);
	}
}, nt = class {
	constructor(e) {
		var t, n, r, i, a, o, s, c, l, u, d;
		this.raw = e;
		let f = (t = e.FileReferences) == null ? {} : t;
		this.mocFile = (n = f.Moc) == null ? "" : n, this.textures = (r = f.Textures) == null ? [] : r, this.physicsFile = (i = f.Physics) == null ? null : i, this.poseFile = (a = f.Pose) == null ? null : a, this.displayInfoFile = (o = f.DisplayInfo) == null ? null : o, this.userDataFile = (s = f.UserData) == null ? null : s, this.layout = e.Layout, this.expressions = ((c = f.Expressions) == null ? [] : c).map((e) => {
			var t, n;
			return {
				name: String((t = e.Name) == null ? "" : t),
				file: String((n = e.File) == null ? "" : n)
			};
		}), this.motions = {};
		let p = (l = f.Motions) == null ? {} : l;
		for (let e of Object.keys(p)) {
			var m;
			this.motions[e] = ((m = p[e]) == null ? [] : m).map((e) => {
				var t;
				return {
					file: String((t = e.File) == null ? "" : t),
					sound: e.Sound ? String(e.Sound) : void 0,
					fadeInTime: typeof e.FadeInTime == "number" ? e.FadeInTime : -1,
					fadeOutTime: typeof e.FadeOutTime == "number" ? e.FadeOutTime : -1
				};
			});
		}
		this.motionGroups = Object.keys(this.motions), this.hitAreas = ((u = e.HitAreas) == null ? [] : u).map((e) => {
			var t, n;
			return {
				id: String((t = e.Id) == null ? "" : t),
				name: String((n = e.Name) == null ? "" : n)
			};
		}), this.eyeBlinkParameterIds = [], this.lipSyncParameterIds = [];
		for (let t of (d = e.Groups) == null ? [] : d) (t == null ? void 0 : t.Target) === "Parameter" && (t.Name === "EyeBlink" ? this.eyeBlinkParameterIds.push(String(t.Id)) : t.Name === "LipSync" && this.lipSyncParameterIds.push(String(t.Id)));
	}
	getMotionCount(e) {
		var t, n;
		return (t = (n = this.motions[e]) == null ? void 0 : n.length) == null ? 0 : t;
	}
	getMotion(e, t) {
		var n, r;
		return (n = (r = this.motions[e]) == null ? void 0 : r[t]) == null ? null : n;
	}
}, rt = class {
	constructor(e) {
		this.textures = /* @__PURE__ */ new Map(), this.gl = e;
	}
	async load(e, t) {
		let n = this.gl, r = await m(t), i = n.createTexture();
		if (!i) throw Error("Failed to create WebGL texture.");
		return n.bindTexture(n.TEXTURE_2D, i), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MIN_FILTER, n.LINEAR_MIPMAP_LINEAR), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MAG_FILTER, n.LINEAR), n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1), n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL, 0), n.texImage2D(n.TEXTURE_2D, 0, n.RGBA, n.RGBA, n.UNSIGNED_BYTE, r), n.generateMipmap(n.TEXTURE_2D), n.bindTexture(n.TEXTURE_2D, null), this.textures.set(e, i), i;
	}
	get(e) {
		return this.textures.get(e);
	}
	release() {
		for (let e of this.textures.values()) this.gl.deleteTexture(e);
		this.textures.clear(), n.trace("Cubism5 textures released");
	}
}, it = 1, at = 2, ot = .8, st = 2, ct = "Idle", lt = "TapBody", ut = "Head", dt = "Body";
function ft(e) {
	return e.substring(0, e.lastIndexOf("/") + 1);
}
var pt = class {
	constructor() {
		this.version = 5, this.events = new s(), this.canvas = null, this.gl = null, this.model = null, this.settings = null, this.modelHomeDir = "", this.renderer = null, this.textureManager = null, this.motionManager = new Ee(), this.expressionManager = new Oe(), this.motions = /* @__PURE__ */ new Map(), this.expressions = /* @__PURE__ */ new Map(), this.physics = null, this.pose = null, this.eyeBlink = null, this.breath = fe.createDefault(), this.targetPoint = new pe(), this.lipSync = new he(), this.modelMatrix = null, this.viewMatrix = new be(), this.deviceToScreen = new z(), this.drawFrameId = null, this.lastTimeSeconds = 0, this.needResize = !1, this.resizeObserver = null, this.loading = !1, this.destroyed = !1, this.boundMouseMove = null, this.boundMouseOut = null, this.boundPointerDown = null;
	}
	async attach(e) {
		this.canvas = e, window.__cubism5Runtime = this;
		let t = e.getContext("webgl2", {
			premultipliedAlpha: !0,
			preserveDrawingBuffer: !0
		});
		if (!t) throw n.error("Cubism5: cannot initialize WebGL2. This browser does not support it."), Error("WebGL2 is not available");
		this.gl = t, this.resizeCanvas(), this.setupViewMatrices(), this.bindEvents(), t.enable(t.BLEND), t.blendFunc(t.SRC_ALPHA, t.ONE_MINUS_SRC_ALPHA), this.startLoop();
	}
	resizeCanvas() {
		var e;
		let t = this.canvas;
		if (!t) return;
		let n = window.devicePixelRatio || 1;
		t.width = Math.max(1, Math.round(t.clientWidth * n)), t.height = Math.max(1, Math.round(t.clientHeight * n)), (e = this.gl) == null || e.viewport(0, 0, t.width, t.height);
	}
	setupViewMatrices() {
		let e = this.canvas;
		if (!e) return;
		let { width: t, height: n } = e, r = t / n, i = -r, a = r;
		if (this.viewMatrix.loadIdentity(), this.viewMatrix.setScreenRect(i, a, -1, 1), this.viewMatrix.scale(it, it), this.viewMatrix.setMaxScale(at), this.viewMatrix.setMinScale(ot), this.viewMatrix.setMaxScreenRect(-2, st, -2, st), this.deviceToScreen.loadIdentity(), t > n) {
			let e = Math.abs(a - i);
			this.deviceToScreen.scaleRelative(e / t, -e / t);
		} else this.deviceToScreen.scaleRelative(2 / n, -2 / n);
		this.deviceToScreen.translateRelative(-t * .5, -n * .5);
	}
	bindEvents() {
		this.boundMouseMove = (e) => this.onMouseMove(e), this.boundMouseOut = () => this.onMouseOut(), this.boundPointerDown = (e) => this.onPointerDown(e), document.addEventListener("mousemove", this.boundMouseMove, { passive: !0 }), document.addEventListener("mouseout", this.boundMouseOut, { passive: !0 }), document.addEventListener("pointerdown", this.boundPointerDown, { passive: !0 }), typeof ResizeObserver < "u" && this.canvas && (this.resizeObserver = new ResizeObserver(() => {
			this.needResize = !0;
		}), this.resizeObserver.observe(this.canvas));
	}
	unbindEvents() {
		var e;
		this.boundMouseMove && document.removeEventListener("mousemove", this.boundMouseMove), this.boundMouseOut && document.removeEventListener("mouseout", this.boundMouseOut), this.boundPointerDown && document.removeEventListener("pointerdown", this.boundPointerDown), this.boundMouseMove = this.boundMouseOut = this.boundPointerDown = null, (e = this.resizeObserver) == null || e.disconnect(), this.resizeObserver = null;
	}
	async loadModel(e, t) {
		if (!this.gl || !this.canvas) throw Error("Cubism5Runtime.attach() must succeed before loadModel()");
		if (this.loading) n.warn("Cubism5: still loading, abort.");
		else {
			this.loading = !0;
			try {
				this.releaseModel(), this.modelHomeDir = ft(e), this.settings = new nt(t);
				let r = await p(this.modelHomeDir + this.settings.mocFile), i = xe.create(r);
				if (!i) throw Error(`Failed to create model from ${this.settings.mocFile}`);
				this.model = i, this.textureManager = new rt(this.gl), await Promise.all(this.settings.textures.map((e, t) => this.textureManager.load(t, this.modelHomeDir + e).catch((t) => (n.error(`Cubism5: failed to load texture ${e}`, t), null)))), this.renderer = new tt(this.gl), this.renderer.initialize(i), this.modelMatrix = i.createModelMatrix(), this.modelMatrix.setupFromLayout(this.settings.layout);
				let a = [];
				this.settings.physicsFile && a.push(ze.load(this.modelHomeDir + this.settings.physicsFile).then((e) => {
					this.physics = e;
				})), this.settings.poseFile && a.push(He.load(this.modelHomeDir + this.settings.poseFile).then((e) => {
					this.pose = e;
				}));
				for (let e of this.settings.expressions) a.push(De.load(this.modelHomeDir + e.file).then((t) => {
					t && this.expressions.set(e.name, t);
				}));
				await Promise.all(a), this.settings.eyeBlinkParameterIds.length > 0 && (this.eyeBlink = new de(this.settings.eyeBlinkParameterIds)), await this.preloadMotions(), i.saveParameters(), n.info(`Cubism5: model ${e} loaded`);
			} finally {
				this.loading = !1;
			}
		}
	}
	async preloadMotions() {
		let e = this.settings, t = [];
		for (let n of e.motionGroups) for (let r = 0; r < e.getMotionCount(n); ++r) {
			let i = e.getMotion(n, r);
			t.push(V.load(this.modelHomeDir + i.file).then((t) => {
				t && (t.setEffectIds(e.eyeBlinkParameterIds, e.lipSyncParameterIds), i.fadeInTime >= 0 && (t.fadeInSeconds = i.fadeInTime), i.fadeOutTime >= 0 && (t.fadeOutSeconds = i.fadeOutTime), this.motions.set(`${n}_${r}`, t));
			}));
		}
		await Promise.all(t);
	}
	startLoop() {
		if (this.drawFrameId !== null) return;
		this.lastTimeSeconds = performance.now() / 1e3;
		let e = () => {
			this.update(), this.destroyed || (this.drawFrameId = window.requestAnimationFrame(e));
		};
		this.drawFrameId = window.requestAnimationFrame(e);
	}
	stopLoop() {
		this.drawFrameId !== null && (window.cancelAnimationFrame(this.drawFrameId), this.drawFrameId = null);
	}
	update() {
		let e = this.gl, t = this.canvas;
		if (!e || !t || e.isContextLost()) return;
		this.needResize && (this.resizeCanvas(), this.setupViewMatrices(), this.needResize = !1);
		let n = performance.now() / 1e3, r = n - this.lastTimeSeconds;
		this.lastTimeSeconds = n, r < 0 && (r = 0);
		let i = this.model;
		i && this.renderer && this.textureManager && !this.loading ? (this.updateModel(i, r), this.render(i)) : (e.clearColor(0, 0, 0, 0), e.clear(e.COLOR_BUFFER_BIT));
	}
	updateModel(e, t) {
		var n, r;
		e.loadParameters();
		let i = !1;
		this.motionManager.isFinished() ? this.startRandomMotion(ct, "idle") : i = this.motionManager.updateMotion(e, t, () => {
			this.events.emit("motionFinished", {});
		}), this.expressionManager.updateMotion(e, t), e.saveParameters(), !i && this.eyeBlink && this.eyeBlink.updateParameters(e, t), this.targetPoint.update(t), me(e, this.targetPoint.getX(), this.targetPoint.getY()), this.breath.updateParameters(e, t), (n = this.physics) == null || n.evaluate(e, t), this.settings && this.settings.lipSyncParameterIds.length > 0 && this.lipSync.apply(e, this.settings.lipSyncParameterIds), (r = this.pose) == null || r.updateParameters(e, t), e.update();
	}
	render(e) {
		let t = this.gl, { width: n, height: r } = this.canvas;
		t.bindFramebuffer(t.FRAMEBUFFER, null), t.viewport(0, 0, n, r), t.clearColor(0, 0, 0, 0), t.clear(t.COLOR_BUFFER_BIT);
		let i = new z();
		if (e.getCanvasWidth() > 1 && n < r) {
			var a;
			(a = this.modelMatrix) == null || a.setWidth(2), i.scale(1, n / r);
		} else i.scale(r / n, 1);
		i.multiplyByMatrix(this.viewMatrix);
		let o = i.clone();
		this.modelMatrix && o.multiplyByMatrix(this.modelMatrix), this.renderer.drawModel(e, o, this.textureManager);
	}
	toViewCoords(e, t) {
		let n = this.canvas;
		if (!n) return {
			x: 0,
			y: 0
		};
		let r = n.getBoundingClientRect(), i = (e - r.left) / r.width * n.width, a = (t - r.top) / r.height * n.height, o = this.deviceToScreen.transformX(i), s = this.deviceToScreen.transformY(a);
		return {
			x: this.viewMatrix.invertTransformX(o),
			y: this.viewMatrix.invertTransformY(s)
		};
	}
	onMouseMove(e) {
		if (!this.model) return;
		let { x: t, y: n } = this.toViewCoords(e.clientX, e.clientY);
		this.targetPoint.set(t, n), this.isHit(dt, t, n) && this.events.emit("hoverBody", void 0);
	}
	onMouseOut() {
		this.targetPoint.set(0, 0);
	}
	onPointerDown(e) {
		if (!this.model) return;
		let { x: t, y: n } = this.toViewCoords(e.clientX, e.clientY);
		this.targetPoint.set(t, n), this.isHit(ut, t, n) ? (this.setExpression(), this.events.emit("tapHead", void 0)) : this.isHit(dt, t, n) && (this.startRandomMotion(lt, "normal"), this.events.emit("tapBody", void 0));
	}
	isHit(e, t, n) {
		let r = this.model, i = this.settings;
		if (!r || !i || !this.modelMatrix) return !1;
		let a = i.hitAreas.find((t) => t.name.toLowerCase() === e.toLowerCase());
		if (!a) return !1;
		let o = r.getDrawableIndex(a.id);
		if (o < 0 || !r.isDrawableVisible(o) || r.getDrawableOpacity(o) <= 0) return !1;
		let s = r.getDrawableVertexCount(o), c = r.getDrawableVertices(o);
		if (s <= 0) return !1;
		let l = c[0], u = c[0], d = c[1], f = c[1];
		for (let e = 1; e < s; ++e) {
			let t = c[e * 2], n = c[e * 2 + 1];
			t < l && (l = t), t > u && (u = t), n < d && (d = n), n > f && (f = n);
		}
		let p = this.modelMatrix.invertTransformX(t), m = this.modelMatrix.invertTransformY(n);
		return l <= p && p <= u && d <= m && m <= f;
	}
	async startMotion(e, t, r = "normal") {
		let i = this.settings;
		if (!i) return !1;
		let a = e;
		if (!a) {
			let e = i.motionGroups.filter((e) => e !== ct && i.getMotionCount(e) > 0);
			if (e.length === 0) return !1;
			a = e[Math.floor(Math.random() * e.length)];
		}
		let o = i.getMotionCount(a);
		if (o <= 0) return !1;
		let s = t == null ? Math.floor(Math.random() * o) : t;
		if (s < 0 || s >= o) return !1;
		let c = j[r];
		if (c === j.force) this.motionManager.reservePriority = c;
		else if (!this.motionManager.reserveMotion(c)) return n.trace("Cubism5: motion is already running at higher priority."), !1;
		let l = `${a}_${s}`, u = this.motions.get(l);
		if (!u) {
			var d;
			let e = i.getMotion(a, s);
			if (!e || (u = (d = await V.load(this.modelHomeDir + e.file)) == null ? void 0 : d, !u)) return this.motionManager.reservePriority = 0, !1;
			u.setEffectIds(i.eyeBlinkParameterIds, i.lipSyncParameterIds), e.fadeInTime >= 0 && (u.fadeInSeconds = e.fadeInTime), e.fadeOutTime >= 0 && (u.fadeOutSeconds = e.fadeOutTime), this.motions.set(l, u);
		}
		let f = i.getMotion(a, s);
		return f != null && f.sound && this.lipSync.play(this.modelHomeDir + f.sound), this.motionManager.startMotionPriority(u, c), !0;
	}
	async startRandomMotion(e, t) {
		let n = this.settings;
		if (!n || n.getMotionCount(e) === 0) return !1;
		let r = Math.floor(Math.random() * n.getMotionCount(e));
		return this.startMotion(e, r, t);
	}
	async setExpression(e) {
		if (this.expressions.size === 0) return;
		let t = e;
		if (!t) {
			let e = Array.from(this.expressions.keys());
			t = e[Math.floor(Math.random() * e.length)];
		}
		let r = this.expressions.get(t);
		r ? this.expressionManager.startExpression(r) : n.warn(`Cubism5: expression ${t} not found`);
	}
	getMotionGroups() {
		var e, t;
		return (e = (t = this.settings) == null ? void 0 : t.motionGroups) == null ? [] : e;
	}
	getExpressions() {
		return Array.from(this.expressions.keys());
	}
	hitTest(e, t, n) {
		let { x: r, y: i } = this.toViewCoords(t, n);
		return this.isHit(e, r, i);
	}
	setDrag(e, t) {
		this.targetPoint.set(e, t);
	}
	lookFront() {
		this.targetPoint.set(0, 0);
	}
	adjustScale(e) {
		this.viewMatrix.adjustScale(0, 0, e);
	}
	snapshot() {
		try {
			var e, t;
			return (e = (t = this.canvas) == null ? void 0 : t.toDataURL()) == null ? null : e;
		} catch (e) {
			return n.warn("Cubism5: snapshot failed", e), null;
		}
	}
	releaseModel() {
		var e, t, n;
		this.lipSync.stop(), this.motionManager.stopAllMotions(), this.expressionManager.stopAllMotions(), this.motions.clear(), this.expressions.clear(), this.physics = null, this.pose = null, this.eyeBlink = null, (e = this.renderer) == null || e.release(), this.renderer = null, (t = this.textureManager) == null || t.release(), this.textureManager = null, (n = this.model) == null || n.release(), this.model = null, this.settings = null, this.modelMatrix = null;
	}
	destroy() {
		this.destroyed = !0, this.stopLoop(), this.unbindEvents(), this.releaseModel(), this.lipSync.release(), this.events.clear(), this.canvas = null, this.gl = null;
	}
};
// src/runtime/factory.ts
function Y(e) {
	return (e == null ? void 0 : e.Version) === 3 || e != null && e.FileReferences ? 3 : 2;
}
var mt = class {
	constructor(e = {}) {
		this.loading = /* @__PURE__ */ new Map(), this.options = e;
	}
	ensureCore(e) {
		let t = this.loading.get(e);
		if (t) return t;
		let r = e === 2 ? this.options.cubism2Path : this.options.cubism5Path, i = e === 2 ? "Live2D" : "Live2DCubismCore", a = (async () => {
			if (!(i in window)) {
				if (!r) throw Error(`No cubism${e}Path configured, cannot load ${i} core.`);
				await d(r, "js");
			}
			if (!(i in window)) throw Error(`${i} is not available after loading ${r}.`);
		})();
		return this.loading.set(e, a), a.catch((t) => {
			this.loading.delete(e), n.error(t);
		}), a;
	}
	async create(e) {
		return Y(e) === 2 ? (await this.ensureCore(2), new ue()) : (await this.ensureCore(5), new pt());
	}
}, ht = class e {
	constructor(e, t, i) {
		var a;
		this.modelList = null;
		let { apiPath: o, cdnPath: s } = e, c = !1;
		typeof s == "string" ? (s.endsWith("/") || (s += "/"), c = !0) : typeof o == "string" && (o.endsWith("/") || (o += "/"), s = o, c = !0, n.warn("apiPath option is deprecated. Please use cdnPath instead.")), this.useCDN = c, this.cdnPath = s || "", this.store = t, this.localModels = (a = e.models) == null ? [] : a;
		let l = t.getNumber(r.modelId, -1);
		this._modelId = l >= 0 ? l : i == null ? 0 : i, this._textureId = t.getNumber(r.modelTexturesId, -1), this._textureId < 0 && (this._textureId = 0);
	}
	static async create(t, n, r) {
		let i = new e({
			cdnPath: t.cdnPath,
			apiPath: t.apiPath,
			models: n
		}, r, t.modelId);
		if (!i.useCDN && i.localModels.length === 0) throw Error("Invalid initWidget argument: no models configured.");
		if (i.useCDN) {
			if (i.modelList = await f(`${i.cdnPath}model_list.json`), !i.modelList) throw Error(`Failed to load model list from ${i.cdnPath}`);
			i.modelId >= i.modelList.models.length && (i.modelId = 0);
			let e = i.modelList.models[i.modelId];
			if (Array.isArray(e)) i.textureId >= e.length && (i.textureId = 0);
			else {
				let t = await f(`${i.cdnPath}model/${e}/index.json`);
				if (t && Y(t) === 2) {
					let t = await i.loadTextureCache(e);
					t.length > 0 && i.textureId >= t.length && (i.textureId = 0);
				}
			}
		} else {
			var a, o;
			i.modelId >= i.localModels.length && (i.modelId = 0);
			let e = (a = (o = i.localModels[i.modelId]) == null ? void 0 : o.paths) == null ? [] : a;
			i.textureId >= e.length && (i.textureId = 0);
		}
		return i;
	}
	get modelId() {
		return this._modelId;
	}
	set modelId(e) {
		this._modelId = e, this.store.setNumber(r.modelId, e);
	}
	get textureId() {
		return this._textureId;
	}
	set textureId(e) {
		this._textureId = e, this.store.setNumber(r.modelTexturesId, e);
	}
	get modelCount() {
		var e, t;
		return this.useCDN ? (e = (t = this.modelList) == null ? void 0 : t.models.length) == null ? 0 : e : this.localModels.length;
	}
	async textureCount() {
		var e, t;
		if (this.useCDN) {
			var n;
			let e = (n = this.modelList) == null ? void 0 : n.models[this.modelId];
			if (Array.isArray(e)) return e.length;
			if (!e) return 1;
			let t = await f(`${this.cdnPath}model/${e}/index.json`);
			return t && Y(t) === 2 ? (await this.loadTextureCache(e)).length : 1;
		}
		return (e = (t = this.localModels[this.modelId]) == null ? void 0 : t.paths.length) == null ? 1 : e;
	}
	currentCdnModelName() {
		var e;
		let t = (e = this.modelList) == null ? void 0 : e.models[this.modelId];
		return Array.isArray(t) ? t[this.textureId] : t;
	}
	async loadTextureCache(e) {
		return await f(`${this.cdnPath}model/${e}/textures.cache`) || [];
	}
	async resolveCurrent() {
		if (this.useCDN) {
			var e;
			let t = this.currentCdnModelName();
			if (!t) return null;
			let n = `${this.cdnPath}model/${t}/index.json`, r = await f(n);
			if (!r) return null;
			if (Y(r) === 2) {
				let e = await this.loadTextureCache(t);
				if (e.length > 0) {
					let t = e[this.textureId];
					typeof t == "string" && (t = [t]), r.textures = t;
				}
			}
			return {
				settingPath: n,
				setting: r,
				message: (e = this.modelList) == null || (e = e.messages) == null ? void 0 : e[this.modelId]
			};
		}
		let t = this.localModels[this.modelId];
		if (!t) return null;
		let n = t.paths[this.textureId];
		if (!n) return null;
		let r = await f(n);
		return r ? {
			settingPath: n,
			setting: r,
			message: t.message
		} : null;
	}
	async resolveByPath(e) {
		let t = await f(e);
		return t ? {
			settingPath: e,
			setting: t
		} : null;
	}
	async nextModel() {
		this.textureId = 0;
		let e = this.modelCount;
		return e === 0 ? null : (this.modelId = (this.modelId + 1) % e, this.resolveCurrent());
	}
	async randomTexture() {
		let e = await this.textureCount();
		if (e <= 1) return null;
		let t = Math.floor(Math.random() * (e - 1));
		return this.textureId = t >= this.textureId ? t + 1 : t, this.resolveCurrent();
	}
	async setModelById(e) {
		return e < 0 || e >= this.modelCount ? null : (this.textureId = 0, this.modelId = e, this.resolveCurrent());
	}
	async setTextureById(e) {
		let t = await this.textureCount();
		return e < 0 || e >= t ? null : (this.textureId = e, this.resolveCurrent());
	}
}, X = class {
	constructor(e, t) {
		this.element = e, this.canvas = t, this.winWidth = window.innerWidth, this.winHeight = window.innerHeight, this.onDocumentMouseMove = null, this.onDocumentMouseUp = null, this.onMouseDown = (e) => this.handleMouseDown(e), this.onWindowResize = () => {
			this.winWidth = window.innerWidth, this.winHeight = window.innerHeight;
		}, e.addEventListener("mousedown", this.onMouseDown), window.addEventListener("resize", this.onWindowResize);
	}
	handleMouseDown(e) {
		if (e.button === 2 || e.target !== this.canvas) return;
		e.preventDefault();
		let t = this.element.offsetWidth, n = this.element.offsetHeight, r = e.offsetX, i = e.offsetY;
		this.onDocumentMouseMove = (e) => {
			let a = e.clientX - r, o = e.clientY - i;
			o < 0 ? o = 0 : o >= this.winHeight - n && (o = this.winHeight - n), a < 0 ? a = 0 : a >= this.winWidth - t && (a = this.winWidth - t), this.element.style.top = `${o}px`, this.element.style.left = `${a}px`;
		}, this.onDocumentMouseUp = () => {
			this.onDocumentMouseMove && (document.removeEventListener("mousemove", this.onDocumentMouseMove), this.onDocumentMouseMove = null), this.onDocumentMouseUp && (document.removeEventListener("mouseup", this.onDocumentMouseUp), this.onDocumentMouseUp = null);
		}, document.addEventListener("mousemove", this.onDocumentMouseMove), document.addEventListener("mouseup", this.onDocumentMouseUp);
	}
	destroy() {
		var e;
		this.element.removeEventListener("mousedown", this.onMouseDown), window.removeEventListener("resize", this.onWindowResize), (e = this.onDocumentMouseUp) == null || e.call(this);
	}
};
// src/ui/message-bubble.ts
function gt(e) {
	return Array.isArray(e) ? e[Math.floor(Math.random() * e.length)] : e;
}
var _t = class {
	constructor(e, t) {
		this.element = e, this.events = t, this.timer = null, this.currentPriority = 0;
	}
	show(e, t = {}) {
		var n;
		let { timeout: r = 4e3, priority: i = 8, override: a = !0 } = t;
		if (!e || a && this.currentPriority > i || !a && this.currentPriority >= i) return;
		this.timer && (clearTimeout(this.timer), this.timer = null);
		let o = gt(e);
		this.currentPriority = i, this.element.innerHTML = o, this.element.classList.add("waifu-tips-active"), (n = this.events) == null || n.emit("messageShown", { text: o }), this.timer = setTimeout(() => {
			this.currentPriority = 0, this.element.classList.remove("waifu-tips-active"), this.timer = null;
		}, r);
	}
	clear() {
		this.timer && (clearTimeout(this.timer), this.timer = null), this.currentPriority = 0, this.element.classList.remove("waifu-tips-active");
	}
};
function vt(e, t, n) {
	if (location.pathname === "/") for (let { hour: t, text: n } of e == null ? [] : e) {
		let e = /* @__PURE__ */ new Date(), r = t.split("-")[0], i = t.split("-")[1] || r;
		if (Number(r) <= e.getHours() && e.getHours() <= Number(i)) return n;
	}
	if (!t) return "";
	let r = Z(t, document.title);
	if (document.referrer === "" || !n) return r;
	let i = new URL(document.referrer);
	return location.hostname === i.hostname ? r : `${Z(n, i.hostname)}<br>${r}`;
}
function Z(e, ...t) {
	return e.replace(/\$(\d+)/g, (e, n) => {
		var r;
		return (r = t[parseInt(n, 10) - 1]) == null ? "" : r;
	});
}
// src/ui/tips-controller.ts
function Q(e) {
	return Array.isArray(e) ? e[Math.floor(Math.random() * e.length)] : e;
}
var yt = class {
	constructor(e, t) {
		this.tips = e, this.bubble = t, this.disposers = [], this.idleTimer = null, this.messageTimer = null;
	}
	start() {
		var e, t;
		let n = this.tips, r = [...(e = n.message.default) == null ? [] : e];
		for (let { date: e, text: i } of (t = n.seasons) == null ? [] : t) {
			let t = /* @__PURE__ */ new Date(), n = e.split("-")[0], a = e.split("-")[1] || n;
			if (Number(n.split("/")[0]) <= t.getMonth() + 1 && t.getMonth() + 1 <= Number(a.split("/")[0]) && Number(n.split("/")[1]) <= t.getDate() && t.getDate() <= Number(a.split("/")[1])) {
				let e = Q(i).replace("{year}", String(t.getFullYear()));
				r.push(e);
			}
		}
		let i = !1, a = null, o = () => {
			i = !0;
		};
		window.addEventListener("mousemove", o), window.addEventListener("keydown", o), this.disposers.push(() => {
			window.removeEventListener("mousemove", o), window.removeEventListener("keydown", o);
		}), this.idleTimer = setInterval(() => {
			i ? (i = !1, a && (clearInterval(a), a = null)) : a || (a = setInterval(() => {
				this.bubble.show(r, {
					timeout: 6e3,
					priority: 9
				});
			}, 2e4), this.messageTimer = a);
		}, 1e3);
		let s = null, c = (e) => {
			var t;
			for (let i of (t = n.mouseover) == null ? [] : t) {
				var r;
				let t = e.target;
				if (!(t != null && t.closest(i.selector))) continue;
				if (s === i.selector) return;
				s = i.selector;
				let n = Q(i.text).replace("{text}", (r = t.innerText) == null ? "" : r);
				this.bubble.show(n, {
					timeout: 4e3,
					priority: 8
				});
				return;
			}
		}, l = (e) => {
			var t;
			for (let i of (t = n.click) == null ? [] : t) {
				var r;
				let t = e.target;
				if (!(t != null && t.closest(i.selector))) continue;
				let n = Q(i.text).replace("{text}", (r = t.innerText) == null ? "" : r);
				this.bubble.show(n, {
					timeout: 4e3,
					priority: 8
				});
				return;
			}
		};
		window.addEventListener("mouseover", c), window.addEventListener("click", l), this.disposers.push(() => {
			window.removeEventListener("mouseover", c), window.removeEventListener("click", l);
		});
		let u = () => {};
		console.log("%c", u), u.toString = () => {
			this.bubble.show(n.message.console, {
				timeout: 6e3,
				priority: 9
			});
		};
		let d = () => {
			this.bubble.show(n.message.copy, {
				timeout: 6e3,
				priority: 9
			});
		}, f = () => {
			document.hidden || this.bubble.show(n.message.visibilitychange, {
				timeout: 6e3,
				priority: 9
			});
		};
		window.addEventListener("copy", d), window.addEventListener("visibilitychange", f), this.disposers.push(() => {
			window.removeEventListener("copy", d), window.removeEventListener("visibilitychange", f);
		});
	}
	showWelcome() {
		let e = this.tips;
		this.bubble.show(vt(e.time, e.message.welcome, e.message.referrer), {
			timeout: 7e3,
			priority: 11
		});
	}
	showAttributed(e, t, n, r) {
		this.bubble.show(e, {
			timeout: 6e3,
			priority: 9
		}), setTimeout(() => {
			this.bubble.show(Z(t, n, r), {
				timeout: 4e3,
				priority: 9
			});
		}, 6e3);
	}
	dispose() {
		for (let e of this.disposers) e();
		this.disposers.length = 0, this.idleTimer && clearInterval(this.idleTimer), this.messageTimer && clearInterval(this.messageTimer), this.idleTimer = this.messageTimer = null;
	}
}, bt = 864e5, $ = class {
	constructor(e, t, n) {
		this.config = e, this.shell = t, this.store = n, this.events = new s(), this.mounted = !1, this.destroyedFlag = !1, this.bubble = null, this.tips = null, this.tipsController = null, this.modelService = null, this.runtimeFactory = null, this.dragController = null, this.runtime = null, this.runtimeVersion = null, this.currentSettingPath = null, this.loading = !1, this.runtimeDisposers = [];
	}
	get isMounted() {
		return this.mounted;
	}
	get isDestroyed() {
		return this.destroyedFlag;
	}
	async onToggleClick() {
		this.destroyedFlag || (this.mounted ? this.show() : await this.wake());
	}
	async wake() {
		if (this.mounted || this.destroyedFlag) return;
		this.mounted = !0, this.store.remove(r.waifuDisplay);
		let e = this.shell.mount();
		this.bubble = new _t(e.tips, this.events), this.config.waifuPath && (this.tips = await f(this.config.waifuPath, !1), this.tips ? (this.tipsController = new yt(this.tips, this.bubble), this.tipsController.start(), this.tipsController.showWelcome()) : n.warn(`Failed to load tips config from ${this.config.waifuPath}`)), this.runtimeFactory = new mt({
			cubism2Path: this.config.cubism2Path,
			cubism5Path: this.config.cubism5Path
		}), this.config.motionVolume;
		try {
			var t, i;
			this.modelService = await ht.create(this.config, (t = (i = this.tips) == null ? void 0 : i.models) == null ? [] : t, this.store);
			let e = await this.modelService.resolveCurrent();
			e ? await this.applyModel(e, {
				silent: !1,
				kind: "model"
			}) : n.error("No model could be resolved from the configuration.");
		} catch (e) {
			n.error("Failed to initialize models", e);
		}
		this.config.drag && (this.dragController = new X(e.root, e.canvas)), this.shell.activate();
	}
	on(e, t) {
		return this.events.on(e, t);
	}
	once(e, t) {
		return this.events.once(e, t);
	}
	off(e, t) {
		this.events.off(e, t);
	}
	showMessage(e, t = {}) {
		var n;
		(n = this.bubble) == null || n.show(e, t);
	}
	async motion(e, t, n = "normal") {
		return this.runtime ? this.runtime.startMotion(e, t, n) : !1;
	}
	async expression(e) {
		this.runtime && await this.runtime.setExpression(e);
	}
	async setModel(e, t = {}) {
		var r;
		if (!this.modelService) return;
		let i;
		if (typeof e == "number") {
			if (i = await this.modelService.setModelById(e), !i) {
				n.warn(`setModel: id ${e} out of range`);
				return;
			}
		} else if (i = await this.modelService.resolveByPath(e), !i) {
			n.warn(`setModel: failed to load ${e}`);
			return;
		}
		await this.applyModel(i, {
			silent: (r = t.silent) != null && r,
			kind: "model"
		});
	}
	async nextModel(e = {}) {
		var t;
		if (!this.modelService) return;
		let n = await this.modelService.nextModel();
		n && await this.applyModel(n, {
			silent: (t = e.silent) != null && t,
			kind: "model"
		});
	}
	async setTexture(e, t = {}) {
		var n;
		if (!this.modelService) return;
		let r;
		if (typeof e == "number") {
			if (r = await this.modelService.setTextureById(e), !r) {
				var i;
				this.showBuiltinMessage((i = this.tips) == null ? void 0 : i.message.changeFail, t, 10);
				return;
			}
		} else if (r = await this.modelService.resolveByPath(e), !r) {
			var a;
			this.showBuiltinMessage((a = this.tips) == null ? void 0 : a.message.changeFail, t, 10);
			return;
		}
		await this.applyModel(r, {
			silent: (n = t.silent) != null && n,
			kind: "texture"
		});
	}
	async randomTexture(e = {}) {
		var t;
		if (!this.modelService) return;
		let n = await this.modelService.randomTexture();
		if (n) await this.applyModel(n, {
			silent: (t = e.silent) != null && t,
			kind: "texture"
		});
		else {
			var r;
			this.showBuiltinMessage((r = this.tips) == null ? void 0 : r.message.changeFail, e, 10);
		}
	}
	getModelInfo() {
		var e, t, n, r, i, a, o, s, c, l;
		return {
			modelId: (e = (t = this.modelService) == null ? void 0 : t.modelId) == null ? -1 : e,
			textureId: (n = (r = this.modelService) == null ? void 0 : r.textureId) == null ? -1 : n,
			version: this.runtime ? this.runtimeVersion === 2 ? 2 : 5 : null,
			modelCount: (i = (a = this.modelService) == null ? void 0 : a.modelCount) == null ? 0 : i,
			motionGroups: (o = (s = this.runtime) == null ? void 0 : s.getMotionGroups()) == null ? [] : o,
			expressions: (c = (l = this.runtime) == null ? void 0 : l.getExpressions()) == null ? [] : c,
			settingPath: this.currentSettingPath
		};
	}
	adjustScale(e) {
		var t;
		(t = this.runtime) == null || t.adjustScale(e);
	}
	setDrag(e, t) {
		var n;
		(n = this.runtime) == null || n.setDrag(e, t);
	}
	lookFront() {
		var e;
		(e = this.runtime) == null || e.lookFront();
	}
	hitTest(e, t, n) {
		var r, i;
		return (r = (i = this.runtime) == null ? void 0 : i.hitTest(e, t, n)) != null && r;
	}
	photo(e = {}) {
		var t, n, r;
		return this.showBuiltinMessage((t = this.tips) == null ? void 0 : t.message.photo, e, 9), (n = (r = this.runtime) == null ? void 0 : r.snapshot()) == null ? null : n;
	}
	hide(e = {}) {
		var t, n;
		this.mounted && (this.store.setString(r.waifuDisplay, Date.now().toString()), this.showBuiltinMessage((t = this.tips) == null ? void 0 : t.message.goodbye, { silent: (n = e.silent) != null && n }, 11), this.shell.hide(!0), setTimeout(() => this.shell.showToggle(), 3e3), this.events.emit("hidden", void 0));
	}
	show() {
		this.mounted && (this.store.remove(r.waifuDisplay), this.shell.hideToggle(), this.shell.show());
	}
	disable() {
		this.store.setString(r.waifuDisabled, "true"), this.store.remove(r.waifuDisplay), this.destroy();
	}
	destroy() {
		var e, t, n, r;
		if (!this.destroyedFlag) {
			this.destroyedFlag = !0;
			for (let e of this.runtimeDisposers) e();
			this.runtimeDisposers = [], (e = this.runtime) == null || e.destroy(), this.runtime = null, this.runtimeVersion = null, (t = this.tipsController) == null || t.dispose(), this.tipsController = null, (n = this.dragController) == null || n.destroy(), this.dragController = null, (r = this.bubble) == null || r.clear(), this.bubble = null, this.shell.destroy(), this.events.emit("destroyed", void 0), this.events.clear(), this.mounted = !1;
		}
	}
	static wasRecentlyQuit(e) {
		let t = e.getString(r.waifuDisplay);
		return !!t && Date.now() - Number(t) <= bt;
	}
	showBuiltinMessage(e, t, n) {
		!t.silent && e && this.bubble && this.bubble.show(e, {
			timeout: 4e3,
			priority: n
		});
	}
	async applyModel(e, t) {
		if (this.loading) n.warn("Still loading a model. Abort.");
		else {
			this.loading = !0;
			try {
				var r, i, a, o;
				let d = Y(e.setting), f = this.shell.get();
				if (!f) return;
				if (!this.runtime || this.runtimeVersion !== d) {
					var s;
					for (let e of this.runtimeDisposers) e();
					if (this.runtimeDisposers = [], (s = this.runtime) == null || s.destroy(), this.runtime = this.runtimeFactory ? await this.runtimeFactory.create(e.setting) : null, !this.runtime) return;
					if (this.runtime.version === 5 && typeof this.config.motionVolume == "number") {
						var c, l;
						(c = (l = this.runtime).setMotionVolume) == null || c.call(l, this.config.motionVolume);
					}
					await this.runtime.attach(f.canvas), this.wireRuntimeEvents(this.runtime), this.runtimeVersion = d;
				}
				await this.runtime.loadModel(e.settingPath, e.setting), this.currentSettingPath = e.settingPath;
				let p = {
					modelId: (r = (i = this.modelService) == null ? void 0 : i.modelId) == null ? -1 : r,
					textureId: (a = (o = this.modelService) == null ? void 0 : o.textureId) == null ? -1 : a,
					settingPath: e.settingPath
				};
				if (t.kind === "model") this.events.emit("modelChanged", K(K({}, p), {}, { version: d })), e.message && this.showBuiltinMessage(e.message, t, 10);
				else {
					var u;
					this.events.emit("textureChanged", p), this.showBuiltinMessage((u = this.tips) == null ? void 0 : u.message.changeSuccess, t, 10);
				}
				n.info(`Model ${e.settingPath} (Cubism version ${d}) loaded`);
			} catch (e) {
				n.error("Failed to load model", e);
			} finally {
				this.loading = !1;
			}
		}
	}
	wireRuntimeEvents(e) {
		let t = (e) => {
			window.dispatchEvent(new Event(e));
		};
		this.runtimeDisposers.push(e.events.on("tapBody", () => {
			var e, n;
			t("live2d:tapbody"), this.events.emit("tapBody", void 0);
			let r = (e = this.tips) == null ? void 0 : e.message.tapBody;
			r && ((n = this.bubble) == null || n.show(r, {
				timeout: 4e3,
				priority: 9
			}));
		}), e.events.on("tapHead", () => {
			this.events.emit("tapHead", void 0);
		}), e.events.on("hoverBody", () => {
			var e, n;
			t("live2d:hoverbody"), this.events.emit("hoverBody", void 0);
			let r = (e = this.tips) == null ? void 0 : e.message.hoverBody;
			r && ((n = this.bubble) == null || n.show(r, {
				timeout: 4e3,
				priority: 8,
				override: !1
			}));
		}), e.events.on("motionFinished", (e) => {
			this.events.emit("motionFinished", e == null ? {} : e);
		}));
	}
};
// src/widget/builder.ts
async function xt(e) {
	if (typeof e == "string" || !e) return n.error("Your config for Live2D initWidget is outdated. initWidget now accepts an options object and returns the widget API. See README for migration."), null;
	n.setLevel(e.logLevel);
	let t = new i();
	if (t.getString(r.waifuDisabled) === "true") return null;
	let a = new o(), s = new $(e, a, t);
	return a.mountToggle(() => {
		s.onToggleClick();
	}), $.wasRecentlyQuit(t) ? setTimeout(() => a.showToggle(), 0) : await s.wake(), s;
}
// src/index.ts
var St = "2.0.0";
export { ue as Cubism2Runtime, pt as Cubism5Runtime, X as DragController, s as EventBus, t as Logger, j as MOTION_PRIORITY, _t as MessageBubble, ht as ModelService, mt as RuntimeFactory, i as StateStore, yt as TipsController, $ as Widget, o as WidgetShell, Y as detectModelVersion, Z as i18n, xt as initWidget, n as logger, St as version, vt as welcomeMessage };

//# sourceMappingURL=live2d-widgets.es.js.map