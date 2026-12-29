// intake.js
(function () {
    if (typeof supabase === 'undefined') {
        document.body.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:center;height:100dvh;padding:24px;text-align:center;font-family:sans-serif;color:#ef4444;font-weight:600;">Не удалось загрузить форму. Проверьте подключение к интернету и обновите страницу.</div>';
        return;
    }

    const SUPABASE_URL = 'https://bgphllmzmlwurfnbagho.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJncGhsbG16bWx3dXJmbmJhZ2hvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI5NTQwNzIsImV4cCI6MjA3ODUzMDA3Mn0.a1_Wbtpbs9P-_UDqwjGqAIjvwK5WbT_M3B7g5BHtR2Q';
    const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const WEB_PUSH_VAPID_PUBLIC_KEY = 'BBkitRC9ly-XwQuHuxPYppaS4c9GZHUnpzZZevTkZBsTwZJMzhe3JRFtSefk577wQYhywKPLhSHpCUqgBvtNG2g';

    const CATEGORIES_SMALL = [
        { name: 'Одежда', emoji: '👕' },
        { name: 'Обувь', emoji: '👟' },
        { name: 'Косметика', emoji: '💄' },
        { name: 'Бытовая химия', emoji: '🧴' },
        { name: 'Электроника', emoji: '🔌' },
        { name: 'Ювелирка', emoji: '💍' },
        { name: 'Для авто', emoji: '🚗' },
        { name: 'Для животных', emoji: '🐾' },
        { name: 'Посуда', emoji: '🍽️' },
        { name: 'Еда', emoji: '🍎' },
        { name: 'Посылка', emoji: '📦' },
        { name: 'Другое', emoji: '🧩' },
    ];
    const CATEGORIES_KGT = [
        { name: 'Обувь', emoji: '👟' },
        { name: 'Бытовая химия', emoji: '🧴' },
        { name: 'Мебель', emoji: '🛋️' },
        { name: 'Электроника', emoji: '🔌' },
        { name: 'Для авто', emoji: '🚗' },
        { name: 'Для животных', emoji: '🐾' },
        { name: 'Посуда', emoji: '🍽️' },
        { name: 'Еда', emoji: '🍎' },
        { name: 'Посылка', emoji: '📦' },
        { name: 'Другое', emoji: '🧩' },
    ];

    // The desktop WMS+ uses Supabase Auth plus a public.users profile.  The
    // mobile app intentionally keeps only a harmless profile cache locally;
    // permission is always backed by the live Supabase session.
    const LS_MOBILE_USER = 'wmsplus_mobile_auth_user';
    const LS_AREA = 'wmsplus_intake_area';
    const MOBILE_APP_ACCESS = 'mobile_app';
    const MOBILE_PROBLEM_ITEM_ACCESS = 'mobile_problem_item';
    const MOBILE_VIOLATIONS_ACCESS = 'mobile_violations';
    const MOBILE_PASSES_ACCESS = 'mobile_passes';
    const MOBILE_INVENTORY_ACCESS = 'mobile_inventory';
    const MOBILE_SEPARATIONS_ACCESS = 'mobile_separations';
    const MOBILE_OPRR_ACCESS = 'mobile_oprr';
    const MOBILE_TASKS_ACCESS = 'mobile_tasks';
    const MOBILE_TASK_BOARD_ACCESS = 'mobile_task_board';
    const tabletTaskBoard = window.location.hash === '#task-board';
    const SEPARATION_WRITEOFF_THRESHOLD = 3000;
    const SEPARATION_WRITEOFF_WARNING = 'Рассматриваются списания от 3000 рублей.';
    const MOBILE_SCREEN_ACCESS = {
        screenEntryType: MOBILE_PROBLEM_ITEM_ACCESS,
        screenItemType: MOBILE_PROBLEM_ITEM_ACCESS,
        screen2Shk: MOBILE_PROBLEM_ITEM_ACCESS,
        screenEmptyPackage: MOBILE_PROBLEM_ITEM_ACCESS,
        screenCategory: MOBILE_PROBLEM_ITEM_ACCESS,
        screenItemName: MOBILE_PROBLEM_ITEM_ACCESS,
        screenPhoto: MOBILE_PROBLEM_ITEM_ACCESS,
        screenStickerScan: MOBILE_PROBLEM_ITEM_ACCESS,
        screenStickerSaved: MOBILE_PROBLEM_ITEM_ACCESS,
        screenInstrSlide: MOBILE_PROBLEM_ITEM_ACCESS,
        screenTakeToHub: MOBILE_PROBLEM_ITEM_ACCESS,
        screenShiftCloseList: MOBILE_PROBLEM_ITEM_ACCESS,
        screenShiftClose: MOBILE_PROBLEM_ITEM_ACCESS,
        screenShiftCloseQr: MOBILE_PROBLEM_ITEM_ACCESS,
        screenShiftClosePrint: MOBILE_PROBLEM_ITEM_ACCESS,
        screenSuccess: MOBILE_PROBLEM_ITEM_ACCESS,
        screenViolations: MOBILE_VIOLATIONS_ACCESS,
        screenEmployeeViolations: MOBILE_VIOLATIONS_ACCESS,
        screenPinnedEmployees: MOBILE_VIOLATIONS_ACCESS,
        screenPasses: MOBILE_PASSES_ACCESS,
        screenInventory: MOBILE_INVENTORY_ACCESS,
        screenSeparations: MOBILE_SEPARATIONS_ACCESS,
        screenSeparationForm: MOBILE_SEPARATIONS_ACCESS,
        screenSeparationDetail: MOBILE_SEPARATIONS_ACCESS,
        screenOprr: MOBILE_OPRR_ACCESS,
        screenOprrAnalytics: MOBILE_OPRR_ACCESS,
        screenOprrIncidentDay: MOBILE_OPRR_ACCESS,
        screenOprrIncident: MOBILE_OPRR_ACCESS,
        screenOprrMovement: MOBILE_OPRR_ACCESS,
        screenOprrDay: MOBILE_OPRR_ACCESS,
        screenOprrHours: MOBILE_OPRR_ACCESS,
        screenOprrHour: MOBILE_OPRR_ACCESS,
        screenOprrYard: MOBILE_OPRR_ACCESS,
        screenTasks: [MOBILE_TASKS_ACCESS, MOBILE_TASK_BOARD_ACCESS],
        screenTaskJournal: [MOBILE_TASKS_ACCESS, MOBILE_TASK_BOARD_ACCESS],
        screenTaskCompose: MOBILE_TASKS_ACCESS,
        screenTaskSchedules: MOBILE_TASK_BOARD_ACCESS,
        screenTaskScheduleForm: MOBILE_TASK_BOARD_ACCESS,
        screenTaskBoard: MOBILE_TASK_BOARD_ACCESS,
    };

    const screens = Array.from(document.querySelectorAll('.screen'));
    function showScreen(id) {
        if (id !== 'screenInventory' && window.WmsInventoryModule) window.WmsInventoryModule.close();
        screens.forEach((s) => s.classList.toggle('is-active', s.id === id));
        updateBottomNavigation(id);
        updateNotificationBell(id);
        taskBoard.show(id, state.user?.authUid);
        boardSchedules.show(id, state.user?.authUid);
        if (!tabletTaskBoard) void refreshShiftCounter();
    }

    function mobileTabForScreen(screenId) {
        if (['screenTasks', 'screenTaskJournal', 'screenTaskCompose', 'screenTaskSchedules', 'screenTaskScheduleForm'].includes(screenId)) return 'tasks';
        if (screenId === 'screenViolations' || screenId === 'screenEmployeeViolations' || screenId === 'screenPinnedEmployees') return 'violations';
        if (screenId === 'screenProfile' || screenId === 'screenNotifications' || screenId === 'screenNotificationInbox' || screenId === 'screenPassword') return 'profile';
        if (screenId === 'screenArea' && state.pendingScreen === 'screenProfile') return 'profile';
        return 'home';
    }

    function updateBottomNavigation(screenId) {
        const nav = document.getElementById('mobileTabbar');
        if (!nav) return;
        const loggedIn = Boolean(state && state.user);
        // Once a "Без ШК" name is confirmed, the worker must finish the
        // active fixation before leaving for another main section.
        nav.hidden = tabletTaskBoard || !loggedIn || !hasMobileAppAccess() || screenId === 'screenAuth' || screenId === 'screenMobileAccessDenied' || screenId === 'screenInventory' || Boolean(state.noShkFixationLocked);
        if (nav.hidden) return;
        const activeTab = mobileTabForScreen(screenId);
        const visibleTabs = Array.from(nav.querySelectorAll('[data-mobile-tab]')).filter((button) => !button.hidden);
        const tabIndex = Math.max(0, visibleTabs.findIndex((button) => button.dataset.mobileTab === activeTab));
        nav.style.setProperty('--tab-count', String(visibleTabs.length));
        nav.style.setProperty('--tab-index', String(tabIndex));
        nav.querySelectorAll('[data-mobile-tab]').forEach((button) => {
            const active = button.dataset.mobileTab === activeTab;
            button.classList.toggle('is-active', active);
            if (active) button.setAttribute('aria-current', 'page');
            else button.removeAttribute('aria-current');
        });
    }

    function updateNotificationBell(screenId) {
        const bell = document.getElementById('notificationBellBtn');
        if (!bell) return;
        const dashboardScreens = new Set(['screenHome', 'screenViolations', 'screenProfile']);
        bell.hidden = !state.user || !hasMobileAppAccess() || state.noShkFixationLocked || !dashboardScreens.has(screenId);
    }

    // Упаковка has no shift-box concept (every item there is bucketed,
    // never counted into a shift box) -- hide the counter entirely there.
    // The number itself is scoped to the CURRENT shift's own box only --
    // older not-yet-closed boxes are never added into it, they just show up
    // as selectable entries once the plate is tapped (see openShiftCloseList
    // below). The plate is always tappable now: even when the current shift
    // has recorded nothing yet, older boxes may still be waiting to close.
    async function refreshShiftCounter() {
        const els = document.querySelectorAll('[data-shift-counter]');
        if (!els.length) return;
        if (!state.user || !state.area || state.area === 'Упаковка') {
            els.forEach((el) => { el.style.display = 'none'; });
            return;
        }
        const shift = computeShift();
        const { data, error } = await supabaseClient
            .from('wms_no_shk_boxes')
            .select('total_items')
            .eq('area', state.area)
            .eq('shift_date', shift.date)
            .eq('shift_type', shift.type)
            .eq('outside_opp', true)
            .limit(1)
            .maybeSingle();
        const count = error || !data ? 0 : data.total_items;
        els.forEach((el) => {
            el.style.display = '';
            el.textContent = 'За смену зафиксировано: ' + count;
            el.classList.add('is-tappable');
        });
    }

    function wait(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // "Load failed" (Safari's generic network-error message) happens
    // intermittently on flaky mobile connections / iOS pausing an
    // in-flight request when the tab backgrounds -- not a code bug.
    // Retrying recovers from exactly that kind of transient failure.
    async function withRetry(attempts, statusPrefix, onStatus, fn) {
        let lastError;
        for (let i = 0; i < attempts; i++) {
            if (i > 0) {
                onStatus(statusPrefix + ' (попытка ' + (i + 1) + ' из ' + attempts + ')...');
                await wait(1500);
            }
            try {
                return await fn();
            } catch (err) {
                lastError = err;
            }
        }
        throw lastError;
    }

    // Re-encodes the photo to a smaller JPEG before upload -- iPhone
    // photos (often several MB of HEIC) were failing/slow on mobile
    // networks. Falls back to the original file if decoding fails.
    async function compressImage(file) {
        try {
            const bitmap = await createImageBitmap(file);
            const maxSide = 1600;
            const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
            const width = Math.round(bitmap.width * scale);
            const height = Math.round(bitmap.height * scale);

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
            bitmap.close();

            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
            if (!blob) return file;

            const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
            return new File([blob], baseName + '.jpg', { type: 'image/jpeg' });
        } catch (err) {
            return file;
        }
    }

    const state = {
        user: null,
        employeeId: null,
        fullName: null,
        accesses: [],
        area: localStorage.getItem(LS_AREA),
        itemType: null,
        category: null,
        itemText: null,
        photoPath: null,
        stickerCode: null,
        spillFlag: false,
        noShkFixationLocked: false,
        pendingScreen: 'screenHome',
        notificationReturnScreen: 'screenHome',
        notifications: [],
        oprrSelectedDay: null,
        oprrSelectedHour: null,
        oprrDayHours: null,
        oprrAnalyticsIncidents: [],
        oprrIncidentDay: null,
        oprrSelectedIncident: null,
        oprrAnalyticsMinutes: 60,
        violations: {
            loading: false,
            error: '',
            periodDays: 7,
            people: [],
            selected: null,
            detailLoading: false,
            detailError: '',
            detailRows: [],
            detailPeriodDays: 7,
            talks: [],
            talkCount30: 0,
            isPinned: false,
            talkDraft: null,
        },
        pinnedEmployees: [],
        separations: {
            loading: false,
            error: '',
            items: [],
            selected: null,
        },
    };

    // Priority when more than one trigger applies to the same item: Шредер
    // > Бытовая химия (Товар льётся) > участок Упаковка. See spec Part A.1.
    function needsStickerFlow() {
        return state.itemType === 'Шредер' || state.area === 'Упаковка' || state.spillFlag;
    }

    function computeNoShkBucket() {
        if (state.itemType === 'Шредер') return 'Шредер';
        if (state.spillFlag) return 'Брак Бытовая химия';
        if (state.area === 'Упаковка') return 'Товар с переупаковки';
        return 'Короб смены';
    }

    function createIntakePhotoPath(extension) {
        const authUid = state.user?.authUid;
        if (!authUid) throw new Error('Сессия сотрудника не найдена. Войдите заново.');
        // Storage RLS accepts only the current authenticated user's folder.
        // The UUID filename keeps a direct public photo URL unguessable.
        return authUid + '/' + Date.now() + '-' + crypto.randomUUID() + '.' + extension;
    }

    let photoBackTarget = 'screenCategory';
    let qrStream = null;
    let qrAnimFrame = null;
    let qrScanCancelled = false;

    function updateAreaPills() {
        [
            'areaPillEntryText', 'areaPillTypeText', 'areaPillCategoryText', 'areaPillNameText',
            'areaPillPhotoText', 'areaPillStickerText', 'areaPill2ShkText', 'areaPillEmptyText',
            'areaPillStickerSavedText', 'areaPillInstrText', 'areaPillHubText', 'areaPillCloseListText',
            'areaPillCloseText', 'areaPillCloseQrText', 'areaPillHomeText',
        ].forEach((id) => {
            document.getElementById(id).textContent = state.area || '';
        });
    }

    function pad2(n) { return String(n).padStart(2, '0'); }
    function formatDate(d) { return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1); }
    function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

    // Single source of truth for the 8:00/20:00 shift boundary -- both the
    // header label (formatted for display) and the shift_date/shift_type
    // saved on every submission (shift boxes, Task 6-7) come from here so
    // they can never drift apart.
    function computeShift() {
        const now = new Date();
        const hour = now.getHours();
        if (hour >= 8 && hour < 20) {
            return { date: isoDate(now), type: 'Дневная', label: formatDate(now) + ' · Дневная смена' };
        }
        let start, end;
        if (hour >= 20) {
            start = now;
            end = new Date(now);
            end.setDate(end.getDate() + 1);
        } else {
            end = now;
            start = new Date(now);
            start.setDate(start.getDate() - 1);
        }
        return { date: isoDate(start), type: 'Ночная', label: formatDate(start) + '-' + formatDate(end) + ' · Ночная смена' };
    }

    function shiftLabel() {
        return computeShift().label;
    }

    function renderQrInto(containerId, text) {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = '';
        if (typeof QRCode === 'undefined') {
            el.textContent = text;
            return;
        }
        new QRCode(el, { text: text, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
    }

    const AREA_INSTR_CODES = {
        'ХАБ': { mx: 'PLCE1034816435', wct: 'WCT1000100010', destination: 'на Идентификацию' },
        'Упаковка': { mx: 'PLCE1034816436', wct: 'WCT700100010', destination: 'на переупаковку' },
    };
    function areaInstrCodes() {
        return AREA_INSTR_CODES[state.area] || AREA_INSTR_CODES['ХАБ'];
    }

    const INSTRUCTIONS_FULL = [
        { text: () => 'Войдите в ТСД под своим бейджиком.' },
        { text: () => 'Перейдите в модуль «Стол старшего».' },
        { text: () => 'Перейдите в процесс «Стол старшего».' },
        { text: () => 'Отсканируйте МХ Стола руководителя.', qr: () => areaInstrCodes().mx },
        { text: () => 'Отсканируйте тару ПЕРЕУПАКОВКИ, если нужно.', qr: () => areaInstrCodes().wct },
        { text: () => 'Не сканируйте тару сортировки, нажмите «Пропустить».' },
        { text: () => 'Далее в интерфейсе нажмите «Нет стикера», затем «Нет баркода», затем «Нет акциза».' },
        { text: () => 'Далее необходимо отсканировать приклеенный ранее на вещь стикер.' },
        { text: () => 'Отсканируйте тару ПЕРЕУПАКОВКИ.', qr: () => areaInstrCodes().wct },
        { text: () => 'Отнесите товар ' + areaInstrCodes().destination + '.' },
    ];

    const INSTRUCTIONS_SHORT = [
        { text: () => 'Отсканируйте МХ Стола руководителя.', qr: () => areaInstrCodes().mx },
        { text: () => 'Отсканируйте тару ПЕРЕУПАКОВКИ, если нужно.', qr: () => areaInstrCodes().wct },
        { text: () => 'Отсканируйте приклеенный ранее на вещь стикер.' },
        { text: () => 'Отсканируйте тару ПЕРЕУПАКОВКИ и передайте товар ' + areaInstrCodes().destination + '.', qr: () => areaInstrCodes().wct },
    ];

    function renderInstrSlide() {
        const steps = state.instrSequence;
        const i = state.instrIndex;
        const step = steps[i];
        document.getElementById('instrStepIndicator').textContent = 'Шаг ' + (i + 1) + ' из ' + steps.length;
        document.getElementById('instrStepText').textContent = step.text();
        const qrSlot = document.getElementById('instrQrSlot');
        qrSlot.innerHTML = '';
        if (step.qr) {
            renderQrInto('instrQrSlot', step.qr());
        }
        document.getElementById('instrNextBtn').textContent = (i === steps.length - 1) ? 'Завершить' : 'Далее';
    }

    function startInstructions(sequence) {
        state.instrSequence = sequence;
        state.instrIndex = 0;
        renderInstrSlide();
        showScreen('screenInstrSlide');
    }

    document.getElementById('instrFullBtn').addEventListener('click', () => startInstructions(INSTRUCTIONS_FULL));
    document.getElementById('instrSkipBtn').addEventListener('click', () => startInstructions(INSTRUCTIONS_SHORT));

    document.getElementById('instrNextBtn').addEventListener('click', () => {
        const steps = state.instrSequence;
        if (state.instrIndex === steps.length - 1) {
            state.itemType = null;
            state.category = null;
            state.itemText = null;
            state.photoPath = null;
            state.stickerCode = null;
            state.spillFlag = false;
            showScreen('screenEntryType');
            return;
        }
        state.instrIndex += 1;
        renderInstrSlide();
    });

    document.getElementById('backToInstrPrevBtn').addEventListener('click', () => {
        if (state.instrIndex === 0) {
            showScreen('screenStickerSaved');
        } else {
            state.instrIndex -= 1;
            renderInstrSlide();
        }
    });

    document.getElementById('hubBackBtn').addEventListener('click', () => {
        state.itemType = null;
        state.category = null;
        state.itemText = null;
        state.photoPath = null;
        state.stickerCode = null;
        state.spillFlag = false;
        showScreen('screenEntryType');
    });

    function updateShiftHeaders() {
        const label = shiftLabel();
        [
            'shiftHeaderEntry', 'shiftHeaderType', 'shiftHeaderCategory',
            'shiftHeaderName', 'shiftHeaderPhoto', 'shiftHeaderSticker',
            'shiftHeader2Shk', 'shiftHeaderEmpty',
            'shiftHeaderStickerSaved', 'shiftHeaderInstr', 'shiftHeaderHub', 'shiftHeaderCloseList',
            'shiftHeaderClose', 'shiftHeaderCloseQr', 'shiftHeaderHome',
        ].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.textContent = label;
        });
    }

    function greetingName(fullName) {
        const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
        return parts[1] || parts[0] || '';
    }

    function updateHomeGreeting() {
        const el = document.getElementById('homeGreeting');
        if (!el) return;
        const name = greetingName(state.fullName);
        el.textContent = name ? 'Привет, ' + name : 'Привет!';
    }

    const devices = document.getElementById('devicesDialog');
    const deviceButton = document.getElementById('deviceButton');
    const serverSwitch = document.getElementById('serverSwitch');
    const serverSetting = document.getElementById('serverSetting');
    const allowedDevices = () => hasMobileFeatureAccess('mobile_server_auth');
    let cursor = null, deviceGeneration = 0;
    const probes = new Map();
    function probeControl(server,row) {
        const button=document.createElement('button');
        button.type='button';
        button.className='deviceAction';
        const pending=probes.get(row.id);
        let note='';
        if(pending) {
            if(pending.id && row.probe===pending.id && row.response) {
                note='ПК ответил · '+new Date(row.response).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК';
                probes.delete(row.id);
            } else if(Date.now()>pending.until) {
                note='За 2 минуты ПК не ответил';
                probes.delete(row.id);
            }
            if(note) pending.result=note;
        }
        button.disabled=probes.has(row.id);
        button.textContent=button.disabled?'Жду новый сигнал ПК…':'Проверить соединение';
        button.onclick=async()=>{
            if(!allowedDevices() || probes.has(row.id)) return;
            button.disabled=true;
            button.textContent='Жду новый сигнал ПК…';
            const check={until:Date.now()+120000};
            probes.set(row.id,check);
            const {data,error}=await supabaseClient.rpc('report_probe',{target:row.id});
            if(error || !data) {
                probes.delete(row.id);
                alert('Не удалось запросить проверку. Проверьте соединение телефона.');
            } else check.id=data;
            if(devices.open) void deviceData(null,false,true);
        };
        server.append(button);
        if(note) server.append(note);
    }
    setInterval(()=>{if(devices.open && probes.size && !document.hidden) void deviceData(null,false,true);},6000);
    function deviceAccess() {
        deviceButton.hidden = serverSetting.hidden = !allowedDevices();
        if (deviceButton.hidden && devices.open) devices.close();
    }
    function deviceTime(value) {
        return value ? new Date(value).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}) : '—';
    }
    async function deviceData(enabled=null, more=false, auto=false) {
        if (!allowedDevices()) return;
        const gen=++deviceGeneration;
        const {data,error}=await supabaseClient.rpc('report_devices',{p_enabled:enabled,p_before:more?cursor:null});
        if(gen!==deviceGeneration || !allowedDevices()) return;
        const info=document.getElementById('deviceInfo');
        if(error || !data) {
            info.textContent='Не удалось обновить устройства';
            document.getElementById('srvStatus').textContent='Ошибка проверки доступа';
            return;
        }
        serverSwitch.setAttribute('aria-checked',String(data.enabled));
        serverSwitch.firstElementChild.textContent=data.enabled?'Вкл':'Выкл';
        document.getElementById('srvStatus').textContent='Питание, связь и ошибки выгрузок · все подключённые устройства';
        if(!devices.open) return;
        function card(root,title,lines,kind='') {
            const item=document.createElement('article');
            item.className='deviceItem '+kind;
            const name=document.createElement('strong');
            name.textContent=title;
            item.append(name);
            for(const line of lines) {
                const p=document.createElement('div');
                p.textContent=line;
                item.append(p);
            }
            root.append(item);
            return item;
        }
        function action(panel,id,operation,title,question) {
            const btn=document.createElement('button');
            btn.className='deviceAction '+operation;
            btn.textContent=title;
            btn.onclick=async()=>{
                if(!allowedDevices() || !confirm(question)) return;
                btn.disabled=true;
                const result=await supabaseClient.rpc('report_command',{target:id,operation});
                if(result.error || !result.data) {
                    alert(result.error?'Ошибка отправки команды':operation==='logout'?'Сессия уже завершена':'Сервер недоступен или команда уже отправлена');
                }
                await deviceData();
            };
            panel.append(btn);
        }
        if(!more) {
            const {data:latest}=await supabaseClient.rpc('report_latest');
            if(!devices.open || gen!==deviceGeneration || !allowedDevices()) return;
            info.replaceChildren();
            if(!data.servers?.length) card(info,'Reports Edge',['Нет подключённых серверов']);
            for(const row of data.servers||[]) {
                const s=row.stats, off=row.offline;
                const power=({0:'от батареи',1:'от сети'})[s.ac]||'нет датчика';
                const server=card(info,row.name+' · '+(off?'Нет связи':row.late?'Сигнал задерживается':'На связи'),[
                    'Сигнал '+deviceTime(row.seen)+' МСК',
                    off||row.late?'Текущее питание и сеть неизвестны':'Питание: '+power+' · Интернет доступен',
                    'Замер: '+(s.speed?s.speed+' Мбит/с':'—')+' · '+deviceTime(s.measured),
                    'Парсер: '+(off?'неизвестно':(!s.checked || Date.now()-Date.parse(s.checked)>12*60000?'нет свежих проверок':s.state))+' · '+deviceTime(s.checked),
                    'Последняя выгрузка: '+deviceTime(s.upload),
                    ...(s.slot?['Час отчёта: '+deviceTime(s.slot)]:[])
                ],off?'bad':'good');
                const update=s.updater===1 && latest && latest.localeCompare(s.version,'en',{numeric:true})>0;
                const version=document.createElement('div');
                version.textContent='Reports Edge '+(s.version||'—')+(s.updater!==1?' · Установите 2.11 на ПК':!latest?' · Нет данных о версиях':update?' · Доступна '+latest:' · Актуальная версия');
                server.append(version);
                probeControl(server,row);
                if(update && !off && !(row.command?.action==='update' && ['queued','running','sent'].includes(row.command.status))) {
                    action(server,row.id,'update','Обновить до '+latest,'Установить подписанное обновление Reports Edge на '+row.name+'? Новая версия запустится при следующей проверке.');
                }
                const cmd=row.command;
                if(cmd) {
                    const status=document.createElement('div');
                    const labels={queued:'в очереди',sent:'ожидает запуска',running:'выполняется',failed:'ошибка, проверьте журнал',done:'выполнено',expired:'нет подтверждения'};
                    status.textContent=(cmd.action==='update'?'Обновление':cmd.action==='restart'?'Перезапуск':'Догрузка')+' · '+deviceTime(cmd.created)+' · '+labels[cmd.status];
                    server.append(status);
                }
                if(s.control!==1) server.append('Обновите Reports Edge до 2.9');
                else if(!off) {
                    action(server,row.id,'restart','Перезапустить парсер','Остановить текущую задачу выгрузки на '+row.name+' и запустить заново?');
                    action(server,row.id,'backfill','Догрузить за 24 часа','Проверить и загрузить пропущенные часы на '+row.name+'?');
                }
            }
            const screens=data.screens||[];
            const title=document.createElement('h3');
            title.textContent='Мои дисплеи · '+screens.length;
            info.append(title);
            for(const d of screens) {
                const name='ТВ '+d.name.toUpperCase();
                const tv=card(info,name,['Последний сигнал · '+deviceTime(d.seen),'Доступ до '+deviceTime(d.expires)]);
                action(tv,d.id,'logout','Завершить сеанс','Завершить доступ '+name+'? Для входа потребуется новый QR.');
            }
        }
        if(auto && document.getElementById('deviceHistory').children.length>50) return;
        const history=document.getElementById('deviceHistory');
        if(!more) history.replaceChildren();
        const errors=data.errors||[];
        for(const e of errors) card(history,e.label+' · '+deviceTime(e.happened),[e.message],'bad');
        if(!history.children.length) history.textContent='Ошибок пока нет';
        cursor=errors.at(-1)?.seq;
        document.getElementById('deviceMore').hidden=errors.length<50;
    }
    deviceButton.onclick=()=>{
        if(!allowedDevices() || devices.open) return;
        devices.showModal();
        void deviceData();
    };
    devices.onclose=()=>{
        probes.clear();
        document.getElementById('deviceInfo').replaceChildren();
        document.getElementById('deviceHistory').replaceChildren();
    };
    document.getElementById('deviceMore').onclick=()=>deviceData(null,true);
    serverSwitch.onclick=async()=>{
        const enable=serverSwitch.getAttribute('aria-checked')!=='true';
        serverSwitch.disabled=true;
        try {
            if(enable) {
                if(!pushSupported()) throw Error();
                await subscribePushDevice(await Notification.requestPermission());
            }
            await deviceData(enable);
        } catch {document.getElementById('srvStatus').textContent='Проверьте разрешение на уведомления и запуск с главного экрана.';}
        finally {serverSwitch.disabled=false;}
    };
    setInterval(()=>{ if(devices.open && !document.hidden) void deviceData(null,false,true); },30000);
    window.addEventListener('hashchange',()=>{if(location.hash==='#devices' && allowedDevices()) deviceButton.click();});
    async function reportAlert() {
        const node = document.getElementById("reportsAlert");
        if (!state.user || !hasMobileFeatureAccess("mobile_server_auth")) {
            node.hidden = true;
            return;
        }
        const {data,error} = await supabaseClient.rpc("reports_pending");
        node.hidden = !data || !!error || !hasMobileFeatureAccess("mobile_server_auth");
        if (!node.hidden) node.textContent = "Авторизация сервера · " + notificationDate(data) +
            " — проверьте вход WB на сервере. Откройте Reports Edge и выберите пункт 1.";
    }
    setInterval(() => { if (!document.hidden) void reportAlert(); },60000);
    function updateProfileScreen() {
        deviceAccess();
        if (location.hash==='#devices' && allowedDevices()) {
            history.replaceState(null,'',location.pathname);
            deviceButton.click();
        }
        void reportAlert();
        document.getElementById('hubScan').hidden = !hasMobileAppAccess();
        const name = document.getElementById('profileName');
        const id = document.getElementById('profileId');
        const area = document.getElementById('profileArea');
        if (name) name.textContent = state.fullName || 'Сотрудник';
        if (id) id.textContent = state.employeeId ? 'ID ' + state.employeeId : 'ID —';
        if (area) area.textContent = state.area ? 'Участок: ' + state.area : 'Участок не выбран';
    }

    function pushSupported() {
        return 'serviceWorker' in navigator
            && 'PushManager' in window
            && 'Notification' in window;
    }

    function setPushStatus(message, isError) {
        const target = document.getElementById('pushStatus');
        if (!target) return;
        target.textContent = message || '';
        target.className = isError ? 'home-push-status is-error' : 'home-push-status';
    }

    function updatePushButton(status) {
        const button = document.getElementById('pushSetupBtn');
        const title = document.getElementById('pushSetupTitle');
        const note = document.getElementById('pushSetupNote');
        if (!button || !title || !note) return;
        if (!pushSupported()) {
            button.disabled = true;
            title.textContent = 'Уведомления не поддерживаются';
            note.textContent = 'Откройте приложение в современном браузере.';
            return;
        }
        if (status === 'subscribed') {
            title.textContent = 'Проверить уведомления';
            note.textContent = 'Уведомления включены на этом устройстве.';
        } else if (Notification.permission === 'denied') {
            button.disabled = true;
            title.textContent = 'Уведомления заблокированы';
            note.textContent = 'Разрешите их в настройках браузера.';
        } else {
            title.textContent = 'Включить уведомления';
            note.textContent = 'После подключения сразу пришлём тест.';
        }
    }

    function base64UrlToUint8Array(value) {
        const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
        const raw = atob(padded);
        return Uint8Array.from(raw, (character) => character.charCodeAt(0));
    }

    async function pushRegistration() {
        const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
        return navigator.serviceWorker.ready || registration;
    }

    async function refreshPushState() {
        if (!state.user || !pushSupported()) {
            updatePushButton();
            return null;
        }
        try {
            const registration = await pushRegistration();
            const subscription = await registration.pushManager.getSubscription();
            updatePushButton(subscription ? 'subscribed' : 'idle');
            return subscription;
        } catch (error) {
            console.warn('push registration check failed:', error);
            updatePushButton();
            return null;
        }
    }

    async function callPushEndpoint(action, subscription) {
        const { data, error } = await supabaseClient.functions.invoke('mobile-web-push', {
            body: { action, ...(subscription ? { subscription } : {}) },
        });
        if (error) throw error;
        if (!data?.ok) throw new Error(data?.error || 'Не удалось выполнить запрос.');
        return data;
    }

    async function subscribePushDevice(permission) {
        if (permission !== 'granted') throw new Error('Разрешение на уведомления не получено.');
        const registration = await pushRegistration();
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: base64UrlToUint8Array(WEB_PUSH_VAPID_PUBLIC_KEY),
            });
        }
        await callPushEndpoint('subscribe', subscription.toJSON());
        updatePushButton('subscribed');
    }

    async function enableOrTestPush() {
        const button = document.getElementById('pushSetupBtn');
        if (!state.user || !pushSupported() || !button) return;
        button.disabled = true;
        setPushStatus('Подключаю уведомления…');
        try {
            let permission = Notification.permission;
            if (permission === 'default') permission = await Notification.requestPermission();
            await subscribePushDevice(permission);
            await callPushEndpoint('test');
            updatePushButton('subscribed');
            setPushStatus('Тестовое уведомление отправлено на это устройство.');
        } catch (error) {
            console.warn('push setup failed:', error);
            setPushStatus(error?.message || 'Не удалось включить уведомления.', true);
            updatePushButton();
        } finally {
            button.disabled = false;
        }
    }

    function renderOprrNotificationToggle(enabled) {
        document.getElementById('oprrNotificationToggle').setAttribute('aria-checked', String(enabled));
        document.getElementById('oprrNotificationState').textContent = enabled ? 'Вкл' : 'Выкл';
    }

    async function loadOprrNotificationPreference() {
        const setting = document.getElementById('oprrNotificationSetting');
        setting.hidden = !hasMobileFeatureAccess(MOBILE_OPRR_ACCESS);
        if (setting.hidden) return;
        const authUid = state.user?.authUid;
        const toggle = document.getElementById('oprrNotificationToggle');
        const status = document.getElementById('oprrNotificationStatus');
        toggle.disabled = true;
        renderOprrNotificationToggle(false);
        status.textContent = 'Загрузка…';
        const { data, error } = await supabaseClient.from('wms_oprr_incident_preferences')
            .select('auth_uid').eq('auth_uid', authUid).maybeSingle();
        if (state.user?.authUid !== authUid) return;
        renderOprrNotificationToggle(Boolean(data));
        status.textContent = error ? 'Не удалось загрузить настройку. Откройте экран ещё раз.' : '';
        toggle.disabled = Boolean(error);
    }

    async function toggleOprrIncidentNotifications() {
        const toggle = document.getElementById('oprrNotificationToggle');
        if (toggle.disabled || !hasMobileFeatureAccess(MOBILE_OPRR_ACCESS)) return;
        const enabled = toggle.getAttribute('aria-checked') !== 'true';
        const authUid = state.user?.authUid;
        const status = document.getElementById('oprrNotificationStatus');
        // Request system permission directly in the switch's click handler.
        const permission = enabled && pushSupported() && Notification.permission === 'default'
            ? Notification.requestPermission().catch(() => 'denied') : null;
        toggle.disabled = true;
        status.textContent = 'Сохраняем настройку…';
        const { error } = await supabaseClient.rpc('wms_set_oprr_incident_preference', { p_enabled: enabled });
        if (state.user?.authUid !== authUid) return;
        if (error) {
            status.textContent = 'Не удалось сохранить настройку.';
            toggle.disabled = false;
            return;
        }
        renderOprrNotificationToggle(enabled);
        if (enabled) {
            try {
                if (!pushSupported()) throw new Error('Push не поддерживается.');
                const devicePermission = permission ? await permission : Notification.permission;
                if (state.user?.authUid !== authUid) return;
                await subscribePushDevice(devicePermission);
                if (state.user?.authUid !== authUid) return;
                status.textContent = 'Push на этом устройстве подключён.';
            } catch (error) {
                if (state.user?.authUid !== authUid) return;
                console.warn('OPRR push setup failed:', error);
                status.textContent = 'Оповещения будут в колокольчике. Для push разрешите уведомления на устройстве.';
            }
        } else {
            status.textContent = '';
        }
        if (state.user?.authUid === authUid) toggle.disabled = false;
    }

    function normalizeAccesses(accesses) {
        if (Array.isArray(accesses)) {
            return accesses.map((access) => String(access || '').trim()).filter(Boolean);
        }
        return String(accesses || '')
            .split(',')
            .map((access) => access.trim())
            .filter(Boolean);
    }

    function hasMobileAppAccess() {
        return state.accesses.includes(MOBILE_APP_ACCESS);
    }

    function hasMobileFeatureAccess(access) {
        return hasMobileAppAccess() && state.accesses.includes(access);
    }

    function screenAccessAllowed(screenId) {
        const requiredAccess = MOBILE_SCREEN_ACCESS[screenId];
        if (Array.isArray(requiredAccess)) return requiredAccess.some(hasMobileFeatureAccess);
        return !requiredAccess || hasMobileFeatureAccess(requiredAccess);
    }

    function applyProfile(profile) {
        const mobileUser = {
            id: String(profile.id || '').trim(),
            fio: String(profile.fio || profile.name || '').trim(),
            accesses: normalizeAccesses(profile.accesses),
            authUid: String(profile.auth_uid || '').trim(),
        };
        state.user = mobileUser;
        state.employeeId = mobileUser.id;
        state.fullName = mobileUser.fio;
        state.accesses = mobileUser.accesses;
        localStorage.setItem(LS_MOBILE_USER, JSON.stringify(mobileUser));
        if (!tabletTaskBoard) {
            void refreshPushState();
            void loadPinnedEmployees();
            void loadNotifications();
        }
    }

    function clearProfile() {
        devices.close();
        taskBoard.reset();
        boardSchedules.reset();
        localStorage.removeItem(LS_MOBILE_USER);
        localStorage.removeItem(LS_AREA);
        // Remove the pre-auth identity cache too, so an older installation
        // cannot accidentally display the previous employee after upgrade.
        localStorage.removeItem('wmsplus_intake_employee_id');
        localStorage.removeItem('wmsplus_intake_full_name');
        state.user = null;
        state.employeeId = null;
        state.fullName = null;
        state.accesses = [];
        state.area = null;
        state.noShkFixationLocked = false;
        state.pinnedEmployees = [];
        state.notifications = [];
        state.oprrSelectedDay = null;
        state.oprrSelectedHour = null;
        state.oprrDayHours = null;
        state.oprrAnalyticsIncidents = [];
        state.oprrIncidentDay = null;
        state.oprrSelectedIncident = null;
        state.oprrAnalyticsMinutes = 60;
        state.separations = { loading: false, error: '', items: [], selected: null };
    }

    function applyRoleAccess() {
        const problemItem = document.getElementById('openProblemItemBtn');
        const passes = document.getElementById('openPassesBtn');
        const inventory = document.getElementById('openInventoryBtn');
        const separations = document.getElementById('openSeparationsBtn');
        const violationsTab = document.querySelector('[data-mobile-tab="violations"]');
        if (problemItem) problemItem.hidden = !hasMobileFeatureAccess(MOBILE_PROBLEM_ITEM_ACCESS);
        if (passes) passes.hidden = !hasMobileFeatureAccess(MOBILE_PASSES_ACCESS);
        if (inventory) inventory.hidden = !hasMobileFeatureAccess(MOBILE_INVENTORY_ACCESS);
        if (separations) separations.hidden = !hasMobileFeatureAccess(MOBILE_SEPARATIONS_ACCESS);
        document.getElementById('openOprrBtn').hidden = !hasMobileFeatureAccess(MOBILE_OPRR_ACCESS);
        if (violationsTab) violationsTab.hidden = !hasMobileFeatureAccess(MOBILE_VIOLATIONS_ACCESS);
        document.querySelector('[data-mobile-tab="tasks"]').hidden = !screenAccessAllowed('screenTasks');
        document.getElementById('openTaskComposeBtn').hidden = !hasMobileFeatureAccess(MOBILE_TASKS_ACCESS);
        document.getElementById('openTaskSchedulesBtn').hidden = !hasMobileFeatureAccess(MOBILE_TASK_BOARD_ACCESS);
        const activeScreen = screens.find((screen) => screen.classList.contains('is-active'))?.id || 'screenHome';
        updateBottomNavigation(activeScreen);
    }

    async function loadProfileForSession(session) {
        const { data, error } = await supabaseClient
            .from('users')
            .select('id,fio,accesses,auth_uid')
            .eq('auth_uid', session.user.id)
            .maybeSingle();
        if (error) throw error;
        if (!data || !String(data.id || '').trim()) {
            throw new Error('Профиль сотрудника не найден');
        }
        applyProfile(data);
        applyRoleAccess();
    }

    function setAuthMessage(message, isError) {
        const target = document.getElementById('authMsg');
        target.textContent = message || '';
        target.className = isError ? 'msg is-error' : 'msg';
    }

    async function showAuthenticatedStart() {
        if (!state.user) {
            showScreen('screenAuth');
            return;
        }
        if (tabletTaskBoard) {
            openProtectedScreen('screenTaskBoard');
            return;
        }
        if (!hasMobileAppAccess()) {
            showScreen('screenMobileAccessDenied');
            return;
        }
        if (!state.area) {
            showScreen('screenArea');
            return;
        }
        openProtectedScreen(state.pendingScreen || 'screenHome');
    }

    async function submitAuth() {
        const idInput = document.getElementById('authIdInput');
        const passwordInput = document.getElementById('authPasswordInput');
        const submit = document.getElementById('authSubmitBtn');
        const id = idInput.value.trim();
        const password = passwordInput.value;
        if (!/^\d+$/.test(id) || !password) {
            setAuthMessage('Введите ID цифрами и пароль.', true);
            return;
        }
        submit.disabled = true;
        setAuthMessage('Проверяю доступ…');
        try {
            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email: id + '@wms.internal',
                password,
            });
            if (error || !data?.session) throw new Error('Неверный ID или пароль');
            await loadProfileForSession(data.session);
            passwordInput.value = '';
            setAuthMessage('');
            await showAuthenticatedStart();
        } catch (error) {
            await supabaseClient.auth.signOut();
            clearProfile();
            setAuthMessage(error?.message === 'Неверный ID или пароль'
                ? error.message
                : 'Не удалось загрузить профиль. Обратитесь к старшему смены.', true);
        } finally {
            submit.disabled = false;
        }
    }

    async function signOut(options) {
        await supabaseClient.auth.signOut(options);
        clearProfile();
        document.getElementById('authPasswordInput').value = '';
        setAuthMessage('');
        showScreen('screenAuth');
    }

    function setChangePasswordMessage(message, isError) {
        const target = document.getElementById('changePasswordMsg');
        target.textContent = message || '';
        target.className = isError ? 'msg is-error' : 'msg';
    }

    function clearChangePasswordForm() {
        ['currentPasswordInput', 'newPasswordInput', 'newPasswordConfirmInput'].forEach((id) => {
            const input = document.getElementById(id);
            if (input) input.value = '';
        });
        setChangePasswordMessage('');
    }

    async function changePassword() {
        const currentInput = document.getElementById('currentPasswordInput');
        const nextInput = document.getElementById('newPasswordInput');
        const confirmInput = document.getElementById('newPasswordConfirmInput');
        const submit = document.getElementById('changePasswordBtn');
        const currentPassword = currentInput.value;
        const nextPassword = nextInput.value;
        const confirmation = confirmInput.value;

        if (!currentPassword || !nextPassword || !confirmation) {
            setChangePasswordMessage('Заполните все поля.', true);
            return;
        }
        if (nextPassword.length < 8) {
            setChangePasswordMessage('Новый пароль должен содержать не менее 8 символов.', true);
            return;
        }
        if (nextPassword !== confirmation) {
            setChangePasswordMessage('Новый пароль и его повтор не совпадают.', true);
            return;
        }

        submit.disabled = true;
        setChangePasswordMessage('Проверяю текущий пароль…');
        try {
            // A live session alone is not enough on a shared warehouse device:
            // require the current password before changing the account secret.
            const { error: verificationError } = await supabaseClient.auth.signInWithPassword({
                email: String(state.employeeId) + '@wms.internal',
                password: currentPassword,
            });
            if (verificationError) throw new Error('Текущий пароль указан неверно.');

            setChangePasswordMessage('Сохраняю новый пароль…');
            const { error } = await supabaseClient.auth.updateUser({ password: nextPassword });
            if (error) throw error;
            clearChangePasswordForm();
            setChangePasswordMessage('Пароль успешно изменён.');
        } catch (error) {
            const message = error?.message === 'Текущий пароль указан неверно.'
                ? error.message
                : 'Не удалось изменить пароль. Попробуйте ещё раз.';
            setChangePasswordMessage(message, true);
        } finally {
            submit.disabled = false;
        }
    }

    function openProtectedScreen(screenId) {
        state.pendingScreen = screenId || 'screenHome';
        if (!state.user || !state.employeeId || !state.fullName) {
            showScreen('screenAuth');
        } else if (!hasMobileAppAccess()) {
            showScreen('screenMobileAccessDenied');
        } else if (!screenAccessAllowed(state.pendingScreen)) {
            if (state.pendingScreen === 'screenTaskBoard') {
                showScreen('screenMobileAccessDenied');
                return;
            }
            // Deep links and stale browser history must not open a feature
            // after its mobile permission was revoked in SCUD.
            state.pendingScreen = 'screenHome';
            showScreen('screenHome');
        } else if (state.pendingScreen === 'screenTaskBoard') {
            showScreen('screenTaskBoard');
        } else if (!state.area) {
            showScreen('screenArea');
        } else {
            updateAreaPills();
            updateShiftHeaders();
            updateHomeGreeting();
            updateProfileScreen();
            showScreen(state.pendingScreen);
            if (state.pendingScreen === 'screenInventory') startInventoryModule();
            if (state.pendingScreen === 'screenViolations') void loadWeeklyViolators(true);
            if (['screenSeparations', 'screenSeparationDetail'].includes(state.pendingScreen)) void loadSeparationRequests(true);
            if (state.pendingScreen === 'screenNotificationInbox') void loadNotifications();
            if (state.pendingScreen === 'screenNotifications') { void loadOprrNotificationPreference(); void deviceData(); }
            if (state.pendingScreen === 'screenOprrMovement') void loadOprrMovement();
            if (state.pendingScreen === 'screenOprrAnalytics') void loadOprrAnalytics();
            if (state.pendingScreen === 'screenOprrIncidentDay') renderOprrIncidentDay();
            if (state.pendingScreen === 'screenOprrIncident') void loadOprrIncidentVehicles();
            if (state.pendingScreen === 'screenOprrDay') renderOprrDay();
            if (state.pendingScreen === 'screenOprrHours') renderOprrHours();
            if (state.pendingScreen === 'screenOprrHour') renderOprrHour();
            if (state.pendingScreen === 'screenOprrYard') void loadOprrYard();
        }
    }

    function goToStart() {
        openProtectedScreen('screenEntryType');
    }

    function startInventoryModule() {
        if (window.WmsInventoryModule) {
            window.WmsInventoryModule.open({
                supabaseClient,
                user: { id: state.employeeId, name: state.fullName },
                onExit: openHome,
            });
        }
    }

    function openInventory() {
        if (!hasMobileFeatureAccess(MOBILE_INVENTORY_ACCESS)) {
            openProtectedScreen('screenHome');
            return;
        }
        openProtectedScreen('screenInventory');
    }

    // All top-level services live in the same document. Switching one of
    // them only swaps the active app screen, so there is no browser reload,
    // visible URL jump, or separate HTML page to maintain.
    function openHome() {
        stopQrScan();
        stopCloseQrScan();
        openProtectedScreen('screenHome');
    }

    document.getElementById('openProblemItemBtn').addEventListener('click', goToStart);
    document.getElementById('openPassesBtn').addEventListener('click', () => openProtectedScreen('screenPasses'));
    document.getElementById('openInventoryBtn').addEventListener('click', openInventory);
    document.getElementById('openSeparationsBtn').addEventListener('click', () => openProtectedScreen('screenSeparations'));
    document.getElementById('openOprrBtn').addEventListener('click', () => openProtectedScreen('screenOprr'));
    document.getElementById('openOprrAnalyticsBtn').addEventListener('click', () => openProtectedScreen('screenOprrAnalytics'));
    document.getElementById('backFromOprrAnalyticsBtn').addEventListener('click', () => openProtectedScreen('screenOprr'));
    document.getElementById('backFromOprrIncidentDayBtn').addEventListener('click', () => openProtectedScreen('screenOprrAnalytics'));
    document.getElementById('backFromOprrIncidentBtn').addEventListener('click', () => openProtectedScreen('screenOprrIncidentDay'));
    document.querySelectorAll('#oprrAnalyticsWindows button').forEach(button => button.addEventListener('click', () => {
        const minutes = Number(button.dataset.windowMinutes);
        if (minutes === state.oprrAnalyticsMinutes) return;
        state.oprrAnalyticsMinutes = minutes;
        void loadOprrAnalytics();
    }));
    document.getElementById('openOprrMovementBtn').addEventListener('click', () => openProtectedScreen('screenOprrMovement'));
    document.getElementById('openOprrYardBtn').addEventListener('click', () => openProtectedScreen('screenOprrYard'));
    document.getElementById('backFromOprrBtn').addEventListener('click', openHome);
    document.getElementById('backFromOprrYardBtn').addEventListener('click', () => openProtectedScreen('screenOprr'));
    document.getElementById('backFromOprrMovementBtn').addEventListener('click', () => openProtectedScreen('screenOprr'));
    document.getElementById('backFromOprrDayBtn').addEventListener('click', () => openProtectedScreen('screenOprrHours'));
    document.getElementById('openOprrDayDetailsBtn').addEventListener('click', () => openProtectedScreen('screenOprrDay'));
    document.getElementById('backFromOprrHoursBtn').addEventListener('click', () => openProtectedScreen('screenOprrMovement'));
    document.getElementById('backFromOprrHourBtn').addEventListener('click', () => openProtectedScreen('screenOprrHours'));
    document.getElementById('backFromInventoryBtn').addEventListener('click', openHome);
    document.getElementById('openSeparationFormBtn').addEventListener('click', openSeparationForm);
    document.getElementById('backFromSeparationFormBtn').addEventListener('click', () => openProtectedScreen('screenSeparations'));
    document.getElementById('backFromSeparationDetailBtn').addEventListener('click', () => openProtectedScreen('screenSeparations'));
    document.getElementById('submitSeparationBtn').addEventListener('click', () => { void submitSeparationRequest(); });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && document.querySelector('#screenSeparations.is-active, #screenSeparationDetail.is-active')) {
            void loadSeparationRequests(true);
        }
        if (isOprrYardVisible()) {
            updateOprrYardDurations();
            void loadOprrYard(true);
        }
    });
    document.getElementById('separationAmountInput').addEventListener('input', (event) => {
        const amount = readSeparationWriteoffAmount(event.currentTarget);
        const tooLow = Number.isFinite(amount) && amount < SEPARATION_WRITEOFF_THRESHOLD;
        if (tooLow) {
            setSeparationFormMessage(SEPARATION_WRITEOFF_WARNING, true);
        } else if (document.getElementById('separationFormMsg').textContent === SEPARATION_WRITEOFF_WARNING) {
            setSeparationFormMessage('');
        }
    });
    document.getElementById('openPinnedEmployeesBtn').addEventListener('click', () => openProtectedScreen('screenPinnedEmployees'));
    document.getElementById('backFromPinnedEmployeesBtn').addEventListener('click', () => openProtectedScreen('screenViolations'));
    document.getElementById('pushSetupBtn').addEventListener('click', () => { void enableOrTestPush(); });
    document.getElementById('oprrNotificationToggle').addEventListener('click', () => { void toggleOprrIncidentNotifications(); });
    document.getElementById('notificationBellBtn').addEventListener('click', () => {
        const activeScreen = screens.find((screen) => screen.classList.contains('is-active'))?.id;
        state.notificationReturnScreen = ['screenHome', 'screenViolations', 'screenProfile'].includes(activeScreen)
            ? activeScreen
            : 'screenHome';
        openProtectedScreen('screenNotificationInbox');
    });
    document.getElementById('backFromNotificationInboxBtn').addEventListener('click', () => {
        openProtectedScreen(state.notificationReturnScreen || 'screenHome');
    });
    document.querySelectorAll('[data-mobile-tab]').forEach((button) => {
        button.addEventListener('click', () => {
            const tab = button.dataset.mobileTab;
            stopQrScan();
            stopCloseQrScan();
            if (tab === 'home') openHome();
            else if (tab === 'violations') openProtectedScreen('screenViolations');
            else if (tab === 'tasks') openProtectedScreen('screenTasks');
            else if (tab === 'profile') openProtectedScreen('screenProfile');
        });
    });

    function renderWeeklyViolators() {
        const list = document.getElementById('violatorsList');
        if (!list) return;

        list.replaceChildren();
        if (state.violations.loading) {
            const loader = document.createElement('div');
            loader.className = 'violators-loading';
            loader.setAttribute('role', 'status');
            loader.setAttribute('aria-label', 'Загружаю нарушения');
            // Mirrors the main dashboard's smooth chart reveal while the
            // mobile list is waiting for a real response.
            loader.innerHTML = [
                '<svg viewBox="0 0 300 132" aria-hidden="true" focusable="false">',
                '<defs><linearGradient id="violatorsLoaderFill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#623CEA" stop-opacity=".28"/><stop offset="1" stop-color="#623CEA" stop-opacity="0"/></linearGradient></defs>',
                '<path class="violators-loader-grid" d="M8 26H292M8 65H292M8 104H292"/>',
                '<path class="violators-loader-area" d="M10 93 C38 80 44 48 74 56 S108 104 137 73 S178 28 208 54 S242 95 290 37 L290 118 L10 118Z"/>',
                '<path class="violators-loader-line" d="M10 93 C38 80 44 48 74 56 S108 104 137 73 S178 28 208 54 S242 95 290 37"/>',
                '<g><circle class="violators-loader-point" cx="10" cy="93" r="4"/><circle class="violators-loader-point" cx="74" cy="56" r="4"/><circle class="violators-loader-point" cx="137" cy="73" r="4"/><circle class="violators-loader-point" cx="208" cy="54" r="4"/><circle class="violators-loader-point" cx="290" cy="37" r="4"/></g>',
                '</svg>',
                '<span class="violators-loading-caption">Загружаем нарушения…</span>',
            ].join('');
            list.appendChild(loader);
            return;
        }
        if (state.violations.error) {
            const message = document.createElement('div');
            message.className = 'violators-empty';
            message.textContent = state.violations.error;
            list.appendChild(message);
            return;
        }

        if (!state.violations.people.length) {
            const message = document.createElement('div');
            message.className = 'violators-empty';
            message.textContent = 'За последние 7 дней нет сотрудников с 3 и более нарушениями.';
            list.appendChild(message);
            return;
        }
        state.violations.people.forEach((person, index) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'violator-row' + (person.isRepeatOffender ? ' is-repeat' : '');
            const rank = document.createElement('span');
            rank.className = 'violator-rank';
            rank.textContent = String(index + 1) + '.';
            const personWrap = document.createElement('span');
            personWrap.className = 'violator-person';
            const name = document.createElement('span');
            name.className = 'violator-name';
            name.textContent = person.fullName;
            const id = document.createElement('span');
            id.className = 'violator-id';
            id.textContent = 'ID ' + person.employeeId;
            personWrap.append(name, id);
            const count = document.createElement('span');
            count.className = 'violator-count';
            count.textContent = (person.isRepeatOffender ? '🔥 ' : '') + person.count;
            row.append(rank, personWrap, count);
            row.style.animationDelay = Math.min(index, 7) * 45 + 'ms';
            row.addEventListener('click', () => { void openEmployeeViolations(person); });
            list.appendChild(row);
        });
    }

    async function loadWeeklyViolators(force) {
        if (state.violations.loading || (!force && state.violations.people.length)) {
            renderWeeklyViolators();
            return;
        }
        state.violations.loading = true;
        state.violations.error = '';
        renderWeeklyViolators();
        try {
            const { data, error } = await supabaseClient.rpc('mobile_violators', {
                p_period_days: state.violations.periodDays,
            });
            if (error) throw error;
            state.violations.people = (data || [])
                .map((person) => ({
                    employeeId: String(person.employee_id || '').trim(),
                    fullName: String(person.full_name || '').trim(),
                    count: Number(person.violation_count) || 0,
                    totalTaskPrice: Number(person.total_task_price) || 0,
                    talkCount30: Number(person.talk_count_30) || 0,
                    isRepeatOffender: Boolean(person.is_repeat_offender),
                }))
                .filter((person) => person.employeeId)
                .map((person) => ({ ...person, fullName: person.fullName || 'ID ' + person.employeeId }));
        } catch (error) {
            state.violations.error = 'Не удалось загрузить список. Попробуйте ещё раз.';
            console.warn('weekly violators load failed:', error);
        } finally {
            state.violations.loading = false;
            renderWeeklyViolators();
        }
    }

    document.querySelectorAll('[data-violations-period]').forEach((button) => {
        button.addEventListener('click', () => {
            const periodDays = Number(button.dataset.violationsPeriod);
            if (periodDays === state.violations.periodDays) return;
            state.violations.periodDays = periodDays;
            document.querySelectorAll('[data-violations-period]').forEach((item) => {
                item.classList.toggle('is-active', Number(item.dataset.violationsPeriod) === periodDays);
            });
            void loadWeeklyViolators(true);
        });
    });

    function formatRoubles(value) {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency', currency: 'RUB', maximumFractionDigits: 2,
        }).format(Number(value) || 0);
    }

    function formatViolationDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '—';
        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(date);
    }

    function compactEmployeeName(fullName) {
        const normalized = String(fullName || '').trim().replace(/\s+/g, ' ');
        if (normalized.length <= 27) return normalized || 'Сотрудник';
        const parts = normalized.split(' ');
        if (parts.length < 2) return normalized;
        return parts[0] + ' ' + parts.slice(1).map((part) => part ? part[0] + '.' : '').join(' ');
    }

    function detailViolationType(item) {
        const type = String(item?.violation_type || '').trim();
        const comment = String(item?.comment || '').trim();
        return type.toLocaleLowerCase('ru-RU') === 'другое' && comment ? comment : (type || '—');
    }

    function violationShks(value) {
        return String(value || '')
            .split(/[,;\n]+/)
            .map((item) => item.trim())
            .filter(Boolean);
    }

    function compactViolationShks(item) {
        if (item?.displayShk) return item.displayShk;
        const shks = violationShks(item?.shk);
        return shks.length ? shks.join(', ') : '—';
    }

    async function addCompactShkLabels(rows) {
        const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        const longRows = rows.filter((row) => violationShks(row.shk).length > 3);
        const taskIds = [...new Set(longRows.map((row) => String(row.task_id || '').trim()).filter((id) => UUID_RE.test(id)))];
        const pricesByTask = new Map();
        if (taskIds.length) {
            const { data, error } = await supabaseClient
                .from('wms_task_items')
                .select('task_id,shk,price')
                .in('task_id', taskIds);
            if (error) {
                // A compact fallback is still preferable to an unreadable,
                // long line if a historic task has already been archived.
                console.warn('task item prices load failed:', error);
            } else {
                (data || []).forEach((taskItem) => {
                    const taskId = String(taskItem.task_id || '');
                    const shk = String(taskItem.shk || '').trim();
                    if (!taskId || !shk) return;
                    if (!pricesByTask.has(taskId)) pricesByTask.set(taskId, new Map());
                    pricesByTask.get(taskId).set(shk, Number(taskItem.price) || 0);
                });
            }
        }
        rows.forEach((row) => {
            const shks = violationShks(row.shk);
            if (shks.length <= 3) {
                row.displayShk = shks.length ? shks.join(', ') : '—';
                return;
            }
            const priceByShk = pricesByTask.get(String(row.task_id || '').trim()) || new Map();
            const topThree = shks
                .map((shk, index) => ({ shk, index, price: Number(priceByShk.get(shk)) || 0 }))
                .sort((left, right) => right.price - left.price || left.index - right.index)
                .slice(0, 3)
                .map((item) => item.shk);
            row.displayShk = topThree.join(', ') + ' +' + (shks.length - topThree.length) + ' ШК';
        });
        return rows;
    }

    function latestTalkCutoff() {
        return state.violations.talks.reduce((latest, talk) => {
            const time = new Date(talk.covered_until).getTime();
            return Number.isFinite(time) && time > latest ? time : latest;
        }, 0);
    }

    function isDiscussedViolation(item) {
        const cutoff = latestTalkCutoff();
        const createdAt = new Date(item.created_at).getTime();
        return cutoff > 0 && Number.isFinite(createdAt) && createdAt <= cutoff;
    }

    function setEmployeeStatus(message, isError) {
        const status = document.getElementById('employeeStatus');
        if (!status) return;
        status.textContent = message || '';
        status.classList.toggle('is-error', Boolean(isError));
    }

    function renderEmployeeViolations() {
        const person = state.violations.selected;
        const name = document.getElementById('employeeViolationsName');
        const id = document.getElementById('employeeViolationsId');
        const total = document.getElementById('employeeViolationsTotal');
        const count = document.getElementById('employeeViolationsCount');
        const talksBadge = document.getElementById('employeeTalksBadge');
        const pinButton = document.getElementById('pinEmployeeBtn');
        const talkButton = document.getElementById('talkEmployeeBtn');
        const body = document.getElementById('employeeViolationsBody');
        if (!person || !name || !id || !total || !count || !talksBadge || !pinButton || !talkButton || !body) return;

        name.textContent = compactEmployeeName(person.fullName);
        name.title = person.fullName;
        id.textContent = 'ID ' + person.employeeId;
        renderQrInto('employeeQr', person.employeeId);
        body.replaceChildren();
        pinButton.classList.toggle('is-active', state.violations.isPinned);
        pinButton.textContent = state.violations.isPinned ? '📌' : '📍';
        pinButton.title = state.violations.isPinned ? 'Открепить исполнителя' : 'Закрепить исполнителя';
        pinButton.setAttribute('aria-label', pinButton.title);
        if (state.violations.detailLoading) {
            count.textContent = '—';
            total.textContent = 'Загружаю…';
            talksBadge.textContent = 'Бесед: —';
            talkButton.disabled = true;
            return;
        }
        if (state.violations.detailError) {
            count.textContent = '—';
            total.textContent = 'Ошибка загрузки';
            talksBadge.textContent = 'Бесед: —';
            setEmployeeStatus(state.violations.detailError, true);
            talkButton.disabled = true;
            return;
        }
        const sum = state.violations.detailRows.reduce((amount, row) => amount + (Number(row.task_price) || 0), 0);
        const newRows = state.violations.detailRows.filter((row) => !isDiscussedViolation(row));
        const talkCount30 = state.violations.talkCount30;
        const isRepeatOffender = talkCount30 >= 3 && newRows.length > 0;
        count.textContent = String(state.violations.detailRows.length);
        total.textContent = formatRoubles(sum || person.totalTaskPrice);
        talksBadge.textContent = isRepeatOffender ? '🔥 Злостный нарушитель · бесед: ' + talkCount30 : 'Бесед: ' + talkCount30;
        talksBadge.classList.toggle('is-repeat', isRepeatOffender);
        talkButton.disabled = newRows.length === 0;
        setEmployeeStatus(newRows.length ? 'Новых нарушений: ' + newRows.length : 'Все нарушения уже обсуждены.');
        if (!state.violations.detailRows.length) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 3;
            cell.textContent = 'За выбранный период нарушений нет.';
            row.appendChild(cell);
            body.appendChild(row);
            return;
        }
        state.violations.detailRows.forEach((item) => {
            const row = document.createElement('tr');
            row.classList.toggle('is-discussed', isDiscussedViolation(item));
            [
                formatViolationDate(item.created_at),
                detailViolationType(item),
                compactViolationShks(item),
            ].forEach((value) => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });
            body.appendChild(row);
        });
    }

    async function openEmployeeViolations(person, keepPeriod) {
        state.violations.selected = person;
        state.violations.detailRows = [];
        state.violations.detailError = '';
        state.violations.detailLoading = true;
        state.violations.talks = [];
        state.violations.talkCount30 = 0;
        state.violations.isPinned = false;
        if (!keepPeriod) state.violations.detailPeriodDays = state.violations.periodDays;
        document.querySelectorAll('[data-employee-period]').forEach((button) => {
            button.classList.toggle('is-active', Number(button.dataset.employeePeriod) === state.violations.detailPeriodDays);
        });
        showScreen('screenEmployeeViolations');
        renderEmployeeViolations();
        const from = new Date(Date.now() - state.violations.detailPeriodDays * 24 * 60 * 60 * 1000).toISOString();
        try {
            let query = supabaseClient
                .from('wms_violations')
                .select('created_at,violation_type,comment,shk,task_id,task_price')
                .gte('created_at', from)
                .order('created_at', { ascending: false })
                .limit(1000);
            // The current form saves the culprit into culprit_employee_id.
            // The fallback keeps historic rows, where a numeric ID was put in
            // culprit_name, in the same employee card.
            query = /^\d+$/.test(person.employeeId)
                ? query.or('culprit_employee_id.eq.' + person.employeeId + ',culprit_name.eq.' + person.employeeId)
                : query.eq('culprit_employee_id', person.employeeId);
            const [violationsResult, talksResult, pinResult] = await Promise.all([
                query,
                supabaseClient.rpc('mobile_employee_violation_follow_up', { p_employee_id: person.employeeId }),
                supabaseClient.from('wms_mobile_employee_pins').select('employee_id').eq('employee_id', person.employeeId).maybeSingle(),
            ]);
            if (violationsResult.error) throw violationsResult.error;
            if (talksResult.error) throw talksResult.error;
            if (pinResult.error) throw pinResult.error;
            state.violations.detailRows = await addCompactShkLabels(violationsResult.data || []);
            const followUp = Array.isArray(talksResult.data) ? talksResult.data[0] : null;
            state.violations.talks = followUp?.covered_until ? [{ covered_until: followUp.covered_until }] : [];
            state.violations.talkCount30 = Number(followUp?.talk_count_30) || 0;
            state.violations.isPinned = Boolean(pinResult.data);
        } catch (error) {
            state.violations.detailError = 'Не удалось загрузить карточку сотрудника.';
            console.warn('employee violations load failed:', error);
        } finally {
            state.violations.detailLoading = false;
            renderEmployeeViolations();
        }
    }

    async function loadPinnedEmployees() {
        if (!state.user) return;
        try {
            const { data, error } = await supabaseClient.rpc('mobile_pinned_employees');
            if (error) throw error;
            state.pinnedEmployees = (data || []).map((item) => ({
                employeeId: String(item.employee_id || '').trim(),
                fullName: String(item.full_name || '').trim() || 'ID ' + String(item.employee_id || '').trim(),
                openViolationCount: Number(item.open_violation_count) || 0,
            })).filter((item) => item.employeeId);
        } catch (error) {
            console.warn('pinned employees load failed:', error);
            state.pinnedEmployees = [];
        }
        renderPinnedEmployees();
        const count = document.getElementById('pinnedEmployeesCount');
        if (count) count.textContent = String(state.pinnedEmployees.length);
    }

    function notificationDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
        }).format(date).replace(',', ' ·');
    }

    function renderNotifications() {
        const list = document.getElementById('notificationInboxList');
        if (!list) return;
        list.replaceChildren();
        if (!state.notifications.length) {
            const empty = document.createElement('div');
            empty.className = 'inbox-empty';
            empty.innerHTML = '<span aria-hidden="true">✨</span><div>Пока нет новых уведомлений</div>';
            list.appendChild(empty);
            return;
        }
        state.notifications.forEach((item) => {
            const row = document.createElement('article');
            row.className = 'inbox-notification ' + (item.readAt ? 'is-read' : 'is-unread');
            const title = document.createElement('strong');
            title.textContent = item.title;
            const body = document.createElement('p');
            body.textContent = item.body;
            const date = document.createElement('time');
            date.dateTime = item.createdAt || '';
            date.textContent = notificationDate(item.createdAt);
            row.append(title, body, date);
            if (item.employeeId || item.oprrIncidentId) {
                row.tabIndex = 0;
                row.setAttribute('role', 'button');
                const openNotification = () => {
                    void markNotificationRead(item);
                    if (item.oprrIncidentId) {
                        if (hasMobileFeatureAccess(MOBILE_OPRR_ACCESS)) openProtectedScreen('screenOprrAnalytics');
                        return;
                    }
                    const pinned = state.pinnedEmployees.find((person) => person.employeeId === item.employeeId);
                    void openEmployeeViolations({
                        employeeId: item.employeeId,
                        fullName: pinned?.fullName || 'ID ' + item.employeeId,
                        count: 0,
                        totalTaskPrice: 0,
                    }, false);
                };
                row.addEventListener('click', openNotification);
                row.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openNotification();
                    }
                });
            }
            list.appendChild(row);
        });
    }

    async function markNotificationRead(item) {
        if (!item || item.readAt) return;
        const previousReadAt = item.readAt;
        const readAt = new Date().toISOString();
        item.readAt = readAt;
        renderNotifications();
        const { error } = await supabaseClient
            .from('wms_mobile_notifications')
            .update({ read_at: readAt })
            .eq('id', item.id);
        if (error) {
            item.readAt = previousReadAt;
            renderNotifications();
            console.warn('notification read state update failed:', error);
        }
    }

    async function loadNotifications() {
        if (!state.user?.authUid) return;
        try {
            const { data, error } = await supabaseClient
                .from('wms_mobile_notifications')
                .select('id,employee_id,oprr_incident_id,title,body,created_at,read_at')
                .order('created_at', { ascending: false })
                .limit(60);
            if (error) throw error;
            state.notifications = (data || []).map((item) => ({
                id: item.id,
                employeeId: String(item.employee_id || '').trim(),
                oprrIncidentId: item.oprr_incident_id,
                title: String(item.title || '').trim() || 'WMS+',
                body: String(item.body || '').trim(),
                createdAt: item.created_at,
                readAt: item.read_at,
            }));
            renderNotifications();
        } catch (error) {
            console.warn('mobile notifications load failed:', error);
            state.notifications = [];
            renderNotifications();
        }
    }

    function oprrLast30Days(now = new Date()) {
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit',
        }).formatToParts(now);
        const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
        const midnight = Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day));
        return Array.from({ length: 30 }, (_, index) =>
            new Date(midnight - index * 86400000).toISOString().slice(0, 10));
    }

    let oprrRequestId = 0;
    const OPRR_ARRIVAL_THRESHOLDS = { 60: 5, 90: 7, 120: 8 };
    const OPRR_PROBLEM_HOUR_THRESHOLD = 5;

    async function loadOprrAnalytics() {
        const requestId = ++oprrRequestId;
        const authUid = state.user?.authUid;
        const status = document.getElementById('oprrAnalyticsStatus');
        const minutes = state.oprrAnalyticsMinutes;
        const list = document.getElementById('oprrAnalyticsDays');
        document.querySelectorAll('#oprrAnalyticsWindows button').forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.windowMinutes) === state.oprrAnalyticsMinutes));
        });
        document.getElementById('oprrAnalyticsCount').textContent = '';
        list.replaceChildren();
        status.textContent = 'Загружаем инциденты…';
        const { data, error } = await supabaseClient.rpc('wms_oprr_incidents', { p_minutes: minutes });
        if (requestId !== oprrRequestId || authUid !== state.user?.authUid || state.pendingScreen !== 'screenOprrAnalytics') return;
        if (error) {
            status.textContent = 'Не удалось загрузить аналитику.';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'secondary-btn';
            retry.textContent = 'Повторить';
            retry.addEventListener('click', () => { void loadOprrAnalytics(); });
            list.appendChild(retry);
            return;
        }
        state.oprrAnalyticsIncidents = data || [];
        const counts = new Map();
        state.oprrAnalyticsIncidents.forEach(({ starts_at }) => {
            const day = starts_at.slice(0, 10);
            counts.set(day, (counts.get(day) || 0) + 1);
        });
        document.getElementById('oprrAnalyticsCount').textContent = 'Инциденты: ' + state.oprrAnalyticsIncidents.length;
        status.textContent = 'Последние 30 дней · От ' + OPRR_ARRIVAL_THRESHOLDS[minutes] + ' ТС за окно';
        list.replaceChildren(...oprrLast30Days().map(day => oprrAnalyticsRow(
            formatSeparationDate(day), String(counts.get(day) || 0), () => {
                state.oprrIncidentDay = day;
                openProtectedScreen('screenOprrIncidentDay');
            }
        )));
        list.scrollTop = 0;
    }

    function oprrAnalyticsRow(label, total, onClick) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'separation-row oprr-incident-row';
        const name = document.createElement('strong');
        name.textContent = label;
        const count = document.createElement('strong');
        count.className = 'oprr-count';
        count.textContent = total;
        row.append(name, count);
        row.addEventListener('click', onClick);
        return row;
    }

    function oprrIncidentInterval({ starts_at, window_ends_at }) {
        const nextDay = window_ends_at.slice(0, 10) !== starts_at.slice(0, 10);
        const datePrefix = nextDay ? window_ends_at.slice(8, 10) + '.' + window_ends_at.slice(5, 7) + ' ' : '';
        return starts_at.slice(11, 16) + ' – ' + datePrefix + window_ends_at.slice(11, 16);
    }

    function renderOprrIncidentDay() {
        const day = state.oprrIncidentDay;
        const incidents = state.oprrAnalyticsIncidents.filter(incident => incident.starts_at.startsWith(day));
        document.getElementById('oprrIncidentDayTitle').textContent = formatSeparationDate(day);
        document.getElementById('oprrIncidentDayStatus').textContent = incidents.length
            ? 'Инциденты: ' + incidents.length : 'За этот день инцидентов нет.';
        const list = document.getElementById('oprrIncidentDayList');
        list.replaceChildren(...incidents.slice().reverse().map(incident => oprrAnalyticsRow(
            oprrIncidentInterval(incident), incident.vehicle_count + ' ТС', () => {
                state.oprrSelectedIncident = incident;
                openProtectedScreen('screenOprrIncident');
            }
        )));
        list.scrollTop = 0;
    }

    function oprrArrivalSeconds(value) {
        const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(String(value || '').trim());
        return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] || 0) : null;
    }

    function oprrIncidentVehicles(days, incident) {
        // Sheet timestamps are Moscow wall-clock times. Use a common UTC origin for comparison.
        const start = Date.parse(incident.starts_at + 'Z');
        const end = Date.parse(incident.window_ends_at + 'Z');
        return days.flatMap(({ movement_date, operations }) => {
            const midnight = Date.parse(movement_date + 'T00:00:00Z');
            return operations.flatMap(record => {
                const seconds = oprrArrivalSeconds(record.arrival);
                if (seconds === null) return [];
                const time = midnight + seconds * 1000;
                return time >= start && time <= end ? [{ record, time, movement_date }] : [];
            });
        }).sort((a, b) => a.time - b.time);
    }

    async function loadOprrIncidentVehicles() {
        const incident = state.oprrSelectedIncident;
        const requestId = ++oprrRequestId;
        const authUid = state.user?.authUid;
        const day = incident.starts_at.slice(0, 10);
        document.getElementById('oprrIncidentTitle').textContent = oprrIncidentInterval(incident);
        const list = document.getElementById('oprrIncidentVehicles');
        const status = document.getElementById('oprrIncidentStatus');
        status.textContent = 'Загружаем ТС…';
        list.replaceChildren();
        const { data, error } = await supabaseClient.from('wms_oprr_movement_days')
            .select('movement_date,operations').gte('movement_date', day)
            .lte('movement_date', incident.window_ends_at.slice(0, 10));
        if (requestId !== oprrRequestId || authUid !== state.user?.authUid || state.pendingScreen !== 'screenOprrIncident') return;
        if (error) {
            status.textContent = 'Не удалось загрузить список ТС.';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'secondary-btn';
            retry.textContent = 'Повторить';
            retry.addEventListener('click', () => { void loadOprrIncidentVehicles(); });
            list.appendChild(retry);
            return;
        }
        const vehicles = oprrIncidentVehicles(data || [], incident);
        status.textContent = formatSeparationDate(day) + ' · Прибыло ТС: ' + vehicles.length + ' · МСК';
        list.replaceChildren(...vehicles.map(({ record, movement_date }) => {
            const [hour, ...rest] = String(record.arrival).trim().split(':');
            const time = [hour.padStart(2, '0'), ...rest].join(':');
            const datePrefix = movement_date === day ? '' : movement_date.slice(8, 10) + '.' + movement_date.slice(5, 7) + ' ';
            return renderOprrOperation({ ...record, arrival: datePrefix + time });
        }));
        list.scrollTop = 0;
    }

    function renderOprrArrivalsChart(counts) {
        const max = Math.max(1, ...counts);
        const chart = document.getElementById('oprrArrivalsChart');
        const bars = document.getElementById('oprrArrivalsBars');
        const caption = document.getElementById('oprrChartCaption');
        bars.replaceChildren();
        caption.textContent = 'Прибытия по часам';
        counts.forEach((value, hour) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'oprr-chart-bar';
            button.classList.toggle('is-problem', value >= OPRR_PROBLEM_HOUR_THRESHOLD);
            const label = oprrHourLabel(hour) + ' · ' + value + ' ТС';
            button.title = label;
            button.setAttribute('aria-label', label);
            button.setAttribute('aria-pressed', 'false');
            button.style.setProperty('--bar-height', 100 * value / max + '%');
            button.appendChild(document.createElement('span'));
            button.addEventListener('click', () => {
                bars.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
                button.setAttribute('aria-pressed', 'true');
                caption.textContent = label;
            });
            bars.appendChild(button);
        });
        chart.hidden = false;
    }

    async function loadOprrMovement() {
        const requestId = ++oprrRequestId;
        const authUid = state.user?.authUid;
        const list = document.getElementById('oprrMovementDays');
        const status = document.getElementById('oprrMovementStatus');
        list.replaceChildren();
        status.textContent = 'Загружаем движение ТС…';
        const days = oprrLast30Days();
        const { data, error } = await supabaseClient.from('wms_oprr_movement_days')
            .select('movement_date,operation_count,synced_at')
            .gte('movement_date', days.at(-1)).lte('movement_date', days[0]);
        if (requestId !== oprrRequestId || authUid !== state.user?.authUid || state.pendingScreen !== 'screenOprrMovement') return;
        if (error) {
            status.textContent = 'Не удалось загрузить движение ТС.';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'secondary-btn';
            retry.textContent = 'Повторить';
            retry.addEventListener('click', () => { void loadOprrMovement(); });
            list.appendChild(retry);
            return;
        }
        const counts = new Map(data.map(row => [row.movement_date, row.operation_count]));
        if (data.length) {
            const lastSync = data.map(row => row.synced_at).sort().at(-1);
            const time = new Intl.DateTimeFormat('ru-RU', {
                timeZone: 'Europe/Moscow', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
            }).format(new Date(lastSync));
            status.textContent = 'Последние 30 дней · обновлено ' + time;
        } else {
            status.textContent = 'Ожидаем первую загрузку из таблицы.';
        }
        days.forEach(day => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'separation-row';
            const label = document.createElement('strong');
            label.textContent = formatSeparationDate(day);
            const count = document.createElement('strong');
            count.className = 'oprr-count';
            count.textContent = counts.has(day) ? String(counts.get(day)) : '—';
            button.append(label, count);
            button.addEventListener('click', () => {
                state.oprrSelectedDay = day;
                state.oprrSelectedHour = null;
                state.oprrDayHours = null;
                openProtectedScreen('screenOprrHours');
            });
            list.appendChild(button);
        });
    }

    async function loadOprrDay() {
        const day = state.oprrSelectedDay;
        if (!day) {
            openProtectedScreen('screenOprrMovement');
            return;
        }
        const requestId = ++oprrRequestId;
        const authUid = state.user?.authUid;
        const list = document.getElementById('oprrHoursList');
        const status = document.getElementById('oprrHoursStatus');
        document.getElementById('openOprrDayDetailsBtn').disabled = true;
        document.getElementById('oprrArrivalsChart').hidden = true;
        list.replaceChildren();
        document.getElementById('oprrHoursTitle').textContent = formatSeparationDate(day);
        status.textContent = 'Загружаем записи…';
        const { data, error } = await supabaseClient.from('wms_oprr_movement_days')
            .select('operation_count,operations')
            .eq('movement_date', day)
            .maybeSingle();
        if (requestId !== oprrRequestId || authUid !== state.user?.authUid || state.pendingScreen !== 'screenOprrHours') return;
        if (error) {
            status.textContent = 'Не удалось загрузить записи за день.';
            return;
        }
        if (!data) {
            status.textContent = 'Данные за эту дату ещё не загружены.';
            return;
        }
        state.oprrDayHours = { ...groupOprrArrivals(data.operations), ...data };
        renderOprrHours();
    }

    function renderOprrDay() {
        const day = state.oprrDayHours;
        if (!day) {
            openProtectedScreen('screenOprrHours');
            return;
        }
        document.getElementById('oprrDayTitle').textContent = formatSeparationDate(state.oprrSelectedDay);
        document.getElementById('oprrDayStatus').textContent = 'Количество ТС — ' + day.operation_count;
        const list = document.getElementById('oprrDayRecords');
        list.replaceChildren(...day.operations.map(renderOprrOperation));
        list.scrollTop = 0;
    }

    function groupOprrArrivals(records) {
        const hours = Array.from({ length: 24 }, () => []);
        let withoutTime = 0;
        records.forEach(record => {
            const seconds = oprrArrivalSeconds(record.arrival);
            if (seconds !== null) hours[Math.floor(seconds / 3600)].push(record);
            else withoutTime++;
        });
        return { hours, withoutTime };
    }

    function oprrHourLabel(hour) {
        const start = String(hour).padStart(2, '0');
        const end = String(hour + 1).padStart(2, '0');
        return start + ':00–' + end + ':00';
    }

    function renderOprrHours() {
        const stats = state.oprrDayHours;
        if (!stats) {
            void loadOprrDay();
            return;
        }
        document.getElementById('oprrHoursTitle').textContent = formatSeparationDate(state.oprrSelectedDay);
        document.getElementById('openOprrDayDetailsBtn').disabled = false;
        const list = document.getElementById('oprrHoursList');
        const scrollTop = state.oprrSelectedHour === null ? 0 : list.scrollTop;
        list.replaceChildren();
        const subtitle = ['Прибытия по часам'];
        if (stats.withoutTime) subtitle.push('Без времени прибытия: ' + stats.withoutTime);
        document.getElementById('oprrHoursStatus').textContent = subtitle.join(' · ');
        renderOprrArrivalsChart(stats.hours.map(records => records.length));
        stats.hours.forEach((records, hour) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'separation-row oprr-hour-row';
            const label = document.createElement('strong');
            label.textContent = oprrHourLabel(hour);
            const count = document.createElement('strong');
            count.className = 'oprr-count';
            count.textContent = String(records.length);
            button.append(label, count);
            if (records.length >= OPRR_PROBLEM_HOUR_THRESHOLD) {
                button.classList.add('is-problem');
                const note = document.createElement('small');
                note.textContent = 'Проблемный час';
                button.appendChild(note);
            }
            button.addEventListener('click', () => {
                state.oprrSelectedHour = hour;
                openProtectedScreen('screenOprrHour');
            });
            list.appendChild(button);
        });
        list.scrollTop = scrollTop;
    }

    function renderOprrHour() {
        const hour = state.oprrSelectedHour;
        const records = state.oprrDayHours?.hours[hour];
        if (!records) {
            openProtectedScreen('screenOprrHours');
            return;
        }
        document.getElementById('oprrHourTitle').textContent = oprrHourLabel(hour);
        const countLabel = records.length ? 'Прибыло ТС: ' + records.length : 'За этот час прибытий нет.';
        document.getElementById('oprrHourStatus').textContent = formatSeparationDate(state.oprrSelectedDay) + ' · ' + countLabel;
        const list = document.getElementById('oprrHourRecords');
        list.replaceChildren(...records.map(renderOprrOperation));
        list.scrollTop = 0;
    }

    function isOprrYardVisible() {
        return !document.hidden && state.pendingScreen === 'screenOprrYard' &&
            hasMobileFeatureAccess(MOBILE_OPRR_ACCESS) &&
            document.getElementById('screenOprrYard').classList.contains('is-active');
    }

    function formatOprrYardDuration(start, now = Date.now()) {
        const startedAt = start ? Date.parse(start) : NaN;
        if (!Number.isFinite(startedAt)) return 'Время постановки не указано';
        const elapsed = now - startedAt;
        if (elapsed < 0) return 'Указано будущее время';
        const minutes = Math.floor(elapsed / 60000);
        if (minutes === 0) return 'Меньше минуты';
        const days = Math.floor(minutes / 1440);
        const hours = Math.floor(minutes / 60) % 24;
        const parts = [];
        if (days) parts.push(days + ' дн.');
        if (hours) parts.push(hours + ' ч');
        if (minutes % 60) parts.push(minutes % 60 + ' мин');
        return parts.join(' ');
    }

    function updateOprrYardDurations() {
        const now = Date.now();
        document.querySelectorAll('#oprrYardList [data-gate-start]').forEach(label => {
            const text = formatOprrYardDuration(label.dataset.gateStart, now);
            if (label.textContent !== text) label.textContent = text;
        });
    }

    async function loadOprrYard(refresh = false) {
        const requestId = ++oprrRequestId;
        const authUid = state.user?.authUid;
        const list = document.getElementById('oprrYardList');
        const status = document.getElementById('oprrYardStatus');
        if (!refresh) {
            list.replaceChildren();
            list.scrollTop = 0;
            status.textContent = 'Загружаем двор…';
        }
        const { data, error } = await supabaseClient.rpc('wms_oprr_yard');
        if (requestId !== oprrRequestId || authUid !== state.user?.authUid || state.pendingScreen !== 'screenOprrYard') return;
        if (error) {
            status.textContent = 'Не удалось обновить список ТС.';
            if (!list.querySelector('button')) {
                const retry = document.createElement('button');
                retry.type = 'button';
                retry.className = 'secondary-btn';
                retry.textContent = 'Обновить';
                retry.addEventListener('click', () => { void loadOprrYard(true); });
                list.appendChild(retry);
            }
            return;
        }
        const scrollTop = list.scrollTop;
        const fragment = document.createDocumentFragment();
        data.forEach(vehicle => {
            const row = document.createElement('article');
            row.className = 'separation-row oprr-yard-row';
            const plate = document.createElement('strong');
            plate.textContent = vehicle.vehicle_number;
            const duration = document.createElement('span');
            duration.className = 'oprr-count';
            duration.dataset.gateStart = vehicle.gate_started_at || '';
            const badge = document.createElement('span');
            badge.className = 'separation-status';
            badge.textContent = vehicle.status;
            row.append(plate, duration, badge);
            fragment.appendChild(row);
        });
        list.replaceChildren(fragment);
        list.scrollTop = scrollTop;
        updateOprrYardDurations();
        status.textContent = data.length ? 'Количество ТС — ' + data.length + ' · Время с постановки на ворота' : 'Во дворе нет ТС с этими статусами.';
    }

    setInterval(() => {
        if (isOprrYardVisible()) updateOprrYardDurations();
    }, 15000);
    setInterval(() => {
        if (isOprrYardVisible()) void loadOprrYard(true);
    }, 5 * 60000);

    function oprrOperationField(label, text) {
        const field = document.createElement('div');
        const name = document.createElement('dt');
        name.textContent = label;
        const value = document.createElement('dd');
        value.textContent = text || '—';
        field.append(name, value);
        return field;
    }

    function renderOprrOperation(record) {
        const card = document.createElement('article');
        card.className = 'oprr-operation';
        const header = document.createElement('div');
        header.className = 'oprr-operation-header';
        const number = document.createElement('h2');
        number.className = 'oprr-vehicle-name';
        number.textContent = record.vehicle_number || 'Номер ТС не указан';
        header.appendChild(number);
        if (record.status) {
            const status = document.createElement('span');
            status.className = 'separation-status';
            status.textContent = record.status;
            header.appendChild(status);
        }
        const timeline = document.createElement('dl');
        timeline.className = 'oprr-operation-timeline';
        timeline.append(
            oprrOperationField('Прибытие', record.arrival),
            oprrOperationField('Постановка на ворота', record.at_gate),
            oprrOperationField('Убытие', record.departure)
        );
        card.append(header, timeline);
        const extraFields = [
            ['Перевозчик', record.carrier],
            ['СЦ', record.site], ['Доп. направление / отметка', record.route_note],
            ['Ворота', record.gate], ['Пустые ПБ', record.empty_pallets], ['Комментарий', record.comment],
        ].filter(([, value]) => value);
        if (extraFields.length) {
            const extra = document.createElement('details');
            extra.className = 'oprr-operation-extra';
            const summary = document.createElement('summary');
            summary.textContent = 'Подробнее';
            const details = document.createElement('dl');
            details.append(...extraFields.map(([label, value]) => oprrOperationField(label, value)));
            extra.append(summary, details);
            card.appendChild(extra);
        }
        return card;
    }

    function formatSeparationDate(value) {
        const date = new Date(String(value || '') + 'T00:00:00');
        if (Number.isNaN(date.getTime())) return '—';
        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: 'long', year: 'numeric',
        }).format(date);
    }

    function formatSeparationCreatedAt(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '—';
        return new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(date);
    }

    function setSeparationFormMessage(message, isError) {
        const messageNode = document.getElementById('separationFormMsg');
        if (!messageNode) return;
        messageNode.textContent = message || '';
        messageNode.classList.toggle('is-error', Boolean(isError));
    }

    function readSeparationWriteoffAmount(input) {
        const raw = String(input?.value || '').trim().replace(',', '.');
        return raw ? Number(raw) : NaN;
    }

    function mobileSeparationStatus(status) {
        if (status === 'ШК получен' || status === 'Требуется перенос') return 'В работе';
        return status === 'Новое' || !status ? 'Новая' : status;
    }

    function renderSeparationStatus(pill, status) {
        const label = mobileSeparationStatus(status);
        const tones = { 'Новая': 'new', 'В работе': 'working', 'Отклонено': 'rejected', 'Отправлено на снятие': 'sent' };
        pill.textContent = label;
        pill.dataset.tone = tones[label] || '';
    }

    function renderSeparations() {
        const list = document.getElementById('separationsList');
        if (!list) return;
        list.replaceChildren();
        if (state.separations.loading) {
            const loading = document.createElement('div');
            loading.className = 'separations-empty';
            loading.textContent = 'Загружаем заявки…';
            list.appendChild(loading);
            return;
        }
        if (state.separations.error) {
            const error = document.createElement('div');
            error.className = 'separations-empty';
            error.textContent = state.separations.error;
            list.appendChild(error);
            return;
        }
        if (!state.separations.items.length) {
            const empty = document.createElement('div');
            empty.className = 'separations-empty';
            empty.textContent = 'У вас пока нет заявок на проверку.';
            list.appendChild(empty);
            return;
        }
        state.separations.items.forEach((item) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'separation-row';
            const title = document.createElement('strong');
            title.textContent = 'Исполнитель ID ' + item.executorEmployeeId;
            const status = document.createElement('span');
            status.className = 'separation-status';
            renderSeparationStatus(status, item.status);
            const meta = document.createElement('small');
            meta.textContent = formatSeparationDate(item.separationDate) + ' · ' + formatRoubles(item.writeoffAmount);
            row.append(title, status, meta);
            row.addEventListener('click', () => openSeparationDetail(item));
            list.appendChild(row);
        });
    }

    async function loadSeparationRequests(force) {
        const owner = state.user?.authUid;
        const separations = state.separations;
        if (!owner || (separations.loading && !force)) return;
        const loadToken = separations.loadToken = (separations.loadToken || 0) + 1;
        const isCurrent = () => state.separations === separations && separations.loadToken === loadToken && state.user?.authUid === owner;
        separations.loading = true;
        separations.error = '';
        renderSeparations();
        try {
            const { data, error } = await supabaseClient
                .from('wms_mobile_separation_requests')
                .select('id,executor_employee_id,separation_date,writeoff_amount,status,review_comment,created_at')
                .eq('auth_uid', owner)
                .order('created_at', { ascending: false })
                .limit(100);
            if (!isCurrent()) return;
            if (error) throw error;
            separations.items = (data || []).map((item) => ({
                id: item.id,
                executorEmployeeId: String(item.executor_employee_id || '').trim(),
                separationDate: item.separation_date,
                writeoffAmount: Number(item.writeoff_amount) || 0,
                status: String(item.status || '').trim(),
                reviewComment: item.review_comment,
                createdAt: item.created_at,
            }));
            const selected = separations.items.find((item) => item.id === separations.selected?.id);
            if (selected) {
                separations.selected = selected;
                renderSeparationDetail(selected);
            }
        } catch (error) {
            if (!isCurrent()) return;
            console.warn('separation requests load failed:', error);
            separations.error = 'Не удалось загрузить заявки. Попробуйте ещё раз.';
        } finally {
            if (isCurrent()) {
                separations.loading = false;
                renderSeparations();
            }
        }
    }

    function openSeparationForm() {
        const idInput = document.getElementById('separationExecutorIdInput');
        const dateInput = document.getElementById('separationDateInput');
        const amountInput = document.getElementById('separationAmountInput');
        if (idInput) idInput.value = '';
        if (dateInput) dateInput.value = '';
        if (amountInput) amountInput.value = '';
        setSeparationFormMessage('');
        openProtectedScreen('screenSeparationForm');
    }

    function openSeparationDetail(item) {
        if (!item) return;
        state.separations.selected = item;
        renderSeparationDetail(item);
        openProtectedScreen('screenSeparationDetail');
    }

    function renderSeparationDetail(item) {
        const status = document.getElementById('separationDetailStatus');
        const list = document.getElementById('separationDetailList');
        const comment = document.getElementById('separationReviewComment');
        if (status) renderSeparationStatus(status, item.status);
        if (comment) {
            const text = item.status === 'Отклонено' ? item.reviewComment || '' : '';
            comment.hidden = !text;
            comment.querySelector('p').textContent = text;
        }
        if (list) {
            list.replaceChildren();
            [
                ['ID исполнителя', item.executorEmployeeId],
                ['Дата разделения', formatSeparationDate(item.separationDate)],
                ['Сумма списания', formatRoubles(item.writeoffAmount)],
                ['Создано', formatSeparationCreatedAt(item.createdAt)],
            ].forEach(([label, value]) => {
                const row = document.createElement('div');
                const term = document.createElement('dt');
                const definition = document.createElement('dd');
                term.textContent = label;
                definition.textContent = value;
                row.append(term, definition);
                list.appendChild(row);
            });
        }
    }

    async function submitSeparationRequest() {
        const idInput = document.getElementById('separationExecutorIdInput');
        const dateInput = document.getElementById('separationDateInput');
        const amountInput = document.getElementById('separationAmountInput');
        const submitButton = document.getElementById('submitSeparationBtn');
        const executorId = String(idInput?.value || '').trim();
        const separationDate = String(dateInput?.value || '').trim();
        const writeoffAmount = readSeparationWriteoffAmount(amountInput);
        if (Number.isFinite(writeoffAmount) && writeoffAmount < SEPARATION_WRITEOFF_THRESHOLD) {
            setSeparationFormMessage(SEPARATION_WRITEOFF_WARNING, true);
            return;
        }
        if (!/^\d+$/.test(executorId)) {
            setSeparationFormMessage('Укажите числовой ID исполнителя.', true);
            return;
        }
        if (!separationDate) {
            setSeparationFormMessage('Выберите дату разделения.', true);
            return;
        }
        if (!Number.isFinite(writeoffAmount)) {
            setSeparationFormMessage('Укажите сумму списания.', true);
            return;
        }
        if (!state.user?.authUid || !state.employeeId) {
            setSeparationFormMessage('Не удалось определить пользователя. Войдите заново.', true);
            return;
        }
        if (submitButton) submitButton.disabled = true;
        setSeparationFormMessage('Отправляю заявку…');
        try {
            const { error } = await supabaseClient
                .from('wms_mobile_separation_requests')
                .insert({
                    auth_uid: state.user.authUid,
                    requester_employee_id: state.employeeId,
                    requester_full_name: state.fullName || null,
                    executor_employee_id: executorId,
                    separation_date: separationDate,
                    writeoff_amount: Math.round(writeoffAmount * 100) / 100,
                });
            if (error) throw error;
            await loadSeparationRequests(true);
            openProtectedScreen('screenSeparations');
        } catch (error) {
            console.warn('separation request create failed:', error);
            setSeparationFormMessage('Не удалось отправить заявку. Попробуйте ещё раз.', true);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    }

    function renderPinnedEmployees() {
        const list = document.getElementById('pinnedEmployeesList');
        if (!list) return;
        list.replaceChildren();
        if (!state.pinnedEmployees.length) {
            const empty = document.createElement('div');
            empty.className = 'violators-empty';
            empty.textContent = 'Закреплённых исполнителей пока нет.';
            list.appendChild(empty);
            return;
        }
        state.pinnedEmployees.forEach((person) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'pinned-row';
            row.innerHTML = '<span aria-hidden="true">📌</span><span><strong></strong><small></small></span><em class="pinned-open-count"></em>';
            row.querySelector('strong').textContent = compactEmployeeName(person.fullName);
            row.querySelector('small').textContent = 'ID ' + person.employeeId;
            const count = row.querySelector('.pinned-open-count');
            count.textContent = String(person.openViolationCount);
            count.classList.toggle('is-clear', person.openViolationCount === 0);
            row.addEventListener('click', () => { void openEmployeeViolations({ ...person, count: 0, totalTaskPrice: 0 }, false); });
            list.appendChild(row);
        });
    }

    async function toggleEmployeePin() {
        const person = state.violations.selected;
        if (!person) return;
        setEmployeeStatus(state.violations.isPinned ? 'Открепляю исполнителя…' : 'Закрепляю исполнителя…');
        try {
            const result = state.violations.isPinned
                ? await supabaseClient.from('wms_mobile_employee_pins').delete().eq('employee_id', person.employeeId)
                : await supabaseClient.from('wms_mobile_employee_pins').insert({ employee_id: person.employeeId, employee_name: person.fullName });
            if (result.error) throw result.error;
            state.violations.isPinned = !state.violations.isPinned;
            await loadPinnedEmployees();
            renderEmployeeViolations();
            setEmployeeStatus(state.violations.isPinned ? 'Исполнитель закреплён.' : 'Исполнитель откреплён.');
        } catch (error) {
            console.warn('employee pin failed:', error);
            setEmployeeStatus('Не удалось изменить закрепление.', true);
        }
    }

    async function openTalkDialog() {
        const person = state.violations.selected;
        const dialog = document.getElementById('talkDialog');
        const text = document.getElementById('talkDialogText');
        const summary = document.getElementById('talkSummary');
        if (!person || !dialog || !text || !summary) return;
        setEmployeeStatus('Собираю все новые нарушения…');
        let query = supabaseClient
            .from('wms_violations')
            .select('created_at,violation_type,shk,task_price')
            .order('created_at', { ascending: false })
            .limit(5000);
        query = /^\d+$/.test(person.employeeId)
            ? query.or('culprit_employee_id.eq.' + person.employeeId + ',culprit_name.eq.' + person.employeeId)
            : query.eq('culprit_employee_id', person.employeeId);
        let allRows;
        try {
            const { data, error } = await query;
            if (error) throw error;
            allRows = data || [];
        } catch (error) {
            console.warn('all employee violations load failed:', error);
            setEmployeeStatus('Не удалось загрузить нарушения для беседы.', true);
            return;
        }
        const freshRows = allRows.filter((row) => !isDiscussedViolation(row));
        if (!freshRows.length) {
            setEmployeeStatus('Новых нарушений для беседы нет.');
            return;
        }
        const grouped = freshRows.reduce((result, row) => {
            const label = String(row.violation_type || 'Без типа');
            result[label] = (result[label] || 0) + 1;
            return result;
        }, {});
        state.violations.talkDraft = { coveredUntil: new Date().toISOString(), summary: grouped };
        text.textContent = 'Проведите беседу с «' + compactEmployeeName(person.fullName) + '» по новым нарушениям:';
        summary.replaceChildren();
        Object.entries(grouped).forEach(([label, value]) => {
            const row = document.createElement('div');
            row.className = 'talk-summary-row';
            row.append(Object.assign(document.createElement('span'), { textContent: label }), Object.assign(document.createElement('strong'), { textContent: String(value) }));
            summary.appendChild(row);
        });
        dialog.hidden = false;
    }

    function closeTalkDialog() {
        const dialog = document.getElementById('talkDialog');
        if (dialog) dialog.hidden = true;
        state.violations.talkDraft = null;
    }

    async function confirmTalk() {
        const person = state.violations.selected;
        const draft = state.violations.talkDraft;
        const button = document.getElementById('confirmTalkBtn');
        if (!person || !draft || !button) return;
        button.disabled = true;
        try {
            const { error } = await supabaseClient.from('wms_mobile_violation_talks').insert({
                employee_id: person.employeeId,
                covered_until: draft.coveredUntil,
                summary: draft.summary,
            });
            if (error) throw error;
            closeTalkDialog();
            await loadWeeklyViolators(true);
            await openEmployeeViolations(person, true);
            setEmployeeStatus('Беседа отмечена. Новые нарушения будут показаны отдельно.');
        } catch (error) {
            console.warn('violation talk save failed:', error);
            setEmployeeStatus('Не удалось сохранить беседу.', true);
        } finally {
            button.disabled = false;
        }
    }

    document.getElementById('backToViolatorsBtn').addEventListener('click', () => {
        state.violations.selected = null;
        showScreen('screenViolations');
        renderWeeklyViolators();
    });
    document.querySelectorAll('[data-employee-period]').forEach((button) => {
        button.addEventListener('click', () => {
            const periodDays = Number(button.dataset.employeePeriod);
            if (periodDays === state.violations.detailPeriodDays || !state.violations.selected) return;
            state.violations.detailPeriodDays = periodDays;
            document.querySelectorAll('[data-employee-period]').forEach((item) => item.classList.toggle('is-active', Number(item.dataset.employeePeriod) === periodDays));
            void openEmployeeViolations(state.violations.selected, true);
        });
    });
    document.getElementById('pinEmployeeBtn').addEventListener('click', () => { void toggleEmployeePin(); });
    document.getElementById('talkEmployeeBtn').addEventListener('click', () => { void openTalkDialog(); });
    document.getElementById('cancelTalkBtn').addEventListener('click', closeTalkDialog);
    document.getElementById('confirmTalkBtn').addEventListener('click', () => { void confirmTalk(); });

    // ---------- Screen: Auth ----------
    document.getElementById('authSubmitBtn').addEventListener('click', () => { void submitAuth(); });
    document.getElementById('authIdInput').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') document.getElementById('authPasswordInput').focus();
    });
    document.getElementById('authPasswordInput').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') void submitAuth();
    });

    // ---------- Screen: area ----------
    // Selected via [data-area] (not the shared .area-btn class, which is
    // reused for visual style only by the type-selection buttons on
    // screenItemType and the entry-type buttons on screenEntryType --
    // those are NOT area buttons and must not trigger this handler).
    document.querySelectorAll('[data-area]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.area = btn.dataset.area;
            localStorage.setItem(LS_AREA, state.area);
            openProtectedScreen(state.pendingScreen);
        });
    });
    {
        const dialog = document.getElementById('hubDialog');
        const video = document.getElementById('hubCamera');
        const prompt = document.getElementById('hubPrompt');
        const approve = document.getElementById('hubApprove');
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', {willReadFrequently:true});
        let run = 0, timeout, challenge;
        function stopCamera() {
            clearTimeout(timeout);
            video.srcObject?.getTracks().forEach(track => track.stop());
            video.srcObject = null;
            video.hidden = true;
        }
        function scan(id) {
            if (id !== run || !dialog.open) return;
            if (video.readyState >= 2 && video.videoWidth) {
                canvas.width = Math.min(800,video.videoWidth);
                canvas.height = Math.round(canvas.width * video.videoHeight / video.videoWidth);
                context.drawImage(video,0,0,canvas.width,canvas.height);
                const image = context.getImageData(0,0,canvas.width,canvas.height);
                const raw = jsQR(image.data,image.width,image.height)?.data;
                if (raw && /^WMS-HUB:1:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(raw)) {
                    challenge = raw.slice(10);
                    stopCamera();
                    prompt.textContent = 'Разрешить показ ФИО и статистики сортировки на этом дисплее?';
                    approve.hidden = false;
                    return;
                }
                if (raw) prompt.textContent = 'Нужен QR-код с экрана Дисплея-Хаба.';
            }
            timeout = setTimeout(() => scan(id),150);
        }
        document.getElementById('hubScan').onclick = async () => {
            const id = ++run;
            approve.hidden = true;
            approve.disabled = false;
            challenge = null;
            prompt.textContent = 'Наведите камеру на QR-код телевизора.';
            dialog.showModal();
            try {
                if (!window.jsQR) throw new Error();
                const stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
                if (id !== run || !dialog.open) return stream.getTracks().forEach(track => track.stop());
                video.hidden = false;
                video.srcObject = stream;
                await video.play();
                scan(id);
            } catch {
                if (id !== run) return;
                stopCamera();
                prompt.textContent = 'Не удалось запустить сканер. Проверьте доступ к камере и откройте заново.';
            }
        };
        approve.onclick = async () => {
            if (!challenge || approve.disabled) return;
            const id = run;
            approve.disabled = true;
            const {data,error} = await supabaseClient.rpc('hub_approve',{p_code:challenge}).abortSignal(AbortSignal.timeout(12000));
            if (id !== run) return;
            approve.hidden = true;
            prompt.textContent = error ? 'Не удалось подтвердить доступ. Проверьте подключение и права.' :
                data ? 'Дисплей подключён на 48 часов.' : 'Код истёк или уже использован. Сканируйте новый QR-код.';
        };
        document.getElementById('hubClose').onclick = () => dialog.close();
        dialog.onclose = () => { run++; stopCamera(); challenge = null; };
        document.addEventListener('visibilitychange', () => { if (document.hidden && dialog.open) dialog.close(); });
    }

    document.getElementById('profileLogoutBtn').addEventListener('click', () => {
        if (window.confirm('Выйти из аккаунта на этом устройстве?')) void signOut();
    });
    document.getElementById('mobileAccessDeniedSignOutBtn').addEventListener('click', () => {
        void signOut(tabletTaskBoard ? { scope: 'local' } : undefined);
    });
    document.getElementById('profileChangeAreaBtn').addEventListener('click', () => {
        state.pendingScreen = 'screenProfile';
        showScreen('screenArea');
    });
    document.getElementById('profileNotificationsBtn').addEventListener('click', () => {
        openProtectedScreen('screenNotifications');
    });
    document.getElementById('backToProfileFromNotificationsBtn').addEventListener('click', () => {
        openProtectedScreen('screenProfile');
    });
    document.getElementById('profilePasswordBtn').addEventListener('click', () => {
        clearChangePasswordForm();
        openProtectedScreen('screenPassword');
    });
    document.getElementById('backToProfileFromPasswordBtn').addEventListener('click', () => {
        clearChangePasswordForm();
        openProtectedScreen('screenProfile');
    });
    document.getElementById('changePasswordBtn').addEventListener('click', () => { void changePassword(); });
    document.getElementById('newPasswordConfirmInput').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') void changePassword();
    });

    // ---------- Entry-type screen ----------
    document.querySelectorAll('[data-entry]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const entry = btn.dataset.entry;
            if (entry === 'no-shk') {
                showScreen('screenItemType');
            } else if (entry === 'two-shk') {
                shkCorrectInput.value = '';
                shkWrongInput.value = '';
                shk2Msg.textContent = '';
                shk2Msg.className = 'msg';
                resetShk2Photos();
                showScreen('screen2Shk');
            } else if (entry === 'empty-package') {
                shkEmptyInput.value = '';
                emptyMsg.textContent = '';
                emptyMsg.className = 'msg';
                resetEmptyPhotos();
                showScreen('screenEmptyPackage');
            }
        });
    });
    document.getElementById('backToEntryTypeBtn').addEventListener('click', () => showScreen('screenEntryType'));
    document.getElementById('backToEntryFrom2ShkBtn').addEventListener('click', () => showScreen('screenEntryType'));
    document.getElementById('backToEntryFromEmptyBtn').addEventListener('click', () => showScreen('screenEntryType'));

    // ---------- Wizard step 0: item type ----------
    document.querySelectorAll('[data-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.stickerCode = null;
            state.itemType = btn.dataset.type;
            if (state.itemType === 'Шредер' && state.area === 'Маркетплейс') {
                state.category = null;
                state.itemText = null;
                showScreen('screenTakeToHub');
            } else if (state.itemType === 'Шредер') {
                state.category = null;
                state.itemText = null;
                photoBackTarget = 'screenItemType';
                clearPhotoMsg();
                showScreen('screenPhoto');
            } else {
                renderCategoryGrid(state.itemType === 'КГТ' ? CATEGORIES_KGT : CATEGORIES_SMALL);
                showScreen('screenCategory');
            }
        });
    });
    document.getElementById('backToTypeBtn').addEventListener('click', () => showScreen('screenItemType'));

    // ---------- Wizard step 1: category grid ----------
    const categoryGrid = document.getElementById('categoryGrid');
    const itemNameInput = document.getElementById('itemNameInput');
    const itemNameMsg = document.getElementById('itemNameMsg');
    function renderCategoryGrid(list) {
        categoryGrid.innerHTML = '';
        list.forEach((cat) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'category-btn';
            btn.innerHTML = '<span class="category-emoji">' + cat.emoji + '</span><span class="category-label">' + cat.name + '</span>';
            btn.addEventListener('click', () => {
                state.category = cat.name;
                state.spillFlag = false;
                document.getElementById('selectedCategoryLine').innerHTML =
                    '<span class="emoji">' + cat.emoji + '</span><span>' + cat.name + '</span>';
                if (cat.name === 'Посылка') {
                    state.itemText = null;
                    photoBackTarget = 'screenCategory';
                    clearPhotoMsg();
                    showScreen('screenPhoto');
                } else {
                    itemNameInput.value = '';
                    itemNameMsg.textContent = '';
                    itemNameMsg.className = 'msg';
                    document.getElementById('spillBtn').style.display = (cat.name === 'Бытовая химия') ? 'block' : 'none';
                    showScreen('screenItemName');
                }
            });
            categoryGrid.appendChild(btn);
        });
    }

    // ---------- Wizard step 2: item name ----------
    function validateItemName() {
        const val = itemNameInput.value.trim();
        if (!val) {
            itemNameMsg.textContent = 'Введите наименование.';
            itemNameMsg.className = 'msg is-error';
            return false;
        }
        state.itemText = val;
        state.noShkFixationLocked = true;
        itemNameMsg.textContent = '';
        itemNameMsg.className = 'msg';
        return true;
    }

    function submitItemName() {
        if (!validateItemName()) return;
        state.spillFlag = false;
        photoBackTarget = 'screenItemName';
        clearPhotoMsg();
        showScreen('screenPhoto');
    }
    document.getElementById('itemNameNextBtn').addEventListener('click', submitItemName);
    itemNameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitItemName(); });
    document.getElementById('backToCategoryBtn').addEventListener('click', () => showScreen('screenCategory'));

    document.getElementById('spillBtn').addEventListener('click', () => {
        if (!validateItemName()) return;
        state.spillFlag = true;
        if (state.area === 'Маркетплейс') {
            showScreen('screenTakeToHub');
            return;
        }
        photoBackTarget = 'screenItemName';
        clearPhotoMsg();
        showScreen('screenPhoto');
    });

    // ---------- Wizard step 3: photo ----------
    const photoInput = document.getElementById('photoInput');
    const photoMsg = document.getElementById('photoMsg');
    const photoPickBtn = document.getElementById('photoPickBtn');
    function clearPhotoMsg() {
        photoMsg.textContent = '';
        photoMsg.className = 'msg';
    }
    document.getElementById('backToNameBtn').addEventListener('click', () => showScreen(photoBackTarget));

    photoPickBtn.addEventListener('click', () => photoInput.click());
    photoInput.addEventListener('change', () => {
        const file = photoInput.files[0];
        if (file) handlePhoto(file);
    });

    async function handlePhoto(rawFile) {
        // Honeypot: bots fill every field, real users never see or fill this one.
        if (document.getElementById('c_addr_2').value) return;

        photoPickBtn.disabled = true;
        photoMsg.className = 'msg';
        photoMsg.textContent = '';

        // Check jsQR availability before spending an upload on a Шредер
        // submission that can't proceed to the scan step anyway.
        if (needsStickerFlow() && typeof jsQR === 'undefined') {
            photoMsg.textContent = 'Не удалось загрузить сканер QR. Проверьте подключение к интернету и обновите страницу.';
            photoMsg.className = 'msg is-error';
            photoPickBtn.disabled = false;
            photoInput.value = '';
            return;
        }

        try {
            photoMsg.textContent = 'Сжимаем фото...';
            const file = await compressImage(rawFile);
            if (file.size > 8 * 1024 * 1024) {
                photoMsg.textContent = 'Фото слишком большое (максимум 8 МБ).';
                photoMsg.className = 'msg is-error';
                return;
            }
            const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
            const photoPath = createIntakePhotoPath(ext);

            await withRetry(3, 'Загрузка фото', (m) => { photoMsg.textContent = m; }, async () => {
                photoMsg.textContent = 'Загрузка фото...';
                const { error } = await supabaseClient.storage
                    .from('intake-photos')
                    .upload(photoPath, file, { contentType: file.type || 'image/jpeg' });
                if (error) throw error;
            });

            state.photoPath = photoPath;

            if (needsStickerFlow()) {
                showScreen('screenStickerScan');
                startQrScan();
            } else {
                await finalizeSubmit(photoMsg);
            }
        } catch (err) {
            photoMsg.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            photoMsg.className = 'msg is-error';
        } finally {
            photoPickBtn.disabled = false;
            photoInput.value = '';
        }
    }

    // ---------- Wizard step 4 (Шредер only): sticker QR scan ----------
    const stickerMsg = document.getElementById('stickerMsg');

    function stopQrScan() {
        qrScanCancelled = true;
        if (qrAnimFrame) {
            cancelAnimationFrame(qrAnimFrame);
            qrAnimFrame = null;
        }
        if (qrStream) {
            qrStream.getTracks().forEach((t) => t.stop());
            qrStream = null;
        }
    }

    async function startQrScan() {
        qrScanCancelled = false;
        stickerMsg.textContent = '';
        stickerMsg.className = 'msg';
        if (typeof jsQR === 'undefined') {
            stickerMsg.textContent = 'Не удалось загрузить сканер QR. Проверьте подключение к интернету и обновите страницу.';
            stickerMsg.className = 'msg is-error';
            return;
        }
        const video = document.getElementById('qrVideo');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            if (qrScanCancelled) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }
            qrStream = stream;
            video.srcObject = qrStream;
            await video.play();
            if (qrScanCancelled) return;
            qrAnimFrame = requestAnimationFrame(scanQrFrame);
        } catch (err) {
            if (qrScanCancelled) return;
            stickerMsg.textContent = 'Не удалось открыть камеру: ' + (err.message || 'нет доступа');
            stickerMsg.className = 'msg is-error';
        }
    }

    function scanQrFrame() {
        const video = document.getElementById('qrVideo');
        const canvas = document.getElementById('qrCanvas');
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code && code.data) {
                // Our stickers are generated by shk_generator.js, whose
                // codes always start with "*" -- anything else is a
                // random/unrelated QR someone pointed the camera at, not
                // one of our stickers. Reject it and keep scanning
                // instead of saving a garbage sticker_code.
                if (code.data.charAt(0) !== '*') {
                    stickerMsg.textContent = 'Это не наш стикер (должен начинаться с «*»). Отсканируйте стикер, выданный складом.';
                    stickerMsg.className = 'msg is-error';
                    qrAnimFrame = requestAnimationFrame(scanQrFrame);
                    return;
                }
                stopQrScan();
                state.stickerCode = code.data;
                document.getElementById('backToPhotoFromScanBtn').disabled = true;
                finalizeSubmit(stickerMsg);
                return;
            }
        }
        qrAnimFrame = requestAnimationFrame(scanQrFrame);
    }

    document.getElementById('backToPhotoFromScanBtn').addEventListener('click', () => {
        stopQrScan();
        clearPhotoMsg();
        showScreen('screenPhoto');
    });

    document.getElementById('retryQrScanBtn').addEventListener('click', () => startQrScan());

    async function finalizeSubmit(msgEl) {
        try {
            const shift = computeShift();

            // For shift-box items (no sticker), log into the box FIRST so
            // the returned box_id can be stamped onto the submission row
            // itself -- that's the only precise link between a row and
            // the exact box it landed in (matching by area/shift/date
            // alone is ambiguous once a box has been through "Принесено"
            // mid-shift, or against a manually-created box sharing the
            // same triple). Non-fatal: a failed call here just leaves
            // box_id null, same as before this call existed.
            let boxId = null;
            if (!state.stickerCode) {
                const { data: rpcData, error: rpcError } = await supabaseClient.rpc('wms_no_shk_box_log_item', {
                    p_area: state.area,
                    p_shift_date: shift.date,
                    p_shift_type: shift.type,
                    p_full_name: state.fullName,
                });
                if (rpcError) {
                    console.warn('wms_no_shk_box_log_item failed:', rpcError);
                } else if (rpcData && rpcData[0]) {
                    boxId = rpcData[0].box_id;
                }
            }

            // intake_submissions is insert-only for anon (no SELECT grant --
            // see this repo's access-model notes), and Postgres' INSERT ...
            // RETURNING needs SELECT privilege even via PostgREST's
            // .select() chaining, so the id can't be read back after
            // inserting. Generate it client-side instead, overriding the
            // column's own gen_random_uuid() default, so it's known
            // up-front for the sticker-history write below.
            const submissionId = crypto.randomUUID();
            await withRetry(3, 'Сохранение', (m) => { msgEl.textContent = m; }, async () => {
                msgEl.textContent = 'Сохранение...';
                const { error } = await supabaseClient
                    .from('intake_submissions')
                    .insert({
                        id: submissionId,
                        item_text: state.itemText,
                        employee_id: Number(state.employeeId),
                        full_name: state.fullName,
                        area: state.area,
                        item_type: state.itemType,
                        category: state.category,
                        photo_path: state.photoPath,
                        sticker_code: state.stickerCode,
                        shift_date: shift.date,
                        shift_type: shift.type,
                        no_shk_bucket: computeNoShkBucket(),
                        box_id: boxId,
                    });
                if (error) throw error;
                // Non-fatal: the sticker itself is already saved on the
                // row above either way, this just feeds the assignment
                // history (see wms_no_shk_sticker_events).
                if (state.stickerCode) {
                    const { error: historyError } = await supabaseClient
                        .from('wms_no_shk_sticker_events')
                        .insert({
                            intake_submission_id: submissionId,
                            sticker_code: state.stickerCode,
                            source: 'form',
                            actor_employee_id: state.employeeId != null ? String(state.employeeId) : null,
                            actor_name: state.fullName,
                            payload: { note: 'Присвоен стикер к товару «Без ШК»' },
                        });
                    if (historyError) console.warn('sticker history insert failed:', historyError);
                }
            });
            state.noShkFixationLocked = false;
            const scanBackBtn = document.getElementById('backToPhotoFromScanBtn');
            if (scanBackBtn) scanBackBtn.disabled = false;
            if (state.stickerCode) {
                showScreen('screenStickerSaved');
            } else {
                showScreen('screenSuccess');
            }
        } catch (err) {
            msgEl.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            msgEl.className = 'msg is-error';
            const scanBackBtn = document.getElementById('backToPhotoFromScanBtn');
            if (scanBackBtn) scanBackBtn.disabled = false;
        }
    }

    document.getElementById('againBtn').addEventListener('click', () => {
        state.itemType = null;
        state.category = null;
        state.itemText = null;
        state.photoPath = null;
        state.stickerCode = null;
        state.spillFlag = false;
        state.noShkFixationLocked = false;
        showScreen('screenEntryType');
    });

    // ---------- Shift-box closing (end-of-shift, 19:30+) ----------
    let shiftCloseReturnTo = 'screenItemType';
    let shiftCloseBoxId = null;
    let shiftCloseBoxNumber = null;
    let shiftCloseBoxTotalItems = null;
    let shiftCloseShift = null;

    // Best-effort "show the QR on the warehouse display" signal for
    // display.html (WMSplus-main) -- a Realtime Broadcast, not a table
    // write, since there's nothing here worth persisting: it's a one-off
    // "someone just tapped Закрыть короб" heads-up, not state. Subscribed
    // once at page load (not lazily on first tap) so it's already
    // connected by the time the button is actually pressed. If the display
    // page happens to be offline or the broadcast is missed, nothing here
    // is affected -- the physical QR sticker in the revision office still
    // works exactly as before.
    const displayBroadcastChannel = supabaseClient.channel('shift_close_display');
    let displayBroadcastReady = false;
    displayBroadcastChannel.subscribe((status) => { displayBroadcastReady = status === 'SUBSCRIBED'; });
    function notifyDisplayShowQr() {
        if (!displayBroadcastReady) return;
        void displayBroadcastChannel.send({
            type: 'broadcast',
            event: 'show_qr',
            payload: { area: state.area, box_number: shiftCloseBoxNumber, total_items: shiftCloseBoxTotalItems },
        });
    }

    document.querySelectorAll('[data-shift-counter]').forEach((el) => {
        el.addEventListener('click', () => {
            if (!el.classList.contains('is-tappable')) return;
            const active = screens.find((s) => s.classList.contains('is-active'));
            if (active) shiftCloseReturnTo = active.id;
            void openShiftCloseList();
        });
    });

    // Lists every box outside ОПП for the area: older (previous-shift) boxes
    // are always listed, ready to close any time -- they're the ones that
    // were "still not brought in". The box actively forming for the CURRENT
    // shift is included only once isCurrentShiftBoxUnlocked() opens (last 30
    // minutes of that shift), same as the old single-box flow's gate, just
    // now scoped to one row instead of gating the whole plate.
    async function openShiftCloseList() {
        showScreen('screenShiftCloseList');
        const container = document.getElementById('shiftCloseListContainer');
        const msg = document.getElementById('shiftCloseListMsg');
        container.innerHTML = '';
        msg.textContent = 'Загружаю...';
        msg.className = 'msg';

        const { data, error } = await supabaseClient
            .from('wms_no_shk_boxes')
            .select('id,total_items,box_number,shift_date,shift_type')
            .eq('area', state.area)
            .eq('outside_opp', true)
            .order('shift_date', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) {
            msg.textContent = 'Не удалось загрузить список: ' + error.message;
            msg.className = 'msg is-error';
            return;
        }

        const shift = computeShift();
        const now = new Date();
        const boxes = (data || []).filter((box) => {
            const isCurrentShiftBox = box.shift_date === shift.date && box.shift_type === shift.type;
            return !isCurrentShiftBox || isCurrentShiftBoxUnlocked(now);
        });

        if (!boxes.length) {
            msg.textContent = 'Нечего закрывать.';
            return;
        }
        msg.textContent = '';
        boxes.forEach((box) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'shift-close-list-item';
            item.textContent = 'Короб №' + box.box_number + ' — ' + box.total_items + ' шт. — ' +
                formatDateShortClose(box.shift_date) + ', ' + (box.shift_type === 'Ночная' ? 'ночная смена' : 'дневная смена');
            item.addEventListener('click', () => openShiftCloseConfirm(box));
            container.appendChild(item);
        });
    }

    document.getElementById('backFromCloseListBtn').addEventListener('click', () => {
        showScreen(shiftCloseReturnTo);
    });

    // Confirmation screen for one specific box chosen from the list --
    // reuses the box data the list already fetched, no re-query needed.
    function openShiftCloseConfirm(box) {
        shiftCloseBoxId = box.id;
        shiftCloseBoxNumber = box.box_number;
        shiftCloseBoxTotalItems = box.total_items;
        // Read the persisted shift_date/shift_type off the chosen row itself,
        // not a fresh computeShift() call -- this can't drift after the QR
        // scan/printing spans past a shift boundary.
        shiftCloseShift = { date: box.shift_date, type: box.shift_type };
        showScreen('screenShiftClose');
        const countLine = document.getElementById('shiftCloseCount');
        const startBtn = document.getElementById('shiftCloseStartBtn');
        const msg = document.getElementById('shiftCloseMsg');
        msg.textContent = '';
        msg.className = 'msg';
        countLine.textContent = 'За смену зафиксировано: ' + box.total_items;
        startBtn.style.display = '';
    }

    document.getElementById('backToListFromCloseBtn').addEventListener('click', () => {
        showScreen('screenShiftCloseList');
    });

    document.getElementById('shiftCloseStartBtn').addEventListener('click', () => {
        showScreen('screenShiftCloseQr');
        startCloseQrScan();
        notifyDisplayShowQr();
    });

    // ---------- QR scan for revision-office location check (shift-box closing) ----------
    function formatDateShortClose(isoDate) {
        const parts = String(isoDate).split('-');
        if (parts.length !== 3) return String(isoDate);
        return parts[2] + '.' + parts[1] + '.' + parts[0].slice(2);
    }

    function addDaysClose(isoDate, days) {
        const d = new Date(isoDate + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + days);
        return d.toISOString().slice(0, 10);
    }

    let boxLabelTemplateForClose = null;
    let kgtLabelTemplate = null;
    // Re-entrancy guard: a double-fire (e.g. a retried QR scan that wasn't
    // properly stopped) must not start a second overlapping print run.
    let shiftClosePrintInFlight = false;

    async function loadCloseTemplates() {
        if (!boxLabelTemplateForClose) {
            const { data } = await supabaseClient.from('print_label_templates').select('id,width_mm,height_mm,elements').eq('name', 'Короб «Без ШК»').maybeSingle();
            boxLabelTemplateForClose = data || null;
        }
        if (!kgtLabelTemplate) {
            const { data } = await supabaseClient.from('print_label_templates').select('id,width_mm,height_mm,elements').eq('name', 'КГТ «Без ШК»').maybeSingle();
            kgtLabelTemplate = data || null;
        }
    }

    async function finishShiftClosePrint(anyFailed, msg, retryBtn) {
        if (anyFailed) {
            msg.textContent = 'Не всё получилось. Проверьте принтер и подключение, попробуйте ещё раз.';
            msg.className = 'msg is-error';
            retryBtn.style.display = '';
            return;
        }
        const { error } = await supabaseClient.from('wms_no_shk_boxes').update({ outside_opp: false }).eq('id', shiftCloseBoxId);
        if (error) {
            msg.textContent = 'Стикеры напечатаны, но не удалось закрыть короб: ' + error.message;
            msg.className = 'msg is-error';
            retryBtn.style.display = '';
            return;
        }
        msg.textContent = 'Готово! Короб закрыт.';
        msg.className = 'msg';
        setTimeout(() => { showScreen('screenEntryType'); }, 1500);
    }

    async function runShiftClosePrint() {
        // Re-entrancy guard: a stray double-trigger (e.g. an imperfectly
        // stopped QR scanner detecting the same code twice) must be a no-op
        // rather than starting a second overlapping print run.
        if (shiftClosePrintInFlight) return;
        shiftClosePrintInFlight = true;
        try {
            showScreen('screenShiftClosePrint');
            const list = document.getElementById('shiftClosePrintList');
            const msg = document.getElementById('shiftClosePrintMsg');
            const retryBtn = document.getElementById('shiftClosePrintRetryBtn');
            retryBtn.style.display = 'none';
            msg.textContent = '';
            msg.className = 'msg';
            list.textContent = 'Готовлю печать...';

            await loadCloseTemplates();
            if (!boxLabelTemplateForClose) {
                list.textContent = '';
                msg.textContent = 'Шаблон этикетки «Короб «Без ШК»» не найден.';
                msg.className = 'msg is-error';
                retryBtn.style.display = '';
                return;
            }

            const { data: contentRows, error: contentsError } = await supabaseClient.rpc('wms_no_shk_box_contents', { p_box_id: shiftCloseBoxId });
            if (contentsError) {
                list.textContent = '';
                msg.textContent = 'Не удалось прочитать содержимое короба: ' + contentsError.message;
                msg.className = 'msg is-error';
                retryBtn.style.display = '';
                return;
            }
            const { kgtItems } = partitionBoxContents(contentRows || []);
            if (kgtItems.length && !kgtLabelTemplate) {
                list.textContent = '';
                msg.textContent = 'Шаблон этикетки «КГТ «Без ШК»» не найден.';
                msg.className = 'msg is-error';
                retryBtn.style.display = '';
                return;
            }

            const dateLine1 = formatDateShortClose(shiftCloseShift.date);
            const dateLine2 = shiftCloseShift.type === 'Ночная' ? formatDateShortClose(addDaysClose(shiftCloseShift.date, 1)) : '';

            const jobsToCreate = [{
                label: 'Короб',
                template: boxLabelTemplateForClose,
                data: {
                    box_code: 'WMSP.BOX.' + String(shiftCloseBoxNumber).padStart(5, '0'),
                    box_number: String(shiftCloseBoxNumber),
                    box_type: 'Короб',
                    area: state.area,
                    date_line1: dateLine1,
                    date_line2: dateLine2,
                    shift: shiftCloseShift.type === 'Ночная' ? 'Ночь' : 'День',
                },
            }];
            // item_text is free text up to 2000 chars; wrapping/truncation to
            // fit the label is handled by print-tspl.js itself (the "name"
            // field's wrap_width_mm/max_lines in the template), so the raw
            // text goes through unmodified here.
            kgtItems.forEach((item, i) => {
                jobsToCreate.push({
                    label: 'КГТ ' + (i + 1) + ' из ' + kgtItems.length,
                    template: kgtLabelTemplate,
                    data: { name: item.item_text, area: state.area, date_line1: dateLine1, date_line2: dateLine2 },
                });
            });

            list.innerHTML = '';
            const jobRows = jobsToCreate.map((j) => {
                const row = document.createElement('div');
                row.textContent = j.label + ': в очереди...';
                list.appendChild(row);
                return { ...j, rowEl: row };
            });

            msg.textContent = 'Печатаю...';
            const results = await Promise.all(jobRows.map((job) => printOneJob(job)));
            const anyFailed = results.some((r) => !r.ok);
            void finishShiftClosePrint(anyFailed, msg, retryBtn);
        } finally {
            shiftClosePrintInFlight = false;
        }
    }

    // How long to wait for Realtime to report a terminal print_jobs status
    // before giving up and checking once by hand -- covers the print-bridge
    // process not running at all, or the Realtime connection dropping
    // silently after a successful insert (neither raises a subscribe error).
    const PRINT_JOB_SAFETY_TIMEOUT_MS = 75000;

    async function printOneJob(job) {
        const jobId = crypto.randomUUID();
        const tspl = buildTsplPayloadBase64(job.template, job.data);
        return new Promise((resolve) => {
            let settled = false;
            let inserted = false;
            let safetyTimer = null;

            function settle(result) {
                if (settled) return;
                settled = true;
                if (safetyTimer) {
                    clearTimeout(safetyTimer);
                    safetyTimer = null;
                }
                supabaseClient.removeChannel(channel);
                resolve(result);
            }

            const channel = supabaseClient
                .channel('shift_close_print_job_' + jobId)
                .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'print_jobs', filter: 'id=eq.' + jobId }, (payload) => {
                    const row = payload.new;
                    if (row.status !== 'printed' && row.status !== 'failed') return;
                    job.rowEl.textContent = job.label + ': ' + (row.status === 'printed' ? 'напечатано ✓' : 'ошибка (' + (row.error_message || 'неизвестная ошибка') + ')');
                    settle({ ok: row.status === 'printed' });
                })
                .subscribe(async (status) => {
                    if (status === 'SUBSCRIBED') {
                        if (inserted) return;
                        inserted = true;
                        const { error } = await supabaseClient
                            .from('print_jobs')
                            .insert({ id: jobId, template_id: job.template.id, data: job.data, tspl, created_by: state.employeeId != null ? String(state.employeeId) : null });
                        if (error) {
                            job.rowEl.textContent = job.label + ': ошибка постановки в очередь (' + error.message + ')';
                            settle({ ok: false });
                        } else {
                            job.rowEl.textContent = job.label + ': печатаю...';
                        }
                        return;
                    }
                    // Any other status (CHANNEL_ERROR, TIMED_OUT, CLOSED, or the
                    // connection just dropping) means we'll never hear about a
                    // status change over Realtime -- fail this job rather than
                    // hang forever. The safety-timeout below is the backstop for
                    // the case where the connection drops *silently* instead
                    // (no status callback fires at all).
                    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                        job.rowEl.textContent = job.label + ': ошибка подписки на статус: ' + status;
                        settle({ ok: false });
                    }
                });

            safetyTimer = setTimeout(async () => {
                if (settled) return;
                const { data, error } = await supabaseClient
                    .from('print_jobs')
                    .select('status,error_message')
                    .eq('id', jobId)
                    .maybeSingle();
                if (settled) return; // settled via Realtime while this query was in flight
                if (!error && data && data.status === 'printed') {
                    job.rowEl.textContent = job.label + ': напечатано ✓';
                    settle({ ok: true });
                } else {
                    const reason = (!error && data && data.status === 'failed' && data.error_message)
                        ? data.error_message
                        : 'нет ответа от принтера дольше 75 секунд';
                    job.rowEl.textContent = job.label + ': ошибка (' + reason + ')';
                    settle({ ok: false });
                }
            }, PRINT_JOB_SAFETY_TIMEOUT_MS);
        });
    }

    document.getElementById('shiftClosePrintRetryBtn').addEventListener('click', () => {
        void runShiftClosePrint();
    });

    // Escape hatch if printing is genuinely stuck (e.g. print-bridge down and
    // the 75s safety timeout hasn't fired yet). Does NOT flip outside_opp --
    // any jobs already queued are left as-is; retrying the whole close flow
    // later just creates additional print_jobs rows (the same accepted
    // duplicate-print trade-off already documented for the failure path).
    document.getElementById('backFromShiftClosePrintBtn').addEventListener('click', () => {
        showScreen('screenShiftClose');
    });

    const closeQrMsg = document.getElementById('closeQrMsg');
    let closeQrStream = null;
    let closeQrAnimFrame = null;
    let closeQrScanCancelled = false;

    function stopCloseQrScan() {
        closeQrScanCancelled = true;
        if (closeQrAnimFrame) {
            cancelAnimationFrame(closeQrAnimFrame);
            closeQrAnimFrame = null;
        }
        if (closeQrStream) {
            closeQrStream.getTracks().forEach((t) => t.stop());
            closeQrStream = null;
        }
    }

    async function startCloseQrScan() {
        // Stop any scan already in flight first -- otherwise retrying after a
        // failed scan (tapping "Попробовать снова") starts a second camera
        // stream + rAF loop on top of the first, risking the same QR being
        // detected twice (double print + double close).
        stopCloseQrScan();
        closeQrScanCancelled = false;
        closeQrMsg.textContent = '';
        closeQrMsg.className = 'msg';
        if (typeof jsQR === 'undefined') {
            closeQrMsg.textContent = 'Не удалось загрузить сканер QR. Проверьте подключение к интернету и обновите страницу.';
            closeQrMsg.className = 'msg is-error';
            return;
        }
        const video = document.getElementById('closeQrVideo');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            if (closeQrScanCancelled) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }
            closeQrStream = stream;
            video.srcObject = closeQrStream;
            await video.play();
            if (closeQrScanCancelled) return;
            closeQrAnimFrame = requestAnimationFrame(scanCloseQrFrame);
        } catch (err) {
            if (closeQrScanCancelled) return;
            closeQrMsg.textContent = 'Не удалось открыть камеру: ' + (err.message || 'нет доступа');
            closeQrMsg.className = 'msg is-error';
        }
    }

    function scanCloseQrFrame() {
        const video = document.getElementById('closeQrVideo');
        const canvas = document.getElementById('closeQrCanvas');
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code && code.data) {
                if (code.data !== SHIFT_CLOSE_QR_VALUE) {
                    closeQrMsg.textContent = 'Это не тот QR-код. Отсканируйте QR в кабинете ревизии.';
                    closeQrMsg.className = 'msg is-error';
                    closeQrAnimFrame = requestAnimationFrame(scanCloseQrFrame);
                    return;
                }
                stopCloseQrScan();
                void runShiftClosePrint();
                return;
            }
        }
        closeQrAnimFrame = requestAnimationFrame(scanCloseQrFrame);
    }

    document.getElementById('backToCloseFromQrBtn').addEventListener('click', () => {
        stopCloseQrScan();
        showScreen('screenShiftClose');
    });

    document.getElementById('retryCloseQrScanBtn').addEventListener('click', () => startCloseQrScan());

    // ---------- Entry-type sub-flows: 2 ШК / Пустая упаковка (write to 2shk_rep) ----------
    function isDigitsOnly(v) {
        return /^\d+$/.test(v);
    }

    function buildPublicPhotoUrl(path) {
        return 'https://bgphllmzmlwurfnbagho.supabase.co/storage/v1/object/public/intake-photos/' + path;
    }

    async function uploadCompressedPhoto(rawFile, onStatus) {
        onStatus('Сжимаем фото...');
        const file = await compressImage(rawFile);
        if (file.size > 8 * 1024 * 1024) {
            throw new Error('Фото слишком большое (максимум 8 МБ).');
        }
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const path = createIntakePhotoPath(ext);
        await withRetry(3, 'Загрузка фото', onStatus, async () => {
            onStatus('Загрузка фото...');
            const { error } = await supabaseClient.storage
                .from('intake-photos')
                .upload(path, file, { contentType: file.type || 'image/jpeg' });
            if (error) throw error;
        });
        return path;
    }

    const shkCorrectInput = document.getElementById('shkCorrectInput');
    const shkWrongInput = document.getElementById('shkWrongInput');
    const photo2ShkInput = document.getElementById('photo2ShkInput');
    const photo2ShkPickBtn = document.getElementById('photo2ShkPickBtn');
    const photo2ShkInput2 = document.getElementById('photo2ShkInput2');
    const photo2ShkPickBtn2 = document.getElementById('photo2ShkPickBtn2');
    const shk2Msg = document.getElementById('shk2Msg');
    let shk2FirstPhotoPath = null;

    function resetShk2Photos() {
        shk2FirstPhotoPath = null;
        photo2ShkPickBtn.disabled = false;
        photo2ShkPickBtn.textContent = '📷 Добавьте фото 1';
        photo2ShkPickBtn2.style.display = 'none';
        photo2ShkPickBtn2.disabled = false;
    }

    photo2ShkPickBtn.addEventListener('click', () => {
        const correct = shkCorrectInput.value.trim();
        const wrong = shkWrongInput.value.trim();
        if (!isDigitsOnly(correct) || !isDigitsOnly(wrong)) {
            shk2Msg.textContent = 'ШК должен состоять только из цифр.';
            shk2Msg.className = 'msg is-error';
            return;
        }
        shk2Msg.textContent = '';
        shk2Msg.className = 'msg';
        photo2ShkInput.click();
    });

    photo2ShkInput.addEventListener('change', () => {
        const file = photo2ShkInput.files[0];
        if (file) void handleFirstPhoto2Shk(file);
    });

    async function handleFirstPhoto2Shk(rawFile) {
        if (document.getElementById('c_addr_2').value) return;
        photo2ShkPickBtn.disabled = true;
        shk2Msg.className = 'msg';
        try {
            shk2FirstPhotoPath = await uploadCompressedPhoto(rawFile, (m) => { shk2Msg.textContent = m; });
            photo2ShkPickBtn.textContent = '✓ Фото 1 добавлено';
            shk2Msg.textContent = 'Теперь добавьте второе фото.';
            shk2Msg.className = 'msg';
            photo2ShkPickBtn2.style.display = '';
        } catch (err) {
            shk2Msg.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            shk2Msg.className = 'msg is-error';
            photo2ShkPickBtn.disabled = false;
        } finally {
            photo2ShkInput.value = '';
        }
    }

    photo2ShkPickBtn2.addEventListener('click', () => photo2ShkInput2.click());

    photo2ShkInput2.addEventListener('change', () => {
        const file = photo2ShkInput2.files[0];
        if (file) submit2Shk(file);
    });

    async function submit2Shk(rawFile) {
        if (document.getElementById('c_addr_2').value) return;
        const correct = shkCorrectInput.value.trim();
        const wrong = shkWrongInput.value.trim();
        photo2ShkPickBtn2.disabled = true;
        shk2Msg.className = 'msg';
        try {
            const path2 = await uploadCompressedPhoto(rawFile, (m) => { shk2Msg.textContent = m; });
            await withRetry(3, 'Сохранение', (m) => { shk2Msg.textContent = m; }, async () => {
                shk2Msg.textContent = 'Сохранение...';
                const { error } = await supabaseClient.from('2shk_rep').insert({
                    shk1: correct,
                    shk2: wrong,
                    eventtype: 'Два ШК',
                    media: buildPublicPhotoUrl(shk2FirstPhotoPath),
                    media2: buildPublicPhotoUrl(path2),
                    wh_id: '50144199',
                });
                if (error) throw error;
            });
            showScreen('screenSuccess');
        } catch (err) {
            shk2Msg.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            shk2Msg.className = 'msg is-error';
        } finally {
            photo2ShkPickBtn2.disabled = false;
            photo2ShkInput2.value = '';
        }
    }

    const shkEmptyInput = document.getElementById('shkEmptyInput');
    const photoEmptyInput = document.getElementById('photoEmptyInput');
    const photoEmptyPickBtn = document.getElementById('photoEmptyPickBtn');
    const photoEmptyInput2 = document.getElementById('photoEmptyInput2');
    const photoEmptyPickBtn2 = document.getElementById('photoEmptyPickBtn2');
    const emptyMsg = document.getElementById('emptyMsg');
    let emptyFirstPhotoPath = null;

    function resetEmptyPhotos() {
        emptyFirstPhotoPath = null;
        photoEmptyPickBtn.disabled = false;
        photoEmptyPickBtn.textContent = '📷 Добавьте фото 1';
        photoEmptyPickBtn2.style.display = 'none';
        photoEmptyPickBtn2.disabled = false;
    }

    photoEmptyPickBtn.addEventListener('click', () => {
        const shk = shkEmptyInput.value.trim();
        if (!isDigitsOnly(shk)) {
            emptyMsg.textContent = 'ШК должен состоять только из цифр.';
            emptyMsg.className = 'msg is-error';
            return;
        }
        emptyMsg.textContent = '';
        emptyMsg.className = 'msg';
        photoEmptyInput.click();
    });

    photoEmptyInput.addEventListener('change', () => {
        const file = photoEmptyInput.files[0];
        if (file) void handleFirstPhotoEmpty(file);
    });

    async function handleFirstPhotoEmpty(rawFile) {
        if (document.getElementById('c_addr_2').value) return;
        photoEmptyPickBtn.disabled = true;
        emptyMsg.className = 'msg';
        try {
            emptyFirstPhotoPath = await uploadCompressedPhoto(rawFile, (m) => { emptyMsg.textContent = m; });
            photoEmptyPickBtn.textContent = '✓ Фото 1 добавлено';
            emptyMsg.textContent = 'Теперь добавьте второе фото.';
            emptyMsg.className = 'msg';
            photoEmptyPickBtn2.style.display = '';
        } catch (err) {
            emptyMsg.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            emptyMsg.className = 'msg is-error';
            photoEmptyPickBtn.disabled = false;
        } finally {
            photoEmptyInput.value = '';
        }
    }

    photoEmptyPickBtn2.addEventListener('click', () => photoEmptyInput2.click());

    photoEmptyInput2.addEventListener('change', () => {
        const file = photoEmptyInput2.files[0];
        if (file) submitEmptyPackage(file);
    });

    async function submitEmptyPackage(rawFile) {
        if (document.getElementById('c_addr_2').value) return;
        const shk = shkEmptyInput.value.trim();
        photoEmptyPickBtn2.disabled = true;
        emptyMsg.className = 'msg';
        try {
            const path2 = await uploadCompressedPhoto(rawFile, (m) => { emptyMsg.textContent = m; });
            await withRetry(3, 'Сохранение', (m) => { emptyMsg.textContent = m; }, async () => {
                emptyMsg.textContent = 'Сохранение...';
                const { error } = await supabaseClient.from('2shk_rep').insert({
                    shk1: shk,
                    shk2: ' ',
                    eventtype: 'Пустая упаковка',
                    media: buildPublicPhotoUrl(emptyFirstPhotoPath),
                    media2: buildPublicPhotoUrl(path2),
                    wh_id: '50144199',
                });
                if (error) throw error;
            });
            showScreen('screenSuccess');
        } catch (err) {
            emptyMsg.textContent = 'Не получилось отправить (проверьте связь и попробуйте ещё раз): ' + (err.message || 'ошибка сети');
            emptyMsg.className = 'msg is-error';
        } finally {
            photoEmptyPickBtn2.disabled = false;
            photoEmptyInput2.value = '';
        }
    }

    setInterval(updateShiftHeaders, 60000);

    async function bootstrapAuth() {
        state.pendingScreen = window.location.hash === '#violations'
            ? 'screenViolations'
            : window.location.hash === '#passes'
                ? 'screenPasses'
                : window.location.hash === '#notifications'
                    ? 'screenNotificationInbox'
                : 'screenHome';
        showScreen('screenBoot');
        try {
            const { data: sessionData } = await supabaseClient.auth.getSession();
            if (!sessionData?.session) {
                clearProfile();
                showScreen('screenAuth');
                return;
            }
            await loadProfileForSession(sessionData.session);
            await showAuthenticatedStart();
        } catch (error) {
            console.warn('mobile auth bootstrap failed:', error);
            await supabaseClient.auth.signOut();
            clearProfile();
            setAuthMessage('Сессия завершена. Войдите снова.', true);
            showScreen('screenAuth');
        }
    }

    const taskBoard = window.WmsTaskBoard.connect({
        client: supabaseClient,
        getArea: () => state.area,
        canReadAllTasks: () => hasMobileFeatureAccess(MOBILE_TASK_BOARD_ACCESS),
        openScreen: openProtectedScreen,
    });
    const boardSchedules = window.WmsBoardSchedules.connect({ client: supabaseClient, openScreen: openProtectedScreen });
    if (tabletTaskBoard) {
        document.title = 'Доска задач WMS+';
        document.getElementById('authTitle').textContent = 'Вход на доску задач';
        document.getElementById('mobileAccessDeniedText').textContent = 'Для входа нужны доступы «Мобильное приложение» и «Доска задач». Обратитесь к руководителю смены.';
    }

    supabaseClient.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
            clearProfile();
            showScreen('screenAuth');
        }
    });

    void bootstrapAuth();
})();
