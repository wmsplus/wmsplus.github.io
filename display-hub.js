(() => {
    "use strict";

    const api = "https://bgphllmzmlwurfnbagho.supabase.co/rest/v1/rpc/display_hub_bento";
    // Public project key. The RPC returns display-ready aggregates and aliases.
    const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q";
    const client = window.supabase?.createClient(new URL(api).origin, anonKey);
    const cacheKey = "wmsplus.display-hub.bento.nnla1";
    const byId = (id) => document.getElementById(id);
    const status = byId("hub-status");
    const ranks = byId("hub-ranks");
    const chart = byId("hub-chart");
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
        items.forEach(({ label, value, place, tier, gap }, i) => {
            if (gap) {
                list.append(html("li", "omitted", "•••"));
                return;
            }
            const item = html("li", tier || "");
            const rank = html("span", "pos", place ?? i + 1);
            rank.setAttribute("aria-hidden", "true");
            const employee = html("span", "employee", label);
            employee.title = label;
            item.append(rank, employee, html("strong", "", number.format(value) + " ШК"));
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

    function renderChart(points, width, height) {
        const values = points.filter(({ value }) => Number.isFinite(value));
        if (!values.length) return html("p", "empty", "Отчёты за смену ещё не загружены");
        const graphic = svg("svg", { viewBox: "0 0 " + width + " " + height, role: "img", "aria-label": "Количество отсортированных товаров по часам" });
        const max = Math.max(4, ...values.map(({ value }) => value));
        const roughStep = max / 4;
        const unit = 10 ** Math.floor(Math.log10(roughStep));
        const stepSize = Math.max(1, ([1, 2, 2.5, 5, 10].find((factor) => factor * unit >= roughStep) || 10) * unit);
        const ceiling = max * 1.08;
        const left = Math.min(width * .29, Math.max(39, number.format(ceiling).length * 9 + 12));
        const top = 11, bottom = Math.max(top + 1, height - 31), right = Math.max(left + 1, width - 26);
        const x = (index) => points.length === 1 ? (left + right) / 2 : left + index / (points.length - 1) * (right - left);
        const y = (value) => bottom - value / ceiling * (bottom - top);
        for (let value = 0; value <= ceiling; value += stepSize) {
            const row = y(value);
            graphic.append(
                svg("line", { x1: left, y1: row, x2: right, y2: row, class: "chart-grid" }),
                svg("text", { x: left - 9, y: row + 4, "text-anchor": "end" }, number.format(value)),
            );
        }
        const path = points.map(({ value }, i) => value === null ? "" :
            (i && points[i - 1].value !== null ? "L" : "M") + x(i) + " " + y(value)).join(" ");
        graphic.append(svg("path", { d: path, class: "chart-series" }));
        const labelStep = Math.max(1, Math.ceil(51 * (points.length - 1) / (right - left)));
        points.forEach(({label, value}, i) => {
            if (i === points.length - 1 || (i % labelStep === 0 && points.length - 1 - i >= labelStep)) {
                graphic.append(svg("text", { x: x(i), y: bottom + 21, "text-anchor": "middle" }, label));
            }
            if (value === null) return;
            const dot = svg("circle", { cx: x(i), cy: y(value), r: 4, class: "chart-marker" });
            dot.append(svg("title", {}, label + ": " + number.format(value) + " ШК"));
            graphic.append(dot);
        });
        return graphic;
    }

    function drawChart() {
        if (!dashboard) return;
        const { width, height } = chart.getBoundingClientRect();
        if (!width || !height) return;
        chart.replaceChildren(renderChart(dashboard.points, Math.round(width), Math.round(height)));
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
        byId("hub-shift").textContent = dashboard.shift_label + " · ШК в час";
        drawChart();
        byId("hub-month-label").textContent = dashboard.month_label;
        byId("hub-month").replaceChildren(ranking(dashboard.month_top, 5));
    }

    function hourlyRows({ hour_top, hour_bottom, hour_count }) {
        const rows = hour_top.map((row, i) => ({ ...row, place: i + 1, tier: "leader" }));
        const tail = hour_bottom.slice(0, Math.max(0, hour_count - rows.length)).reverse();
        if (hour_count > rows.length + tail.length) rows.push({ gap: true });
        return rows.concat(tail.map((row, i) => ({
            ...row, place: hour_count - tail.length + i + 1, tier: "trailing"
        })));
    }

    function renderRanks() {
        const page = html("div", "rank-pages" + (mode ? " shift" : ""));
        if (mode) {
            page.append(rankGroup("За текущую смену", dashboard.shift_label, dashboard.shift_top, 20));
        } else {
            page.append(rankGroup("За прошедший час", dashboard.hour_label, hourlyRows(dashboard), 21));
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
            const session = (await client?.auth.getSession())?.data?.session;
            const response = await fetch(session ? api.replace("display_hub_bento", "display_hub_staff_board") : api, {
                headers: { apikey: anonKey, Authorization: "Bearer " + (session?.access_token || anonKey) },
                cache: "no-store",
                signal: AbortSignal.timeout(8_000),
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const next = await response.json();
            if (!validate(next)) throw new Error("Invalid dashboard data");
            const first = !dashboard;
            const rankKey = (board) => JSON.stringify(mode ? [board?.shift_label, board?.shift_top] :
                [board?.hour_label, board?.hour_count, board?.hour_top, board?.hour_bottom]);
            const changed = rankKey(dashboard) !== rankKey(next);
            dashboard = next;
            if (!session) try { localStorage.setItem(cacheKey, JSON.stringify(next)); } catch {}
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

    client?.auth.onAuthStateChange(event => {
        if (event === "SIGNED_OUT") location.reload();
        if (event === "SIGNED_IN") void refresh();
    });
    tickClock();
    new ResizeObserver(drawChart).observe(chart);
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
