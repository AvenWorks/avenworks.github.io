import { defineComponent, ref } from 'vue';
import DockItem from './DockItem.tsx';
import { map } from 'lodash-es';
import { useSystem } from '../../system/SysTem.ts';
import type { AppCfg } from '../../system/type.ts';

const Dock = defineComponent(() => {
    const dockItems = ref<AppCfg[]>([]);
    const scales = ref<Record<string, number>>({});
    const containerRef = ref<HTMLElement | null>(null);
    const system = useSystem();

    dockItems.value = system.getApps();
    for (const item of dockItems.value) {
        scales.value[item.name] = 1;
    }

    function runApp(item: AppCfg) {
        system.openOrRestore(item);
    }

    function updateScales(e: MouseEvent) {
        const el = containerRef.value;
        if (!el) return;
        const nodes = el.querySelectorAll('[data-app]');
        nodes.forEach((node) => {
            const element = node as HTMLElement;
            const name = element.getAttribute('data-app') || '';
            if (!name) return;
            const rect = element.getBoundingClientRect();
            const center = rect.left + rect.width / 2;
            const dist = Math.abs(e.clientX - center);
            // 高斯衰减，扩大邻近跟随范围
            const max = 0.4; // 最大放大幅度（1.0 + 0.4 = 1.4）
            const sigma = 60; // 影响半径（px），越大邻近越明显
            const s = 1 + max * Math.exp(-(dist * dist) / (2 * sigma * sigma));
            scales.value[name] = s;
        });
    }

    function resetScales() {
        for (const item of dockItems.value) {
            scales.value[item.name] = 1;
        }
    }

    return () => (
        <div class="fixed bottom-4 w-full flex justify-center pointer-events-none">
            <div
                ref={containerRef}
                class="flex items-end h-14 overflow-visible bg-white/20 px-2 pt-2 pb-2 rounded-2xl shadow-xl space-x-4 pointer-events-auto backdrop-blur-[2px]"
                onMousemove={updateScales}
                onMouseleave={resetScales}
            >
                {map(dockItems.value, (item) => {
                    // 在渲染阶段读取运行列表以保持响应式
                    const runningNames = new Set(system.getRunApp().map((a) => a.name));
                    const isRunning = runningNames.has(item.name);
                    return (
                        <DockItem
                            id={item.id}
                            key={item.id}
                            icon={item.icon}
                            name={item.name}
                            scale={scales.value[item.name] ?? 1}
                            onClick={() => runApp(item)}
                            running={isRunning}
                        />
                    );
                })}
            </div>
        </div>
    );
});

export default Dock;
