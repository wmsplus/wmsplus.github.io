(() => {
    "use strict";

    const api = "https://bgphllmzmlwurfnbagho.supabase.co/rest/v1/rpc/display_hub_slides";
    // Public project key. RLS exposes only published slides.
    const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q";
    const refreshMs = 20_000;
    const cacheKey = "wmsplus.display-hub.v2";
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
    let updatedAt;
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
        const values = entries.map(({ value }) => value).filter(Number.isFinite);
        const low = Math.min(0, ...values);
        const high = Math.max(1, ...values);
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
        const path = entries.map(({ value }, index) => {
            if (value === null) return "";
            return (index && entries[index - 1].value !== null ? "L" : "M") + x(index) + " " + y(value);
        }).join(" ");
        graphic.append(svg("path", { d: path, pathLength: 1, class: "chart-series" }));
        entries.forEach(({label, value}, index) => {
            if (value !== null) {
                const dot = svg("circle", { cx: x(index), cy: y(value), r: 5, class: "chart-dot" });
                dot.append(svg("title", {}, label + ": " + value.toLocaleString("ru-RU")));
                graphic.append(dot);
            }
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
            const items = isChart ? base.points : ["metrics", "leaderboard"].includes(row.slide_type) ? base.items : null;
            if (!Array.isArray(items)) return [];
            const entries = items.filter((item) => typeof item?.label === "string" &&
                (isChart ? item.value === null || Number.isFinite(item.value) : ["number", "string"].includes(typeof item.value)));
            return [{ ...row, entries: entries.slice(0, isChart ? 60 : row.slide_type === "leaderboard" ? 5 : 6) }];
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
        const labels = html("div", "slide-labels");
        if (typeof slide.payload.subtitle === "string" && slide.payload.subtitle) labels.append(html("p", "subtitle", slide.payload.subtitle));
        if (slide.payload.demo === true) labels.append(html("span", "demo", "Демо"));
        if (labels.childElementCount) content.append(labels);
        if (!slide.entries.length || (slide.slide_type === "line" && slide.entries.every(({value}) => value === null))) {
            content.append(html("p", "empty", slide.payload.empty || "Отчёт ещё не загружен"));
        } else if (slide.slide_type === "line") {
            content.append(renderChart(slide, slide.entries));
        } else if (slide.slide_type === "leaderboard") {
            const list = html("ol", "leaderboard");
            slide.entries.forEach(({ label, value }, index) => {
                const item = html("li", "");
                const rank = html("span", "rank", index + 1);
                rank.setAttribute("aria-hidden", "true");
                const employee = html("span", "employee", label);
                employee.title = label;
                item.append(rank, employee, html("strong", "", Number(value).toLocaleString("ru-RU") + " шт."));
                list.append(item);
            });
            content.append(list);
        } else {
            const metrics = html("div", "metrics");
            for (const { label, value } of slide.entries) {
                const metric = html("div", "metric");
                metric.append(html("strong", "", typeof value === "number" ? value.toLocaleString("ru-RU") : value), html("span", "", label));
                metrics.append(metric);
            }
            content.append(metrics);
        }
        if (typeof slide.payload.note === "string" && slide.payload.note) content.append(html("p", "slide-note", slide.payload.note));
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
        const last = updatedAt ? formatTime.format(updatedAt) + " МСК" : "";
        freshness.textContent = stale
            ? (last ? "Нет обновления · данные на " + last : "Источник недоступен")
            : (last ? "Обновлено в " + last : "Ожидаем данные");
    }

    async function refresh() {
        if (inFlight) return;
        inFlight = true;
        try {
            const response = await fetch(api, {
                headers: { apikey: anonKey, Authorization: "Bearer " + anonKey },
                cache: "no-store",
                signal: AbortSignal.timeout(8_000),
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const rows = await response.json();
            const next = parseSlides(rows);
            if (rows.length && !next.length) throw new Error("No recognized slides");
            updatedAt = newestUpdate(next);
            try { localStorage.setItem(cacheKey, JSON.stringify(rows)); } catch {}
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

    function newestUpdate(rows) {
        const last = Math.max(0, ...rows.map((row) => Date.parse(row.updated_at) || 0));
        return last ? new Date(last) : null;
    }

    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (Array.isArray(cached)) {
            slides = parseSlides(cached);
            updatedAt = newestUpdate(slides);
            showSlide(0);
            setFreshness(true);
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
