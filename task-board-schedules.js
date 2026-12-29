// Schedules are workspace-wide and managed through the tablet board permission.
window.WmsBoardSchedules = {
    connect({ client, openScreen }) {
        const element = id => document.getElementById(id);
        const form = element('taskScheduleForm');
        const list = element('taskSchedulesList');
        const listStatus = element('taskSchedulesStatus');
        const formStatus = element('taskScheduleFormStatus');
        const submit = element('saveTaskScheduleBtn');
        const dayInputs = Array.from(form.querySelectorAll('[name="weekday"]'));
        const weekdayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
        let activeScreen = '';
        let userId = null;
        let loadVersion = 0;
        let currentRule = null;

        function edit(rule) {
            if (activeScreen !== 'screenTaskSchedules' || !userId) return;
            currentRule = { id: rule?.id || crypto.randomUUID(), revision: rule?.revision || 0, saving: false };
            form.reset();
            element('taskScheduleTitle').textContent = rule ? 'Редактировать расписание' : 'Новое расписание';
            form.elements.title.value = rule?.title || '';
            form.elements.description.value = rule?.description || '';
            form.elements.priority.value = rule?.priority || 'medium';
            form.elements.publishTime.value = rule?.publish_time.slice(0, 5) || '';
            form.elements.minutes.value = rule?.completion_minutes || '60';
            form.elements.enabled.checked = rule?.enabled ?? true;
            dayInputs.forEach(input => { input.checked = rule ? rule.weekdays.includes(Number(input.value)) : true; });
            formStatus.textContent = '';
            submit.disabled = false;
            openScreen('screenTaskScheduleForm');
        }

        function ruleRow(rule) {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'task-schedule-row';
            const name = document.createElement('strong');
            name.textContent = rule.title;
            const days = rule.weekdays.length === 7 ? 'Каждый день'
                : weekdayNames.filter((_, index) => rule.weekdays.includes(index + 1)).join(', ');
            const detail = document.createElement('span');
            detail.textContent = days + ' · ' + rule.publish_time.slice(0, 5) + ' МСК'
                + (rule.enabled ? '' : ' · Выключено');
            row.append(name, detail);
            row.addEventListener('click', () => edit(rule));
            return row;
        }

        async function loadRules() {
            const version = ++loadVersion;
            list.replaceChildren();
            listStatus.textContent = 'Загружаем расписание…';
            try {
                const { data, error } = await client.from('wms_board_task_schedules')
                    .select('id,title,description,priority,weekdays,publish_time,completion_minutes,enabled,revision')
                    .order('title').order('id');
                if (error) throw error;
                if (version !== loadVersion || activeScreen !== 'screenTaskSchedules') return;
                const rules = data || [];
                list.replaceChildren(...rules.map(ruleRow));
                listStatus.textContent = rules.length ? '' : 'Расписаний пока нет';
            } catch {
                if (version === loadVersion && activeScreen === 'screenTaskSchedules') {
                    listStatus.textContent = 'Не удалось загрузить расписание. Откройте раздел ещё раз.';
                }
            }
        }

        element('openTaskSchedulesBtn').addEventListener('click', () => openScreen('screenTaskSchedules'));
        element('backFromTaskSchedulesBtn').addEventListener('click', () => openScreen('screenTasks'));
        element('backFromTaskScheduleFormBtn').addEventListener('click', () => openScreen('screenTaskSchedules'));
        element('addTaskScheduleBtn').addEventListener('click', () => edit(null));

        form.addEventListener('submit', async event => {
            event.preventDefault();
            const rule = currentRule;
            if (!rule || rule.saving || activeScreen !== 'screenTaskScheduleForm') return;
            const title = form.elements.title.value.trim();
            const weekdays = dayInputs.filter(input => input.checked).map(input => Number(input.value));
            if (!title || !weekdays.length) {
                formStatus.textContent = title ? 'Выберите хотя бы один день недели.' : 'Введите название задачи.';
                return;
            }
            const fields = {
                p_id: rule.id, p_revision: rule.revision, p_title: title,
                p_description: form.elements.description.value.trim(), p_priority: form.elements.priority.value,
                p_weekdays: weekdays, p_publish_time: form.elements.publishTime.value,
                p_completion_minutes: Number(form.elements.minutes.value), p_enabled: form.elements.enabled.checked,
            };
            rule.saving = true;
            submit.disabled = true;
            formStatus.textContent = 'Сохраняем расписание…';
            try {
                const { data, error } = await client.rpc('wms_save_board_task_schedule', fields);
                if (error) throw error;
                if (rule !== currentRule) return;
                if (activeScreen === 'screenTaskSchedules' && data) {
                    currentRule = null;
                    void loadRules();
                    return;
                }
                if (activeScreen !== 'screenTaskScheduleForm') return;
                if (!data) {
                    formStatus.textContent = 'Расписание уже изменилось. Откройте его заново из списка.';
                    return;
                }
                currentRule = null;
                openScreen('screenTaskSchedules');
            } catch (error) {
                if (rule === currentRule && activeScreen === 'screenTaskScheduleForm') {
                    formStatus.textContent = error?.code === '42501'
                        ? 'Доступ к редактированию расписания закрыт.' : 'Не удалось сохранить расписание. Попробуйте ещё раз.';
                }
            } finally {
                rule.saving = false;
                if (rule === currentRule) submit.disabled = false;
            }
        });

        function show(screen, authUid) {
            if (authUid !== userId) {
                reset();
                userId = authUid;
            }
            activeScreen = screen;
            if (screen === 'screenTaskSchedules' && userId) void loadRules();
        }

        function reset() {
            loadVersion++;
            currentRule = null;
            userId = null;
            activeScreen = '';
            list.replaceChildren();
            listStatus.textContent = '';
            formStatus.textContent = '';
            form.reset();
            submit.disabled = false;
        }

        return { show, reset };
    },
};
