(() => {
    "use strict";

    const api = "https://bgphllmzmlwurfnbagho.supabase.co/rest/v1/rpc/display_hub_bento";
    // Public project key. The RPC returns display-ready aggregates and aliases.
    const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q";
    const cacheKey = "wmsplus.display-hub.bento.v1";
    const byId = (id) => document.getElementById(id);
    const status = byId("hub-status");
    const ranks = byId("hub-ranks");
    const progress = byId("hub-progress");
    const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
    const date = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", dateStyle: "full" });
    const time = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", timeStyle: "medium" });
    let dashboard;
    let lastFixed;
    let mode = 0;
    let deadline = 0;
    let timer;
    let inFlight = false;
    let stale = false;

    function tickClock() {
        const now = new Date();
        byId("hub-time").textContent = time.format(now);
        byId("hub-time").dateTime = now.toISOString();
        byId("hub-date").textContent = date.format(now);
    }

    function html(tag, className, value) {
        const node = document.createElement(tag);
        node.className = className;
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function svg(tag, attributes = {}, value) {
        const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
        for (const [key, attr] of Object.entries(attributes)) node.setAttribute(key, attr);
        if (value !== undefined) node.textContent = value;
        return node;
    }

    function ranking(items, maxRows) {
        if (!items.length) return html("p", "empty", "Пока нет данных");
        const list = html("ol", "rank-list");
        list.style.setProperty("--rows", Math.min(items.length, maxRows));
        items.forEach(({ label, value }, i) => {
            const item = html("li", "");
            const rank = html("span", "pos", i + 1);
            rank.setAttribute("aria-hidden", "true");
            const employee = html("span", "employee", label);
            employee.title = label;
            item.append(rank, employee, html("strong", "", number.format(value) + " шт."));
            list.append(item);
        });
        return list;
    }

    function rankGroup(title, period, items, maxRows) {
        const section = html("section", "rank-group");
        const heading = html("div", "card-heading");
        heading.append(html("h2", "", title), html("span", "subtitle", period));
        section.append(heading, ranking(items, maxRows));
        return section;
    }

    function renderChart(points) {
        const values = points.filter(({ value }) => Number.isFinite(value));
        if (!values.length) return html("p", "empty", "Отчёты за смену ещё не загружены");
        const graphic = svg("svg", { viewBox: "0 0 760 340", role: "img", "aria-label": "Количество отсортированных товаров по часам" });
        const top = 27, bottom = 290, left = 75, right = 724;
        const max = Math.max(4, ...values.map(({ value }) => value));
        const stepSize = Math.ceil(max * 1.08 / 4);
        const x = (index) => points.length === 1 ? (left + right) / 2 : left + index / (points.length - 1) * (right - left);
        const y = (value) => bottom - value / (stepSize * 4) * (bottom - top);
        for (let step = 0; step <= 4; step++) {
            const value = stepSize * step;
            const row = y(value);
            graphic.append(
                svg("line", { x1: left, y1: row, x2: right, y2: row, class: "chart-grid" }),
                svg("text", { x: left - 11, y: row + 5, "text-anchor": "end" }, number.format(value)),
            );
        }
        const path = points.map(({ value }, i) => value === null ? "" :
            (i && points[i - 1].value !== null ? "L" : "M") + x(i) + " " + y(value)).join(" ");
        graphic.append(svg("path", { d: path, class: "chart-series" }));
        points.forEach(({label, value}, i) => {
            graphic.append(svg("text", { x: x(i), y: 318, "text-anchor": "middle" }, label));
            if (value === null) return;
            const dot = svg("circle", { cx: x(i), cy: y(value), r: 5, class: "chart-marker" });
            dot.append(svg("title", {}, label + ": " + number.format(value) + " шт."));
            graphic.append(dot);
        });
        return graphic;
    }

    function renderStatus() {
        status.dataset.state = stale ? "stale" : "ready";
        status.textContent = stale ? (dashboard ? "Нет связи · сохранённые данные" : "Не удалось загрузить данные")
            : (dashboard?.demo ? "Демо" : "");
    }

    function renderFixed() {
        const key = JSON.stringify([dashboard.shift_label, dashboard.points, dashboard.month_label, dashboard.month_top]);
        if (key === lastFixed) return;
        lastFixed = key;
        byId("hub-shift").textContent = dashboard.shift_label + " · товаров в час";
        byId("hub-chart").replaceChildren(renderChart(dashboard.points));
        byId("hub-month-label").textContent = dashboard.month_label;
        byId("hub-month").replaceChildren(ranking(dashboard.month_top, 5));
    }

    function renderRanks() {
        const page = html("div", "rank-pages" + (mode ? " shift" : ""));
        if (mode) {
            page.append(rankGroup("Топ-20 за смену", dashboard.shift_label, dashboard.shift_top, 10));
        } else {
            page.append(
                rankGroup("Топ-10 за час", dashboard.hour_label, dashboard.hour_top, 10),
                rankGroup("Антитоп-10 за час", dashboard.hour_label, dashboard.hour_bottom, 10),
            );
        }
        ranks.replaceChildren(page);
    }

    function schedule() {
        clearTimeout(timer);
        const duration = Math.max(1, Math.min(120, Number(dashboard.duration_seconds) || 15)) * 1000;
        deadline = performance.now() + duration;
        let fill;
        progress.replaceChildren(...[0, 1].map((i) => {
            const dot = html("span", "progress-dot" + (i === mode ? " active" : ""));
            if (i === mode) {
                fill = html("div", "progress-fill");
                dot.append(fill);
            }
            return dot;
        }));
        fill.animate([{transform:"scaleX(0)"}, {transform:"scaleX(1)"}], { duration, fill:"both" });
        timer = setTimeout(advance, duration);
    }

    function advance() {
        const remaining = deadline - performance.now();
        if (remaining > 0) {
            timer = setTimeout(advance, remaining);
            return;
        }
        mode = 1 - mode;
        renderRanks();
        schedule();
        if (mode === 0) void refresh();
    }

    function validate(value) {
        const arrays = ["points", "hour_top", "hour_bottom", "shift_top", "month_top"];
        return value && arrays.every((key) => Array.isArray(value[key]));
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
            const next = await response.json();
            if (!validate(next)) throw new Error("Invalid dashboard data");
            const first = !dashboard;
            const rankKey = (board) => JSON.stringify(mode ? [board?.shift_label, board?.shift_top] :
                [board?.hour_label, board?.hour_top, board?.hour_bottom]);
            const changed = rankKey(dashboard) !== rankKey(next);
            dashboard = next;
            try { localStorage.setItem(cacheKey, JSON.stringify(next)); } catch {}
            stale = false;
            renderFixed();
            if (first || changed) renderRanks();
            if (first) schedule();
        } catch {
            stale = true;
        } finally {
            inFlight = false;
            renderStatus();
            if (!dashboard) timer = setTimeout(refresh, 15_000);
        }
    }

    tickClock();
    setInterval(tickClock, 1000);
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (validate(cached)) {
            dashboard = cached;
            stale = true;
            renderFixed();
            renderRanks();
            renderStatus();
            schedule();
        }
    } catch {}
    void refresh();
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && dashboard && performance.now() >= deadline) {
            clearTimeout(timer);
            advance();
        }
    });
})();
