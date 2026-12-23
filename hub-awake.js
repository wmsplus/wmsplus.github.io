(() => {
    // Older TV browsers may only keep the panel awake during media playback.
    let sentinel, requesting = false, video;
    async function keepAwake() {
        if (document.hidden || requesting || (sentinel && !sentinel.released)) return;
        requesting = true;
        try {
            if (navigator.wakeLock) {
                try {
                    sentinel = await navigator.wakeLock.request("screen");
                    sentinel.addEventListener("release", () => {
                        sentinel = null;
                        setTimeout(keepAwake, 1500);
                    }, { once: true });
                    video?.pause();
                    return;
                } catch { /* Retry on focus or remote input. */ }
            }
            if (!video) {
                video = document.createElement("video");
                video.muted = video.loop = video.playsInline = true;
                video.disablePictureInPicture = true;
                video.setAttribute("aria-hidden", "true");
                video.style.cssText = "position:fixed;bottom:0;left:0;width:4px;height:4px;pointer-events:none";
                video.src = "hub-awake.mp4";
                document.body.append(video);
            }
            if (video.paused) await video.play().catch(() => {});
        } finally {
            requesting = false;
        }
    }
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) video?.pause();
        else keepAwake();
    });
    for (const event of ["pageshow","focus","keydown","pointerdown"]) window.addEventListener(event, keepAwake);
    setInterval(keepAwake, 30000);
    keepAwake();
})();
