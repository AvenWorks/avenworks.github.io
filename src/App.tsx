import Dock from './components/dock/Dock.tsx';
import { useSystem } from './system/SysTem.ts';
import { keyBy, map } from 'lodash-es';
import { h } from 'vue';
import Window from './components/window/Window.tsx';

await import('./apps/main.ts');

export function App() {
    const system = useSystem();
    const apps = system.getApps();
    const appMap = keyBy(apps, 'name');

    function closeApp(runId: string) {
        system.stopApp(runId);
    }

    function minimizeApp(runId: string) {
        system.minimizeApp(runId);
    }

    function restoreApp(runId: string) {
        system.restoreApp(runId);
    }

    return (
        <div class="bg-[url(/wallpaper/bg.png)] bg-no-repeat bg-cover h-full relative">
            <Dock />
            {map(system.getRunApp(), (app) => {
                const comp = appMap[app.name]?.main;
                if (!comp) return null;
                return (
                    <Window
                        key={app.runId}
                        title={app.name}
                        initialX={app.x}
                        initialY={app.y}
                        initialWidth={app.w}
                        initialHeight={app.h}
                        onClose={() => closeApp(app.runId)}
                        onMinimize={() => minimizeApp(app.runId)}
                        onMaximize={() => restoreApp(app.runId)}
                        onUpdateBounds={(b: { x: number; y: number; w: number; h: number }) =>
                            system.saveAppBounds(app.runId, b)
                        }
                        minimized={app.minimized}
                    >
                        {h(comp)}
                    </Window>
                );
            })}
        </div>
    );
}
