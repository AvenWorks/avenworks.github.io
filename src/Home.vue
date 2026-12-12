<script setup lang="ts">
    import { computed, ref } from 'vue';
    import Sketch from './Sketch.vue';

    const apps = [
        {
            name: 'iDraw',
            icon: 'idraw.png',
            type: '白板与笔记',
            description:
                '基于 Excalidraw 的桌面笔记本。把白板和笔记互相链接，再用全文搜索找回想法。',
        },
        {
            name: 'DevDock',
            icon: 'devdock.svg',
            type: '开发工作台',
            description:
                '在同一个 Mac 窗口里审阅 Bitbucket 的代码变更、触发 Jenkins 构建，跟着实时日志看发布进度。',
        },
        {
            name: '随译',
            icon: 'translate.svg',
            type: '离线翻译',
            description:
                '按下 ⌃ ⌘ I，随译会带着剪贴板里的文字出现。下载语言包后，中英互译和朗读都能在 Mac 上完成。',
        },
        {
            name: 'Codex Ball',
            icon: 'ball.png',
            type: '用量监控',
            description:
                '写代码时，桌角的小球会显示 Codex 剩余额度。点一下就能看到五小时和每周额度各自的重置时间。',
        },
    ];
    const selected = ref(0);
    const app = computed(() => apps[selected.value]);
    const github = 'https://github.com/AvenWorks';
</script>

<template>
    <main>
        <header>
            <strong>
                <img src="/mark.svg" alt="" width="32" />
                Aven Works
            </strong>
            <a :href="github">GitHub ↗</a>
        </header>
        <section class="intro">
            <h1>
                Hi, I’m
                <em>Aven.</em>
            </h1>
            <p>独立开发者。我给自己做桌面软件，用来画图、写代码，偶尔翻译几句话。</p>
        </section>
        <section class="gallery" aria-label="我的作品">
            <nav aria-label="切换作品">
                <button
                    v-for="(item, i) in apps"
                    :key="item.name"
                    :aria-pressed="selected === i"
                    @click="selected = i"
                >
                    <img :src="'/' + item.icon" alt="" :class="{ pencil: i === 0 }" />
                    <span>
                        {{ item.name }}
                        <small>{{ item.type }}</small>
                    </span>
                    <span aria-hidden="true" class="arrow">↗</span>
                </button>
            </nav>
            <figure aria-live="polite">
                <div class="stage" :class="'scene' + selected" :key="app.name">
                    <div v-if="selected !== 3" class="window" :class="{ night: selected === 1 }">
                        <div class="bar">
                            <i></i>
                            {{ app.name }}
                        </div>
                        <Sketch v-if="selected === 0" />
                        <div v-else-if="selected === 1" class="jobs">
                            <b>Build history</b>
                            <div
                                v-for="(job, i) in [
                                    'desktop / release',
                                    'website / preview',
                                    'desktop / tests',
                                ]"
                                :key="job"
                            >
                                <span>{{ job }}</span>
                                <small>#{{ 128 - i }}</small>
                                <b>{{ i === 0 ? '◌ Running' : '✓ Passed' }}</b>
                            </div>
                        </div>
                        <div v-else class="translation">
                            <div>
                                <small>英语</small>
                                Good ideas start with a sketch.
                            </div>
                            <div>
                                <small>简体中文</small>
                                好点子往往始于一张草图。
                            </div>
                        </div>
                    </div>
                    <img v-else src="/ball.png" alt="Codex Ball 剩余额度 72%" />
                </div>
                <figcaption>
                    <div>
                        <h2>{{ app.name }}</h2>
                        <small>界面示意</small>
                    </div>
                    <p>{{ app.description }}</p>
                    <a v-if="selected === 3" :href="github + '/codex-ball-lite'">
                        免费下载 Lite 版 ↗
                    </a>
                </figcaption>
            </figure>
        </section>
        <footer>
            © Aven Works
            <a href="https://github.com/AvenWorks/avenworks.github.io">网站源码 ↗</a>
        </footer>
    </main>
