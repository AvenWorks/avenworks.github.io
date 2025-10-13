import type { AppCfg } from './type.ts';
import { nanoid } from 'nanoid';
import { ref } from 'vue';
import { filter } from 'lodash-es';

class System {
    apps: AppCfg[] = [];
    runApps = ref<
        (Pick<AppCfg, 'id' | 'name'> & {
            runId: string;
            minimized: boolean;
            x: number;
            y: number;
            w: number;
            h: number;
        })[]
    >([]);
    // 记录各应用最后一次使用的窗口位置与尺寸（按 name 存储）
    lastBounds: Record<string, { x: number; y: number; w: number; h: number }> = {};

    private STORAGE_KEY = 'my-home:lastBounds';

    constructor() {
        this.loadBoundsFromStorage();
    }

    registerAppId() {
        return nanoid(16);
    }

    registerApp(app: AppCfg) {
        this.apps.push(app);
    }

    getApps() {
        return this.apps;
    }

    runApp(app: AppCfg) {
        const runId = nanoid(16);
        // 计算首次打开的位置（居中）或使用上次记录的位置
        const defaultW = 720;
        const defaultH = 460;
        const bounds = this.lastBounds[app.name]
            ? this.clampBounds(this.lastBounds[app.name])
            : {
                  w: defaultW,
                  h: defaultH,
                  x: Math.max(10, Math.round((window.innerWidth - defaultW) / 2)),
                  y: Math.max(10, Math.round((window.innerHeight - defaultH) / 2)),
              };

        this.runApps.value.push({
            name: app.name,
            id: app.id,
            runId,
            minimized: false,
            x: bounds.x,
            y: bounds.y,
            w: bounds.w,
            h: bounds.h,
        });
    }

    stopApp(runId: string) {
        this.runApps.value = filter(this.runApps.value, (app) => app.runId !== runId);
    }

    getRunApp() {
        return this.runApps.value;
    }

    minimizeApp(runId: string) {
        const target = this.runApps.value.find((a) => a.runId === runId);
        if (target) target.minimized = true;
    }

    restoreApp(runId: string) {
        const target = this.runApps.value.find((a) => a.runId === runId);
        if (target) target.minimized = false;
    }

    // 保存当前运行实例的窗口位置与尺寸，同时更新全局最后记录
    saveAppBounds(runId: string, bounds: { x: number; y: number; w: number; h: number }) {
        const target = this.runApps.value.find((a) => a.runId === runId);
        if (target) {
            target.x = bounds.x;
            target.y = bounds.y;
            target.w = bounds.w;
            target.h = bounds.h;
            this.lastBounds[target.name] = { ...bounds };
            this.saveBoundsToStorage();
        }
    }

    openOrRestore(app: AppCfg) {
        const minimizedOne = this.runApps.value.find((a) => a.name === app.name && a.minimized);
        if (minimizedOne) {
            this.restoreApp(minimizedOne.runId);
        } else {
            this.runApp(app);
        }
    }

    /** 将记录的窗口信息保存到 localStorage（跨会话持久化） */
    private saveBoundsToStorage() {
        try {
            if (typeof localStorage === 'undefined') return;
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.lastBounds));
        } catch {}
    }

    /** 从 localStorage 加载窗口记录 */
    private loadBoundsFromStorage() {
        try {
            if (typeof localStorage === 'undefined') return;
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return;
            const obj = JSON.parse(raw);
            if (obj && typeof obj === 'object') {
                // 简单校验并赋值
                for (const k of Object.keys(obj)) {
                    const v = obj[k];
                    if (
                        v &&
                        typeof v.x === 'number' &&
                        typeof v.y === 'number' &&
                        typeof v.w === 'number' &&
                        typeof v.h === 'number'
                    ) {
                        this.lastBounds[k] = v;
                    }
                }
            }
        } catch {}
    }

    /** 根据当前视口约束窗口位置与尺寸，防止超出屏幕 */
    private clampBounds(b: { x: number; y: number; w: number; h: number }) {
        const margin = 10;
        const maxW = Math.max(margin * 2, window.innerWidth - margin * 2);
        const maxH = Math.max(margin * 2, window.innerHeight - margin * 2);
        const w = Math.min(Math.max(b.w, 320), maxW);
        const h = Math.min(Math.max(b.h, 120), maxH);
        const x = Math.min(Math.max(b.x, margin), window.innerWidth - w - margin);
        const y = Math.min(Math.max(b.y, margin), window.innerHeight - h - margin);
        return { x, y, w, h };
    }
}

const system = new System();

export function useSystem() {
    return system;
}
