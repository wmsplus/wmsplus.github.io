(() => {
    "use strict";

    const byId = (id) => document.getElementById(id);
    const auth = byId("hub-auth");
    const file = byId("hub-file");
    const preview = byId("hub-preview");
    const submit = byId("hub-save");
    let hours = [];
    let reading = 0;

    function message(value, error = false) {
        const node = byId("hub-message");
        node.textContent = value;
        node.classList.toggle("error", error);
    }

    if (!window.supabase) {
        message("Не удалось загрузить модуль входа. Обновите страницу.", true);
        return;
    }
    const client = window.supabase.createClient("https://bgphllmzmlwurfnbagho.supabase.co", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q");

    let coverageRequest = 0;
    async function loadCoverage() {
        const request = ++coverageRequest;
        const summary = byId("coverage-summary");
        const grid = byId("coverage-grid");
        try {
            const { data, error } = await client.rpc("display_hub_coverage").abortSignal(AbortSignal.timeout(15000));
            if (request !== coverageRequest) return;
            if (error || data?.length !== 24) throw new Error();
            const count = data.filter(row => row.loaded).length;
            summary.textContent = "Есть выгрузка — " + count + " · Нет выгрузки — " + (24 - count);
            grid.replaceChildren(...data.map(({ slot, loaded }) => {
                const cell = document.createElement("div");
                const date = document.createElement("small");
                const [day, hour] = slot.split(" ");
                date.textContent = day;
                cell.className = loaded ? "present" : "missing";
                cell.title = slot + (loaded ? " · Есть выгрузка" : " · Нет выгрузки");
                cell.setAttribute("aria-label", cell.title);
                cell.append(date, (loaded ? "✓ " : "× ") + hour);
                return cell;
            }));
        } catch {
            if (request !== coverageRequest) return;
            grid.replaceChildren();
            summary.textContent = "Не удалось проверить выгрузки. Повторю через минуту.";
        }
    }

    window.registerReportsServer = async (p_hash,p_label) => {
        const {data,error}=await client.rpc("report_register",{p_hash,p_label});
        return !error && data===true;
    };
    window.reportLoginStatus = async needed => {
        const {data,error} = await client.rpc("reports_login_request",{needed}).abortSignal(AbortSignal.timeout(12000));
        return !error && data === true;
    };

    async function checkAccess(session) {
        auth.hidden = Boolean(session);
        byId("hub-work").hidden = true;
        if (!session) return;
        const { data, error } = await client.rpc("hub_can_upload");
        if (error || data !== true) {
            message(error ? "Не удалось проверить доступ." : "Для загрузки нужен доступ к мобильному приложению.", true);
            return;
        }
        byId("hub-work").hidden = false;
        void loadCoverage();
        setInterval(loadCoverage, 60000);
        message("");
    }

    auth.addEventListener("submit", async (event) => {
        event.preventDefault();
        const id = byId("hub-user").value.trim();
        const pass = byId("hub-password");
        const button = auth.querySelector("button");
        if (!/^\d+$/.test(id) || !pass.value) return message("Введите ID цифрами и пароль.", true);
        button.disabled = true;
        try {
            const { data, error } = await client.auth.signInWithPassword({ email: id + "@wms.internal", password: pass.value });
            if (error) message("Не удалось войти. Проверьте ID и пароль.", true);
            else await checkAccess(data.session);
        } catch {
            message("Нет связи с сервером входа.", true);
        } finally {
            pass.value = "";
            button.disabled = false;
        }
    });

    function hourKey(raw, date1904) {
        let parts;
        if (typeof raw === "number") {
            const date = XLSX.SSF.parse_date_code(raw, { date1904 });
            if (date) parts = [date.y, date.m, date.d, date.H, date.M, date.S];
        } else {
            const text = String(raw ?? "").trim();
            const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?$/);
            const ru = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (iso) parts = iso.slice(1).map((value) => Number(value ?? 0));
            else if (ru) parts = [ru[3], ru[2], ru[1], ru[4], ru[5], ru[6] ?? 0].map(Number);
        }
        if (!parts) return null;
        const [year, month, day, hour, minute, seconds] = parts;
        const check = new Date(Date.UTC(year, month - 1, day));
        if (year < 2000 || year > 2100 || check.getUTCFullYear() !== year ||
            check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day ||
            hour < 0 || hour > 23 || minute > 59 || seconds > 59) return null;
        const pad = (value) => String(value).padStart(2, "0");
        return year + "-" + pad(month) + "-" + pad(day) + "T" + pad(hour) + ":00:00+03:00";
    }

    function parseWorkbook(buffer) {
        const book = XLSX.read(buffer, { type: "array", sheetRows: 100002 });
        const date1904 = Boolean(book.Workbook?.WBProps?.date1904);
        const names = book.SheetNames.includes("data") ? ["data"] : book.SheetNames;
        for (const name of names) {
            const rows = XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, blankrows: true });
            const normalize = (value) => String(value ?? "").normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
            const header = rows.findIndex((row) => {
                const keys = row.map(normalize);
                return ["фио", "кол-во товаров", "время пп", "мх"].every((key) => keys.includes(key));
            });
            if (header < 0) continue;
            if (rows.length >= 100002) throw new Error("В отчёте больше 100 000 строк. Разделите файл.");
            const headers = rows[header].map(normalize);
            const [employeeCol, quantityCol, timeCol, mxCol] = ["фио", "кол-во товаров", "время пп", "мх"].map((key) => headers.indexOf(key));
            const bins = new Map();
            for (let i = header + 1; i < rows.length; i++) {
                const row = rows[i];
                if (!row.some((cell) => cell != null && String(cell).trim())) continue;
                if (!/^сортировка в коробки ннла\.\d+$/u.test(normalize(row[mxCol]))) continue;
                const employee = normalize(row[employeeCol]);
                const amount = String(row[quantityCol] ?? "").replace(/\s/gu, "");
                const quantity = /^\d+$/.test(amount) ? Number(amount) : NaN;
                const hour = hourKey(row[timeCol], date1904);
                if (!employee || employee.length > 200 || !Number.isSafeInteger(quantity) || quantity > 1e9 || !hour) {
                    throw new Error("Проверьте ФИО, количество и время ПП в строке " + (i + 1) + ".");
                }
                if (Date.parse(hour) > Date.now()) throw new Error("В строке " + (i + 1) + " указан будущий час.");
                if (!bins.has(hour)) bins.set(hour, new Map());
                const people = bins.get(hour);
                people.set(employee, (people.get(employee) || 0) + quantity);
            }
            if (!bins.size) throw new Error("Нет подходящих МХ вида «Сортировка в коробки ННЛА.1».");
            if (bins.size > 744) throw new Error("За одну загрузку можно сохранить до 744 часов.");
            return [...bins].sort(([a], [b]) => a.localeCompare(b)).map(([hour_start, people]) => ({
                hour_start,
                employees: [...people].map(([employee_key, quantity]) => ({ employee_key, quantity })),
            }));
        }
        throw new Error("Не найдены столбцы «ФИО», «Кол-во товаров», «Время ПП» и «МХ».");
    }

    file.addEventListener("change", async () => {
        const request = ++reading;
        const chosen = [...file.files];
        const conflicts = byId("hub-conflicts");
        conflicts.replaceChildren();
        hours = [];
        submit.disabled = true;
        preview.replaceChildren();
        if (!chosen.length) return message("");
        message("Читаю отчёт…");
        try {
            if (!window.XLSX) throw new Error("Не удалось подключить модуль XLSX. Обновите страницу.");
            const batches = new Map();
            for (const [index, report] of chosen.entries()) {
                message("Читаю " + (index + 1) + " из " + chosen.length + " · " + report.name);
                try {
                    if (!/\.xlsx$/i.test(report.name) || report.size > 15 * 1024 * 1024) throw new Error("Нужен XLSX до 15 МБ.");
                    const buffer = await report.arrayBuffer();
                    if (request !== reading) return;
                    for (const row of parseWorkbook(buffer)) {
                        const options = batches.get(row.hour_start) || new Map();
                        row.employees.sort((a,b) => a.employee_key.localeCompare(b.employee_key));
                        options.set(JSON.stringify(row.employees), { row, name: report.name });
                        batches.set(row.hour_start, options);
                    }
                } catch (error) { throw new Error(report.name + " · " + error.message); }
            }
            if (batches.size > 744) throw new Error("За одну загрузку можно сохранить до 744 часов.");
            const selected = new Map();
            function update() {
                hours = [...selected.values()].sort((a,b) => a.hour_start.localeCompare(b.hour_start));
                preview.replaceChildren();
                hours.slice(0, 40).forEach(({ hour_start, employees }) => {
                    const li = document.createElement("li");
                    const total = employees.reduce((sum, { quantity }) => sum + quantity, 0);
                    li.textContent = hour_start.slice(0, 10).split("-").reverse().join(".") + " · " +
                        hour_start.slice(11, 16) + "–" + hour_start.slice(11, 13) + ":59 МСК · " +
                        total.toLocaleString("ru-RU") + " ШК · сотрудников: " + employees.length;
                    preview.append(li);
                });
                if (hours.length > 40) {
                    const li = document.createElement("li");
                    li.textContent = "И ещё часов: " + (hours.length - 40);
                    preview.append(li);
                }
                submit.disabled = selected.size !== batches.size;
                message(submit.disabled ? "Выберите файл для каждого спорного часа." :
                    "Файлов: " + chosen.length + " · Уникальных часов: " + hours.length + ". Проверьте интервалы перед загрузкой.");
            }
            for (const [hour, variants] of batches) {
                const options = [...variants.values()];
                if (options.length === 1) { selected.set(hour, options[0].row); continue; }
                const label = document.createElement("label");
                label.textContent = hour.slice(0,16).replace("T"," ") + " МСК";
                const select = document.createElement("select");
                select.add(new Option("Выберите выгрузку", ""));
                options.forEach(({name,row},i) => select.add(new Option(name + " · " +
                    row.employees.reduce((n,e) => n + e.quantity,0) + " ШК", i)));
                select.onchange = () => {
                    if (select.value === "") selected.delete(hour);
                    else selected.set(hour, options[select.value].row);
                    update();
                };
                label.append(select);
                conflicts.append(label);
            }
            update();
        } catch (error) {
            if (request === reading) message(error.message, true);
        }
    });

    submit.addEventListener("click", async () => {
        if (!hours.length) return;
        submit.disabled = file.disabled = true;
        const selectors = byId("hub-conflicts").querySelectorAll("select");
        selectors.forEach(el => el.disabled = true);
        try {
            const { data, error } = await client.rpc("display_hub_upload_nnla_hours", { p_hours: hours });
            if (error) throw error;
            void loadCoverage();
            message("Сохранено часов: " + data + ". Дисплей обновится в течение 30 секунд.");
            hours = [];
            file.value = "";
            byId("hub-conflicts").replaceChildren();
            preview.replaceChildren();
        } catch (error) {
            message("Не удалось сохранить отчёт. " + (error.message || ""), true);
        } finally {
            file.disabled = false;
            selectors.forEach(el => el.disabled = false);
            submit.disabled = !hours.length;
        }
    });

    client.auth.getSession().then(({ data, error }) => {
        if (error) message("Не удалось восстановить вход.", true);
        else return checkAccess(data?.session);
    }).catch(() => message("Нет связи с сервером входа.", true));
})();
