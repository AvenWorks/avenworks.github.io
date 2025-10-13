import { defineComponent } from 'vue';
import ToolTip from '../toolTip/ToolTip.tsx';
import type { AppCfg } from '../../system/type.ts';

export type DockItemEmit = {
    click: () => void;
};

const DockItem = defineComponent<Omit<AppCfg, 'main'> & { scale?: number; running?: boolean }, DockItemEmit>(
    (props, { emit }) => {
        function onClick() {
            emit('click');
        }

        return () => (
            <ToolTip title={props.name}>
                <span
                    class="relative flex items-end justify-center h-full w-12"
                    onClick={onClick}
                    data-app={props.name}
                >
                    <img
                        src={props.icon}
                        alt="icon"
                        class="block w-10 h-10 transition-transform duration-100 origin-bottom"
                        style={{ transform: `scale(${props.scale ?? 1})` }}
                    />
                    {props.running ? (
                        <span class="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1.5 w-1.5 h-1.5 rounded-full bg-white/80"></span>
                    ) : null}
                </span>
            </ToolTip>
        );
    },
    {
        props: ['icon', 'name', 'scale', 'running'],
        emits: ['click'],
    },
);

export default DockItem;
