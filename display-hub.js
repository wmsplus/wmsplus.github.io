(() => {
    "use strict";

    const api = "https://bgphllmzmlwurfnbagho.supabase.co/rest/v1/display_hub";
    // Public project key. RLS exposes only published slides.
    const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q";
    const refreshMs = 20_000;
    const cacheKey = "wmsplus.display-hub.v1";
    const slideRoot = document.getElementById("hub-slide");
    const progressRoot = document.getElementById("hub-progress");
    const freshness = document.getElementById("hub-freshness");
    const formatTime = new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Europe/Moscow", hour: "2-digit", minute: "2-digit", second: "2-digit",
    });

    let slides = [];
    let incoming = null;
    let activeIndex = 0;
    let deadline = 0;
    let timer;
    let progressFill;
    let checkedAt;
    let inFlight = false;

    function html(tag, className, value) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function svg(tag, attributes = {}, value) {
        const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
        for (const [key, attribute] of Object.entries(attributes)) node.setAttribute(key, attribute);
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function renderChart(context, entries) {
        const chart = html("div", "chart");
        const graphic = svg("svg", { viewBox: "0 0 760 340", role: "img", "aria-label": context.title });
        const top = 18, bottom = 290, left = 60, right = 724;
        const low = Math.min(0, ...entries.map(({value}) => value));
        const high = Math.max(1, ...entries.map(({value}) => value));
        const x = (index) => entries.length === 1 ? (left + right) / 2 : left + index / (entries.length - 1) * (right - left);
        const y = (value) => bottom - (value - low) / (high - low) * (bottom - top);
        for (let step = 0; step <= 4; step++) {
            const value = low + (high - low) * step / 4;
            const row = y(value);
            graphic.append(
                svg("line", { x1: left, y1: row, x2: right, y2: row, class: "chart-grid" }),
                svg("text", { x: left - 12, y: row + 5, "text-anchor": "end" }, Number(value.toFixed(1))),
            );
        }
        graphic.append(svg("polyline", {
            points: entries.map(({value}, index) => x(index) + "," + y(value)).join(" "),
            pathLength: 1, class: "chart-series",
        }));
        entries.forEach(({label, value}, index) => {
            const dot = svg("circle", { cx: x(index), cy: y(value), r: 5, class: "chart-dot" });
            dot.append(svg("title", {}, label + ": " + value));
            graphic.append(dot);
            if (index % Math.ceil(entries.length / 8) === 0 || index === entries.length - 1) {
                graphic.append(svg("text", { x: x(index), y: 318, "text-anchor": "middle" }, label));
            }
        });
        chart.append(graphic);
        return chart;
    }

    function parseSlides(rows) {
        if (!Array.isArray(rows)) throw new Error("Invalid slide response");
        return rows.flatMap((row) => {
            const base = row?.payload;
            if (!row?.slide_key || !row.title || !base) return [];
            const isChart = row.slide_type === "line";
            const items = isChart ? base.points : row.slide_type === "metrics" ? base.items : null;
            if (!Array.isArray(items)) return [];
            const entries = items.filter((item) => typeof item?.label === "string" &&
                (isChart ? Number.isFinite(item.value) : ["number", "string"].includes(typeof item.value)));
            if (!entries.length) return [];
            return [{ ...row, entries: entries.slice(0, isChart ? 60 : 6) }];
        });
    }

    function showEmpty(message) {
        slides = [];
        clearTimeout(timer);
        deadline = 0;
        slideRoot.replaceChildren(html("div", "empty", message));
        progressRoot.replaceChildren();
    }

    function showSlide(index) {
        clearTimeout(timer);
        if (!slides.length) {
            showEmpty("Пока нет опубликованных слайдов.");
            return;
        }

        activeIndex = index % slides.length;
        const slide = slides[activeIndex];
        const content = html("article", "slide-content");
        content.append(html("h2", "", slide.title));
        if (typeof slide.payload.subtitle === "string" && slide.payload.subtitle) {
            content.append(html("p", "subtitle", slide.payload.subtitle));
        }
        if (slide.slide_type === "line") {
            content.append(renderChart(slide, slide.entries));
        } else {
            const metrics = html("div", "metrics");
            for (const { label, value } of slide.entries) {
                const metric = html("div", "metric");
                metric.append(html("strong", "", typeof value === "number" ? value.toLocaleString("ru-RU") : value), html("span", "", label));
                metrics.append(metric);
            }
            content.append(metrics);
        }
        slideRoot.replaceChildren(content);
        progressRoot.setAttribute("aria-label", "Слайд " + (activeIndex + 1) + " из " + slides.length);
        progressRoot.replaceChildren(...slides.map((_, index) => {
            const dot = html("span", "progress-dot" + (index === activeIndex ? " active" : ""));
            dot.setAttribute("aria-hidden", "true");
            if (index === activeIndex) {
                progressFill = html("div", "progress-fill");
                dot.append(progressFill);
            }
            return dot;
        }));

        const duration = Math.min(86_400, Math.max(1, Number(slide.duration_seconds) || 15)) * 1000;
        deadline = performance.now() + duration;
        // Both the fill and the transition are tied to the same slide deadline.
        progressFill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
            duration: Math.max(1, deadline - performance.now()), fill: "both",
        });
        timer = setTimeout(advance, Math.max(0, deadline - performance.now()));
    }

    function advance() {
        const remaining = deadline - performance.now();
        if (remaining > 0) {
            timer = setTimeout(advance, remaining);
            return;
        }
        const currentKey = slides[activeIndex]?.slide_key;
        if (incoming !== null) {
            slides = incoming;
            incoming = null;
        }
        const current = slides.findIndex((slide) => slide.slide_key === currentKey);
        showSlide(current + 1);
    }

    function setFreshness(stale) {
        freshness.dataset.state = stale ? "stale" : "ready";
        const last = checkedAt ? formatTime.format(checkedAt) + " МСК" : "";
        freshness.textContent = stale
            ? (last ? "Нет обновления · данные на " + last : "Источник недоступен")
            : "Данные на " + last;
    }

    async function refresh() {
        if (inFlight) return;
        inFlight = true;
        try {
            const response = await fetch(api + "?select=slide_key,title,slide_type,payload,duration_seconds,updated_at&is_published=eq.true&order=sort_order.asc,slide_key.asc", {
                headers: { apikey: anonKey, Authorization: "Bearer " + anonKey },
                cache: "no-store",
                signal: AbortSignal.timeout(8_000),
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const rows = await response.json();
            const next = parseSlides(rows);
            if (rows.length && !next.length) throw new Error("No recognized slides");
            checkedAt = new Date();
            try { localStorage.setItem(cacheKey, JSON.stringify({ rows, at: checkedAt.toISOString() })); } catch {}
            if (slides.length) incoming = next;
            else {
                slides = next;
                showSlide(0);
            }
            setFreshness(false);
        } catch {
            if (!slides.length) showEmpty("Не удалось загрузить слайды. Повторим автоматически.");
            setFreshness(true);
        } finally {
            inFlight = false;
        }
    }

    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (cached) {
            const at = new Date(cached.at);
            if (Number.isFinite(at.getTime())) {
                slides = parseSlides(cached.rows);
                checkedAt = at;
                showSlide(0);
                setFreshness(true);
            }
        }
    } catch {}
    void refresh();
    setInterval(refresh, refreshMs);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            if (deadline && performance.now() >= deadline) {
                clearTimeout(timer);
                advance();
            }
            void refresh();
        }
    });
})();
