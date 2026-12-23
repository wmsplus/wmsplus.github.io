(() => {
    "use strict";

    const api = "https://bgphllmzmlwurfnbagho.supabase.co/rest/v1/rpc/display_hub_bento";
    // Public project key. The RPC returns display-ready aggregates and aliases.
    const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q";
    const client = window.supabase?.createClient(new URL(api).origin, anonKey);
    const deviceKey = "wmsplus.hub.device";
    const byId = (id) => document.getElementById(id);
    const status = byId("hub-status");
    const ranks = byId("hub-ranks");
    const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
    const date = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", dateStyle: "full" });
    const time = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", timeStyle: "medium" });
    let dashboard;
    let page = 0;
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

    function hourlyRows({ hour_top, hour_bottom, hour_count }) {
        const rows = hour_top.map((row, i) => ({ ...row, place: i + 1, tier: "leader" }));
        const tail = hour_bottom.slice(0, Math.max(0, hour_count - rows.length)).reverse();
        if (hour_count > rows.length + tail.length) rows.push({ gap: true });
        return rows.concat(tail.map((row, i) => ({
            ...row, place: hour_count - tail.length + i + 1, tier: "trailing"
        })));
    }

    function heading(title, period) {
        const node = html("div", "card-heading");
        node.append(html("h2","",title),html("span","subtitle",period));
        return node;
    }

    function renderTrend(id, title) {
        const panel = byId(id);
        const items = dashboard[id];
        const header = html("div","trend-line labels");
        for (const label of ["Сотрудник", ...dashboard.hours, "Итог"]) header.append(html("span","",label));
        panel.replaceChildren(heading(title,"ШК за 3 часа"),header);
        if (!items.length) {
            panel.append(html("p","empty","Нет подходящих результатов"));
            return;
        }
        for (const {label, counts} of items) {
            const row = html("div","trend-line result");
            const pct = 100 * (counts[2] - counts[0]) / counts[0];
            const delta = pct.toLocaleString("ru-RU",{signDisplay:"always",maximumFractionDigits:2}) + "%";
            row.append(html("span","employee",label), ...counts.map(n => html("span","",number.format(n))), html("strong","",delta));
            panel.append(row);
        }
    }

    function renderShift() {
        clearTimeout(timer);
        const size = 24;
        const items = dashboard.shift_top;
        const pages = Math.ceil(items.length / size);
        if (page >= pages) page = 0;
        const start = page * size;
        const rows = items.slice(start,start+size).map((item,i) => ({...item,place:start+i+1}));
        const list = ranking(rows,size);
        if (rows.length) list.style.setProperty("--rows",size);
        const panel = byId("shift");
        panel.classList.toggle("later",page > 0);
        panel.replaceChildren(heading("За текущую смену",dashboard.shift_label),list);
        if (pages > 1) {
            panel.append(html("div","subtitle pager","Страница " + (page+1) + " из " + pages));
            timer = setTimeout(() => { page = (page+1)%pages; renderShift(); },15000);
        }
    }

    function renderStatus() {
        status.textContent = stale ? "Нет связи" : "";
    }

    const hub = document.querySelector(".hub");
    const pairing = byId("pairing");
    const code = byId("pair-code");
    const hint = byId("pair-text");
    const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2,"0")).join("");
    function storedKey() {
        try { return localStorage.getItem(deviceKey) || sessionStorage.getItem(deviceKey); }
        catch { return null; }
    }
    let key = storedKey();
    let paired = Boolean(key);
    let validUntil = 0;
    function remember() {
        paired = true;
        try {
            localStorage.setItem(deviceKey,key);
            sessionStorage.removeItem(deviceKey);
        } catch {
            try { sessionStorage.setItem(deviceKey,key); } catch {}
        }
    }
    let expiry, poll, rotation;
    function lock() {
        clearTimeout(timer);
        clearTimeout(expiry);
        dashboard = null;
        page = 0;
        hub.hidden = true;
        pairing.hidden = false;
        ranks.replaceChildren();
        for (const id of ["growth","decline","shift"]) byId(id).replaceChildren();
        validUntil = 0;
        key = null;
        paired = false;
    }
    async function rpc(name, args) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(),10000);
        try {
            const {data,error} = await client.rpc(name,args).abortSignal(controller.signal);
            if (error) throw error;
            return data;
        } finally { clearTimeout(timeout); }
    }
    async function startPair() {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
        const id = await rpc("hub_begin",{p_hash:hex(digest)});
        code.replaceChildren();
        new QRCode(code,{text:"WMS-HUB:1:" + id,width:480,height:480,correctLevel:QRCode.CorrectLevel.M});
        hint.textContent = "";
        key = hex(bytes);
        rotation = setTimeout(() => {
            code.replaceChildren();
            hint.textContent = "Обновление QR…";
            void refresh();
        },120000);
    }
    function expireBoard() {
        if (!validUntil || Date.now() < validUntil) return;
        const credential = paired && key;
        lock();
        if (credential) { key = credential; paired = true; }
        hint.textContent = "Проверка доступа…";
        void refresh();
    }
    async function refresh() {
        if (inFlight) return;
        inFlight = true;
        clearTimeout(poll);
        try {
            const started = Date.now();
            let next;
            let remaining = 120;
            if (key) {
                const result = await rpc("hub_read",{p_key:key});
                if (result?.pending) return;
                if (result === null) {
                    // Only a definitive server rejection invalidates the device credential.
                    for (const name of ["localStorage","sessionStorage"]) {
                        try {
                            const store = window[name];
                            if (store.getItem(deviceKey) === key) store.removeItem(deviceKey);
                        } catch {}
                    }
                    lock();
                    key = storedKey();
                    if (key) { paired = true; return; }
                } else {
                    if (!(result?.remaining > 0)) throw new Error();
                    next = result.board;
                    remaining = result.remaining;
                    remember();
                }
            }
            if (!next) {
                const session = (await client.auth.getSession()).data.session;
                if (session) next = await rpc("display_hub_staff_board",{});
                if (!next) {
                    lock();
                    clearTimeout(rotation);
                    await startPair();
                    return;
                }
            }
            if (!["hours","growth","decline","hour_top","hour_bottom","shift_top"].every(k => Array.isArray(next[k]))) throw new Error();
            clearTimeout(rotation);
            clearTimeout(expiry);
            validUntil = started + remaining*1000;
            expiry = setTimeout(expireBoard, Math.max(0,validUntil-Date.now()));
            code.replaceChildren();
            pairing.hidden = true;
            hub.hidden = false;
            stale = false;
            if (JSON.stringify(next) === JSON.stringify(dashboard)) return;
            if (dashboard?.shift_label !== next.shift_label) page = 0;
            dashboard = next;
            ranks.replaceChildren(heading("За прошедший час",next.hour_label), ranking(hourlyRows(next),21));
            renderTrend("growth","Положительная динамика");
            renderTrend("decline","Отрицательная динамика");
            renderShift();
        } catch {
            stale = true;
            if (!dashboard && !code.childElementCount) hint.textContent = "Нет связи. Повторяю подключение…";
        } finally {
            inFlight = false;
            renderStatus();
            poll = setTimeout(refresh, dashboard ? 30000 : 4000);
        }
    }

    client?.auth.onAuthStateChange(event => {
        if (event === "SIGNED_OUT" && !paired) { lock(); location.reload(); }
        if (event === "SIGNED_IN") void refresh();
    });
    tickClock();

    setInterval(tickClock, 1000);
    void refresh();
    window.addEventListener("online", refresh);
    function resume() {
        if (document.hidden) return;
        expireBoard();
        void refresh();
    }
    window.addEventListener("pageshow", resume);
    document.addEventListener("visibilitychange", resume);
})();