</template>
<style scoped>
    main {
        max-width: 1100px;
        width: 90%;
        margin: auto;
        color: #1a1c21;
        font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
    }
    header,
    footer,
    strong,
    button,
    figcaption div,
    .bar,
    .jobs div {
        display: flex;
        align-items: center;
    }
    header,
    footer,
    figcaption div,
    .jobs div {
        justify-content: space-between;
    }
    header {
        padding: 30px 0;
        font-size: 15px;
    }
    strong {
        gap: 10px;
        font-size: 20px;
        letter-spacing: -0.8px;
    }
    .intro {
        margin: 4.5% 0 5%;
    }
    h1 {
        font:
            normal clamp(56px, 7.8vw, 98px) / 1.1 Georgia,
            serif;
        letter-spacing: -0.065em;
        margin-left: -0.045em;
    }
    em {
        margin-left: 0.08em;
        color: #284fc9;
    }
    p {
        color: #545b66;
        line-height: 1.8;
        margin-top: 10px;
        text-wrap: pretty;
    }
    .intro p {
        font-size: 17px;
        margin-top: 16px;
    }
    .gallery {
        display: grid;
        grid-template-columns: 25% 1fr;
        gap: 5%;
        align-items: start;
    }
    nav {
        display: grid;
        gap: 6px;
    }
    button {
        text-align: left;
        padding: 16px;
        gap: 14px;
        font-weight: 600;
        cursor: pointer;
        border-radius: 16px;
        font-size: 18px;
        letter-spacing: -0.4px;
    }
    button img {
        width: 52px;
    }
    .pencil {
        border-radius: 25%;
        background: white;
        box-shadow: 0 1px 4px #14254826;
        scale: 0.86;
    }
    small {
        display: block;
        font-weight: 400;
        color: #626a77;
        font-size: 13px;
        letter-spacing: 0;
    }
    button:hover {
        background: #f6f7fa;
    }
    button[aria-pressed='true'] {
        background: #edf2ff;
        color: #173ea9;
    }
    .arrow {
        visibility: hidden;
        margin-left: auto;
        transform: rotate(45deg);
    }
    [aria-pressed='true'] .arrow {
        visibility: visible;
    }
    .stage {
        container-type: inline-size;
        display: grid;
        place-items: center;
        aspect-ratio: 1.86;
        border-radius: 22px;
        background: linear-gradient(122deg, #dfeaff, #b1c7fa);
        overflow: hidden;
    }
    .window {
        width: 80%;
        background: white;
        border-radius: 1.65cqw;
        box-shadow:
            0 3cqw 5cqw -1.4cqw #19377f55,
            0 0 0 1px #1a233921;
        overflow: hidden;
    }
    .bar {
        position: relative;
        justify-content: center;
        font-size: 1.6cqw;
        height: 5cqw;
        font-weight: 600;
        border-bottom: 1px solid #8995ad22;
    }
    i {
        position: absolute;
        left: 2.3cqw;
        background: #ff605a;
        width: 1.25cqw;
        aspect-ratio: 1;
        border-radius: 50%;
        box-shadow:
            2.1cqw 0 #ffbd44,
            4.2cqw 0 #2ac840;
    }
    .scene1 {
        background: linear-gradient(135deg, #96c8cf, #447081);
    }
    .night {
        background: #171e2b;
        color: white;
    }
    .jobs {
        padding: 3cqw 4cqw;
        font:
            2cqw/3 Menlo,
            monospace;
    }
    .jobs div {
        border-top: 1px solid #ffffff21;
    }
    .jobs span {
        width: 52%;
    }
    .jobs small {
        font-size: 1.7cqw;
        color: #adbcd1;
    }
    .jobs div b {
        color: #74e0b9;
        width: 25%;
    }
    .jobs div:first-of-type b {
        color: #8dc7ff;
    }
    .scene2 {
        background: linear-gradient(135deg, #f9e7c9, #ffbf9c);
    }
    .translation {
        display: grid;
        grid-template-columns: 1fr 1fr;
        font-size: 3.1cqw;
        line-height: 1.45;
    }
    .translation div {
        padding: 3cqw 4cqw 8cqw;
    }
    .translation div + div {
        background: #f6f7fb;
    }
    .translation small {
        font-size: 2cqw;
        margin-bottom: 3cqw;
    }
    .scene3 {
        background: linear-gradient(135deg, #eceafe, #c8baf1);
    }
    .stage > img {
        width: 43%;
    }
    figcaption {
        padding-top: 18px;
    }
    h2 {
        font-size: 25px;
        font-weight: 600;
        letter-spacing: -0.8px;
    }
    figcaption a {
        display: inline-block;
        margin-top: 12px;
        color: #284fc9;
    }
    footer {
        border-top: 1px solid #e7e9ee;
        margin-top: 7%;
        padding: 26px 0;
        color: #626a77;
        font-size: 14px;
    }
    a:hover {
        text-decoration: underline;
        text-underline-offset: 4px;
    }
    @media (prefers-reduced-motion: no-preference) {
        .window,
        .stage > img {
            animation: appear 0.32s ease-out;
        }
        @keyframes appear {
            from {
                transform: translateY(10px);
                opacity: 0.5;
            }
        }
    }
    @media (max-width: 920px) {
        .gallery {
            display: block;
        }
        nav {
            grid-template-columns: repeat(4, 1fr);
            margin-bottom: 18px;
        }
        button {
            flex-direction: column;
            gap: 4px;
            padding: 10px 0;
            font-size: clamp(12px, 3vw, 16px);
        }
        button img {
            width: 44px;
        }
        button small,
        .arrow {
            display: none;
        }
    }
    @media (max-width: 540px) {
        header {
            padding: 20px 0;
        }
        .intro {
            margin: 32px 0;
        }
        .intro p,
        p {
            font-size: 15px;
        }
        .stage {
            border-radius: 14px;
            aspect-ratio: 1.55;
        }
        .window {
            width: 91%;
        }
        nav {
            gap: 2px;
        }
        button {
            letter-spacing: -0.6px;
        }
    }
</style>
