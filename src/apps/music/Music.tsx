import { computed, defineComponent, nextTick, onMounted, ref, watch } from 'vue';

interface LyricLine {
    time: number; // 单位秒，歌词时间戳
    text: string;
}

interface Track {
    title: string;
    artist: string;
    src: string;
    cover: string;
    lyrics: LyricLine[]; // 带时间戳歌词
}

// 仅使用 API 数据，不再使用本地示例数据

const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds === Infinity) return '00:00';
    const m = Math.floor(seconds / 60)
        .toString()
        .padStart(2, '0');
    const s = Math.floor(seconds % 60)
        .toString()
        .padStart(2, '0');
    return `${m}:${s}`;
};

// iTunes Search API 返回类型（精简）
interface ItunesItem {
    trackName: string;
    artistName: string;
    previewUrl: string;
    artworkUrl100: string;
}

const Music = defineComponent(() => {
    const audioRef = ref<HTMLAudioElement | null>(null);
    const currentTrackIndex = ref(0);
    const isPlaying = ref(false);
    const progress = ref(0);
    const duration = ref(0);
    const currentTime = ref(0);
    const volume = ref(0.7);
    const isMuted = ref(false);
    const previousVolume = ref(volume.value);
    const STORAGE_KEYS = {
        volume: 'music_volume',
        muted: 'music_muted',
        previousVolume: 'music_prev_volume',
        playbackMode: 'music_playback_mode',
    } as const;
    type PlaybackMode = 'all' | 'one' | 'shuffle';
    const playbackMode = ref<PlaybackMode>('all');

    function cyclePlaybackMode() {
        const next: PlaybackMode = playbackMode.value === 'all'
            ? 'one'
            : playbackMode.value === 'one'
            ? 'shuffle'
            : 'all';
        playbackMode.value = next;
        try {
            localStorage.setItem(STORAGE_KEYS.playbackMode, next);
        } catch {}
    }
    const volumeLevel = computed(() => {
        if (isMuted.value || volume.value === 0) return 0; // 静音
        if (volume.value <= 0.2) return 1; // 极低
        if (volume.value <= 0.4) return 2; // 低
        if (volume.value <= 0.7) return 3; // 中
        return 4; // 高
    });
    const currentLyricLine = ref(0);
    const lyricContainerRef = ref<HTMLDivElement | null>(null);

    // 搜索与外部 API 结果
    const query = ref('Beyond');
    const loading = ref(false);
    const error = ref('');
    const dynamicTracks = ref<Track[]>([]);

    // 仅使用 API 数据
    const displayTracks = computed(() => dynamicTracks.value);

    const currentTrack = computed(() => displayTracks.value[currentTrackIndex.value]);

    // 播放/暂停控制
    function togglePlay() {
        if (!audioRef.value) return;
        if (audioRef.value.paused) {
            audioRef.value.play();
            isPlaying.value = true;
        } else {
            audioRef.value.pause();
            isPlaying.value = false;
        }
    }

    // 上一首
    function prevTrack() {
        const len = displayTracks.value.length;
        if (!len) return;
        currentTrackIndex.value = (currentTrackIndex.value - 1 + len) % len;
    }

    // 下一首
    function nextTrack() {
        const len = displayTracks.value.length;
        if (!len) return;
        currentTrackIndex.value = (currentTrackIndex.value + 1) % len;
    }

    // 加载当前曲目
    function loadTrack() {
        if (!audioRef.value) return;
        isPlaying.value = false;
        progress.value = 0;
        currentTime.value = 0;
        duration.value = 0;
        currentLyricLine.value = 0;
        const track = currentTrack.value;
        if (!track) {
            audioRef.value.src = '';
            return;
        }
        audioRef.value.src = track.src;
        audioRef.value.load();
        // 不自动播放，避免浏览器自动播放策略导致失败；由用户点击控制
        // 保持当前静音状态，若静音则音量为 0
        audioRef.value.volume = isMuted.value ? 0 : volume.value;
    }

    // 播放进度更新
    function onTimeUpdate() {
        if (!audioRef.value || !currentTrack.value) return;
        currentTime.value = audioRef.value.currentTime;
        const d = audioRef.value.duration;
        duration.value = Number.isFinite(d) && !Number.isNaN(d) ? d : 0;
        progress.value = duration.value ? (currentTime.value / duration.value) * 100 : 0;

        // 歌词同步，找出当前时间对应的歌词行
        for (let i = currentTrack.value.lyrics.length - 1; i >= 0; i--) {
            if (currentTime.value >= currentTrack.value.lyrics[i].time) {
                if (currentLyricLine.value !== i) {
                    currentLyricLine.value = i;
                    nextTick(() => {
                        if (lyricContainerRef.value) {
                            const lineEl = lyricContainerRef.value.children[
                                currentLyricLine.value
                            ] as HTMLElement;
                            if (lineEl) {
                                lineEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                        }
                    });
                }
                break;
            }
        }
    }

    // 元数据加载后更新时长
    function onLoadedMetadata() {
        if (!audioRef.value) return;
        const d = audioRef.value.duration;
        duration.value = Number.isFinite(d) && !Number.isNaN(d) ? d : 0;
    }

    // 进度条拖动
    function onProgressChange(e: Event) {
        if (!audioRef.value) return;
        const target = e.target as HTMLInputElement;
        const val = Number(target.value);
        progress.value = val;
        audioRef.value.currentTime = (val / 100) * duration.value;
    }

    // 音量调整
    function onVolumeChange(e: Event) {
        if (!audioRef.value) return;
        const target = e.target as HTMLInputElement;
        const val = Number(target.value);
        previousVolume.value = val;
        volume.value = val;
        audioRef.value.volume = val;
        isMuted.value = val === 0;
        // 持久化音量与静音状态
        try {
            localStorage.setItem(STORAGE_KEYS.volume, String(Math.min(1, Math.max(0, val))));
            localStorage.setItem(STORAGE_KEYS.muted, String(isMuted.value));
            localStorage.setItem(STORAGE_KEYS.previousVolume, String(previousVolume.value));
        } catch {}
    }

    // 静音切换
    function toggleMute() {
        if (!audioRef.value) return;
        if (isMuted.value) {
            const v = previousVolume.value || 0.7;
            audioRef.value.volume = v;
            volume.value = v;
            isMuted.value = false;
            try {
                localStorage.setItem(STORAGE_KEYS.volume, String(v));
                localStorage.setItem(STORAGE_KEYS.muted, 'false');
            } catch {}
        } else {
            previousVolume.value = volume.value || previousVolume.value || 0.7;
            audioRef.value.volume = 0;
            volume.value = 0;
            isMuted.value = true;
            try {
                localStorage.setItem(STORAGE_KEYS.previousVolume, String(previousVolume.value));
                localStorage.setItem(STORAGE_KEYS.volume, '0');
                localStorage.setItem(STORAGE_KEYS.muted, 'true');
            } catch {}
        }
    }

    // 播放结束根据模式进行处理
    function onEnded() {
        const len = displayTracks.value.length;
        if (!audioRef.value || !len) return;
        if (playbackMode.value === 'one') {
            // 单曲循环：回到 0 继续播放
            audioRef.value.currentTime = 0;
            audioRef.value.play();
            isPlaying.value = true;
            return;
        }
        if (playbackMode.value === 'shuffle') {
            // 随机播放：选择不同于当前的随机索引
            const current = currentTrackIndex.value;
            let nextIdx = current;
            if (len > 1) {
                do {
                    nextIdx = Math.floor(Math.random() * len);
                } while (nextIdx === current);
            }
            currentTrackIndex.value = nextIdx;
        } else {
            // 列表循环：顺序下一首（末尾回到第一首）
            currentTrackIndex.value = (currentTrackIndex.value + 1) % len;
        }
        // 切换曲目后自动播放
        nextTick(() => {
            if (audioRef.value) {
                audioRef.value.play();
                isPlaying.value = true;
            }
        });
    }

    watch(currentTrackIndex, () => {
        loadTrack();
    });

    // 当数据源变化时，确保索引在边界内
    watch(displayTracks, (list) => {
        if (!list.length) {
            currentTrackIndex.value = 0;
            return;
        }
        if (currentTrackIndex.value >= list.length) {
            currentTrackIndex.value = list.length - 1;
        }
    });

    async function searchItunes(term: string) {
        loading.value = true;
        error.value = '';
        try {
            const resp = await fetch(
                `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&limit=25`,
            );
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const json = await resp.json();
            const items: ItunesItem[] = json.results || [];
            dynamicTracks.value = items
                .filter((it) => it.previewUrl)
                .map((it) => {
                    const cover = it.artworkUrl100?.replace('100x100bb.jpg', '600x600bb.jpg') || it.artworkUrl100;
                    const t: Track = {
                        title: it.trackName || 'Unknown Title',
                        artist: it.artistName || 'Unknown Artist',
                        src: it.previewUrl,
                        cover: cover,
                        lyrics: [],
                    };
                    return t;
                });
            currentTrackIndex.value = 0;
            loadTrack();
        } catch (e: any) {
            error.value = e?.message || '搜索失败';
            dynamicTracks.value = [];
            currentTrackIndex.value = 0;
            loadTrack();
        } finally {
            loading.value = false;
        }
    }

    // 输入防抖搜索
    let debounceTimer: number | undefined;
    function onQueryInput(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        query.value = val;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(() => {
            if (query.value.trim()) {
                searchItunes(query.value);
            }
        }, 500);
    }

    onMounted(() => {
        if (audioRef.value) {
            // 从本地存储恢复音量与静音状态
            try {
                const storedPrev = localStorage.getItem(STORAGE_KEYS.previousVolume);
                const storedVol = localStorage.getItem(STORAGE_KEYS.volume);
                const storedMuted = localStorage.getItem(STORAGE_KEYS.muted);
                const storedMode = localStorage.getItem(STORAGE_KEYS.playbackMode) as PlaybackMode | null;
                const prev = storedPrev !== null ? Number(storedPrev) : previousVolume.value;
                const vol = storedVol !== null ? Number(storedVol) : volume.value;
                const muted = storedMuted === 'true';
                if (!Number.isNaN(prev)) previousVolume.value = Math.min(1, Math.max(0, prev));
                if (!Number.isNaN(vol)) volume.value = Math.min(1, Math.max(0, vol));
                isMuted.value = muted || volume.value === 0;
                if (storedMode === 'all' || storedMode === 'one' || storedMode === 'shuffle') {
                    playbackMode.value = storedMode;
                }
                audioRef.value.volume = isMuted.value ? 0 : volume.value;
            } catch {
                audioRef.value.volume = volume.value;
            }
            // 优先触发一次搜索，成功或失败后在搜索流程内加载音轨
            searchItunes(query.value);
        }
    });

    return () => (
        <div class="w-full h-full flex select-none overflow-hidden bg-gray-900 rounded-none shadow-lg">
            <audio
                ref={audioRef}
                onTimeupdate={onTimeUpdate}
                onLoadedmetadata={onLoadedMetadata}
                onEnded={onEnded}
                preload="metadata"
            />

            {/* 左侧: 专辑封面+歌词 */}
            <div class="w-2/5 bg-gradient-to-b from-indigo-900 via-purple-900 to-pink-900 p-6 flex flex-col overflow-hidden">
                {currentTrack.value ? (
                    <img
                        src={currentTrack.value.cover}
                        alt={currentTrack.value.title}
                        class="w-full rounded-lg shadow-xl mb-6 object-cover select-none flex-shrink-0"
                        draggable={false}
                        style={{ aspectRatio: '1 / 1' }}
                    />
                ) : (
                    <div
                        class="w-full rounded-lg shadow-xl mb-6 bg-gray-700 flex items-center justify-center select-none flex-shrink-0"
                        style={{ aspectRatio: '1 / 1' }}
                    >
                        <span class="text-gray-300 text-sm">暂无数据</span>
                    </div>
                )}

                {currentTrack.value && currentTrack.value.lyrics && currentTrack.value.lyrics.length ? (
                    <div
                        ref={lyricContainerRef}
                        class="flex-auto overflow-y-auto text-gray-300 text-sm leading-7"
                    >
                        {currentTrack.value.lyrics.map((line, i) => (
                            <p
                                key={i}
                                class={`transition-colors duration-300 ${
                                    i === currentLyricLine.value
                                        ? 'text-white font-semibold'
                                        : 'text-gray-400'
                                }`}
                            >
                                {line.text}
                            </p>
                        ))}
                    </div>
                ) : (
                    <div class="flex-auto text-gray-300 text-sm leading-7 opacity-80">
                        暂无歌词或未加载
                    </div>
                )}
            </div>

            {/* 右侧: 播放列表+控制区（允许悬浮层溢出显示） */}
            <div class="w-3/5 flex flex-col p-6 bg-gray-800 overflow-visible">
                {/* 搜索与播放列表（仅列表滚动，搜索固定） */}
                <div class="flex-1 mb-6 flex flex-col min-h-0">
                    <div class="sticky top-0 z-10 -mx-6 px-6 pt-1 pb-4 bg-gray-800 border-b border-gray-700"><div class="flex items-center">
                        <input
                            type="text"
                            value={query.value}
                            onInput={onQueryInput}
                            placeholder="输入后自动搜索（防抖）"
                            class="flex-1 px-3 py-2 rounded bg-gray-700 text-white placeholder-gray-400 appearance-none outline-none border border-gray-600 focus:border-purple-500 focus:ring-0"
                        />
                    </div></div>
                    {loading.value ? (
                        <div class="text-purple-300">正在搜索...</div>
                    ) : error.value ? (
                        <div class="text-red-400">{error.value}</div>
                    ) : null}
                    <ul class="flex-1 overflow-y-auto pt-4">
                        {displayTracks.value.map((track, i) => (
                            <li
                                key={`${track.src}-${i}`}
                                class={`flex items-center p-2 mb-2 rounded cursor-pointer ${
                                    i === currentTrackIndex.value
                                        ? 'bg-purple-700 shadow-md'
                                        : 'hover:bg-gray-700'
                                }`}
                                onClick={() => {
                                    if (i !== currentTrackIndex.value) currentTrackIndex.value = i;
                                }}
                            >
                                <img
                                    src={track.cover}
                                    alt={track.title}
                                    class="w-12 h-12 rounded object-cover mr-4 select-none flex-shrink-0"
                                    draggable={false}
                                />
                                <div class="flex-1 overflow-hidden">
                                    <div
                                        class="truncate font-semibold text-white"
                                        title={track.title}
                                    >
                                        {track.title}
                                    </div>
                                    <div
                                        class="truncate text-sm text-gray-400"
                                        title={track.artist}
                                    >
                                        {track.artist}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* 控制区（按钮、进度和音量同一栏，采用 Grid 保证列不重叠） */}
                <div class="grid items-center gap-2" style={{ gridTemplateColumns: 'auto 1fr auto' }}>
                    {/* 左侧：播放按钮组 + 播放模式 */}
                    <div class="flex items-center space-x-2 text-white">
                        <button
                            onClick={prevTrack}
                            aria-label="上一首"
                            class="hover:text-purple-400 transition select-none text-sm"
                            title="上一首"
                        >
                            &#9664;&#9664;
                        </button>
                        <button
                            onClick={togglePlay}
                            aria-label={isPlaying.value ? '暂停' : '播放'}
                            class="w-9 h-9 flex items-center justify-center bg-purple-600 hover:bg-purple-700 rounded-full shadow-lg transition select-none text-sm"
                            title={isPlaying.value ? '暂停' : '播放'}
                        >
                            {isPlaying.value ? '❚❚' : '▶'}
                        </button>
                        <button
                            onClick={nextTrack}
                            aria-label="下一首"
                            class="hover:text-purple-400 transition select-none text-sm"
                            title="下一首"
                        >
                            &#9654;&#9654;
                        </button>
                        <button
                            onClick={cyclePlaybackMode}
                            aria-label={
                                playbackMode.value === 'all'
                                    ? '循环播放'
                                    : playbackMode.value === 'one'
                                    ? '单曲循环'
                                    : '随机播放'
                            }
                            class="ml-1 flex items-center justify-center transition select-none"
                            title={
                                playbackMode.value === 'all'
                                    ? '循环播放'
                                    : playbackMode.value === 'one'
                                    ? '单曲循环'
                                    : '随机播放'
                            }
                        >
                            {playbackMode.value === 'all' ? (
                                // 列表循环：参照示例样式，使用实心三角箭头与更粗线条
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 30 30"
                                    class="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    {/* 上弧 */}
                                    <path vector-effect="non-scaling-stroke" d="M6 12 C 11 7, 19 7, 24 12" />
                                    {/* 右向实心三角箭头（顶点 26,12；底点 22,10 / 22,14）*/}
                                    <polygon points="22 10, 26 12, 22 14" fill="currentColor" />
                                    {/* 下弧 */}
                                    <path vector-effect="non-scaling-stroke" d="M24 18 C 19 23, 11 23, 6 18" />
                                    {/* 左向实心三角箭头（顶点 4,18；底点 8,16 / 8,20）*/}
                                    <polygon points="8 16, 4 18, 8 20" fill="currentColor" />
                                </svg>
                            ) : playbackMode.value === 'one' ? (
                                // 单曲循环：同样样式并在中心放置数字 1
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 30 30"
                                    class="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    {/* 上弧 */}
                                    <path vector-effect="non-scaling-stroke" d="M6 12 C 11 7, 19 7, 24 12" />
                                    {/* 右向实心三角箭头 */}
                                    <polygon points="22 10, 26 12, 22 14" fill="currentColor" />
                                    {/* 下弧 */}
                                    <path vector-effect="non-scaling-stroke" d="M24 18 C 19 23, 11 23, 6 18" />
                                    {/* 左向实心三角箭头 */}
                                    <polygon points="8 16, 4 18, 8 20" fill="currentColor" />
                                    {/* 居中数字 1 */}
                                    <text x="15" y="15" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="currentColor">1</text>
                                </svg>
                            ) : (
                                // 随机播放：两条交叉路径，右端使用统一的实心三角箭头
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 30 30"
                                    class="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    {/* 上路径：右下收尾 */}
                                    <path vector-effect="non-scaling-stroke" d="M6 10 L16 10 L24 18" />
                                    <polygon points="22 16, 26 18, 22 20" fill="currentColor" />
                                    {/* 下路径：右上收尾 */}
                                    <path vector-effect="non-scaling-stroke" d="M6 20 L16 20 L24 12" />
                                    <polygon points="22 10, 26 12, 22 14" fill="currentColor" />
                                </svg>
                            )}
                        </button>
                    </div>

                    {/* 中间：进度条 + 当前/总时间（末尾显示，缩窄进度条宽度） */}
                    <div class="flex-1 min-w-0 flex items-center">
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="0.1"
                            value={progress.value}
                            onInput={onProgressChange}
                            class="w-56 md:w-64 h-1 rounded bg-purple-700 cursor-pointer appearance-none"
                            style={{
                                background: `linear-gradient(to right, #a855f7 0%, #a855f7 ${progress.value}%, #4c1d95 ${progress.value}%, #4c1d95 100%)`,
                            }}
                        />
                        <span class="ml-1 text-[11px] text-purple-300 whitespace-nowrap select-none">
                            {formatTime(currentTime.value)} / {formatTime(duration.value)}
                        </span>
                    </div>

                    {/* 右侧：音量按钮 + 悬浮垂直滑块（支持 hover 与 focus 持续显示） */}
                    <div class="relative group text-white select-none shrink-0 w-8 flex justify-center" tabIndex={0}>
                        <button
                            onClick={toggleMute}
                            aria-label={isMuted.value ? '取消静音' : '静音'}
                            class="hover:text-purple-400 transition relative z-50"
                            title={isMuted.value ? '取消静音' : '静音'}
                        >
                            {volumeLevel.value === 0 ? (
                                // 静音：扬声器 + 叉
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    class="w-6 h-6 overflow-visible"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    <path d="M11 5l-6 4H2v6h3l6 4V5z" />
                                    <line x1="23" y1="9" x2="17" y2="15" />
                                    <line x1="17" y1="9" x2="23" y2="15" />
                                </svg>
                            ) : volumeLevel.value === 1 ? (
                                // 低：扬声器 + 小波纹
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    class="w-6 h-6 overflow-visible"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    <path d="M11 5l-6 4H2v6h3l6 4V5z" />
                                    <path d="M16 8a6 6 0 0 1 0 8" />
                                </svg>
                            ) : volumeLevel.value === 2 ? (
                                // 中：扬声器 + 双波纹（加大间距，线宽统一）
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    class="w-6 h-6 overflow-visible"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="1.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                >
                                    <path d="M11 5l-6 4H2v6h3l6 4V5z" />
                                    <path d="M16 8a6 6 0 0 1 0 8" />
                                    <path d="M19 6a9 9 0 0 1 0 12" />
                                </svg>
                            ) : (
                                volumeLevel.value === 3 ? (
                                    // 高：扬声器 + 三波纹（加大间距）
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        class="w-6 h-6 overflow-visible"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="1.5"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    >
                                        <path d="M11 5l-6 4H2v6h3l6 4V5z" />
                                        <path d="M16 8a6 6 0 0 1 0 8" />
                                        <path d="M19 6a9 9 0 0 1 0 12" />
                                        <path d="M22 4a12 12 0 0 1 0 16" />
                                    </svg>
                                ) : (
                                    // 最高：扬声器 + 四波纹（由内到外递增，保持顺序一致）
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        class="w-6 h-6 overflow-visible"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="1.5"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    >
                                        <path d="M11 5l-6 4H2v6h3l6 4V5z" />
                                        <path d="M16 8a6 6 0 0 1 0 8" />
                                        <path d="M19 6a9 9 0 0 1 0 12" />
                                        <path d="M22 4a12 12 0 0 1 0 16" />
                                        <path d="M24 2a14 14 0 0 1 0 20" />
                                    </svg>
                                )
                            )}
                        </button>
                        <div
                            class="hidden group-hover:flex hover:flex group-focus-within:flex absolute bottom-full left-1/2 -translate-x-1/2 mb-0 p-2 bg-gray-900/90 rounded-none shadow-lg border border-gray-700 z-40"
                        >
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={volume.value}
                                onInput={onVolumeChange}
                                class="h-32 w-2 bg-purple-700 rounded cursor-pointer pointer-events-auto"
                                style={{ WebkitAppearance: 'slider-vertical', writingMode: 'bt-lr' }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default Music;
