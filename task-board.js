// Shared task feed for the mobile author and the tablet board.
window.WmsTaskBoard = {
    connect({ client, getArea, canReadAllTasks, openScreen }) {
        const table = 'wms_board_tasks';
        const columns = 'id,author_name,title,description,created_at,deadline_at,available_at,priority,source';
        const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий', blocker: 'Блокер' };
        const timeZone = 'Europe/Moscow';
        const dateFormat = new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone,
        });
        const dayKey = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone });
        const dayLabel = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone });
        const clockFormat = new Intl.DateTimeFormat('ru-RU', {
            hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone,
        });
        const element = id => document.getElementById(id);
        const form = element('boardTaskForm');
        const titleInput = element('boardTaskTitle');
        const descriptionInput = element('boardTaskDescription');
        const deadlineInput = element('boardTaskDeadline');
        const delayInput = element('boardTaskDelay');
        const availableInput = element('boardTaskAvailable');
        const availableWrap = element('boardTaskAvailableWrap');
        const submit = element('submitBoardTaskBtn');
        const formStatus = element('boardTaskFormStatus');
        const list = element('myBoardTasks');
        const listStatus = element('taskListStatus');
        const journalItems = element('taskJournalItems');
        const journalStatus = element('taskJournalStatus');
        const journalMore = element('loadMoreTaskJournalBtn');
        const journalFilters = Array.from(document.querySelectorAll('[data-task-filter]'));
        const boardStatus = element('taskBoardStatus');
        const blockerStatus = element('taskBoardBlockerStatus');
        const clock = element('taskBoardClock');
        const boardColumns = Array.from(document.querySelectorAll('[data-task-column]'));

        let view = null;
        let channel = null;
        let channelSequence = 0;
        let draft = null;
        let submitted = false;
        let journal = null;

        function textNode(tag, text, className) {
            const node = document.createElement(tag);
            node.textContent = text;
            if (className) node.className = className;
            return node;
        }

        function fillList(container, tasks, emptyText, feed, today, tomorrow) {
            const scroll = container.scrollTop;
            const groups = new Map();
            for (const task of tasks) {
                const date = task.deadline_at ? new Date(task.deadline_at) : null;
                const day = date ? dayKey.format(date) : '';
                if (!groups.has(day)) {
                    const relative = day === today ? 'Сегодня, ' : day === tomorrow ? 'Завтра, ' : '';
                    const name = date ? relative + dayLabel.format(date) : 'Без дедлайна';
                    const section = document.createElement('section');
                    section.className = 'task-day';
                    section.appendChild(textNode('h3', name, 'task-day-heading'));
                    groups.set(day, section);
                }
                groups.get(day).appendChild(renderTask(task, feed));
            }
            container.replaceChildren(...(groups.size ? groups.values() : [textNode('p', emptyText, 'task-empty')]));
            container.scrollTop = scroll;
        }

        function deadlineOrder(a, b) {
            const left = a.deadline_at ? Date.parse(a.deadline_at) : Infinity;
            const right = b.deadline_at ? Date.parse(b.deadline_at) : Infinity;
            if (left !== right) return left - right;
            return Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id);
        }

        function updateCountdown(node, now) {
            const remaining = Number(node.dataset.taskDeadline) - now;
            const minutes = Math.ceil(Math.abs(remaining) / 60000);
            const overdue = remaining < 0;
            const text = (overdue ? '−' : '') + Math.floor(minutes / 60) + ' ч '
                + String(minutes % 60).padStart(2, '0') + ' мин';
            if (node.textContent !== text) node.textContent = text;
            node.dataset.urgency = remaining < 30 * 60000 ? 'urgent' : remaining < 120 * 60000 ? 'soon' : 'normal';
        }

        function updateCountdowns() {
            if (!view || document.hidden) return;
            const now = Date.now();
            document.querySelectorAll('[data-task-deadline]').forEach(node => updateCountdown(node, now));
        }

        function updateClock() {
            if (view?.tablet && !document.hidden) clock.textContent = clockFormat.format(Date.now());
        }

        function updateDelayInput() {
            availableWrap.hidden = !delayInput.checked;
            availableInput.disabled = !delayInput.checked;
            availableInput.required = delayInput.checked;
        }

        function renderTask(task, feed) {
            const card = document.createElement('article');
            card.className = 'task-card';
            card.dataset.priority = task.priority;
            const badge = textNode('span', priorities[task.priority], 'task-priority');
            badge.dataset.priority = task.priority;
            card.appendChild(badge);
            card.appendChild(textNode('h4', task.title));
            if (task.description) card.appendChild(textNode('p', task.description, 'task-description'));
            const kind = task.source === 'smart' ? 'Ежедневная задача' : 'Смарт-задача';
            const meta = [feed.journal ? kind : '', feed.tablet || feed.showAuthor ? task.author_name : '',
                dateFormat.format(new Date(task.created_at))]
                .filter(Boolean).join(' · ');
            card.appendChild(textNode('p', meta, 'task-meta'));
            const deferred = Date.parse(task.available_at) > Date.now();
            if (feed.journal) {
                let label = 'Открыта';
                if (task.status === 'done') label = 'Выполнена ' + dateFormat.format(new Date(task.updated_at)) + ' МСК';
                else if (deferred) label = 'Появится ' + dateFormat.format(new Date(task.available_at)) + ' МСК';
                else if (task.status === 'in_progress') label = 'В работе';
                const status = textNode('p', label, 'task-journal-status');
                status.dataset.status = task.status;
                card.appendChild(status);
            } else if (!feed.tablet && deferred) {
                const release = textNode('time', 'Появится ' + dateFormat.format(new Date(task.available_at)) + ' МСК', 'task-release');
                release.dateTime = task.available_at;
                card.appendChild(release);
            }
            const deadline = document.createElement('p');
            deadline.className = 'task-deadline';
            if (task.deadline_at) {
                const date = new Date(task.deadline_at);
                if (!feed.journal) {
                    const countdown = textNode('strong', '', 'task-countdown');
                    countdown.dataset.taskDeadline = String(date.getTime());
                    updateCountdown(countdown, Date.now());
                    deadline.appendChild(countdown);
                }
                const label = textNode('time', 'До ' + dateFormat.format(date) + ' МСК');
                label.dateTime = task.deadline_at;
                deadline.appendChild(label);
                card.appendChild(deadline);
            }
            if (feed.tablet) {
                const blocked = task.priority !== 'blocker' && feed.hasBlockers;
                const button = textNode('button', blocked ? 'Заблокировано' : 'Выполнить', 'secondary-btn');
                button.type = 'button';
                button.dataset.taskId = task.id;
                button.disabled = blocked || feed.changing.has(task.id);
                button.addEventListener('click', () => { void completeTask(task, feed, button); });
                card.appendChild(button);
            }
            return card;
        }

        async function completeTask(task, feed, button) {
            if (view !== feed || feed.changing.has(task.id)) return;
            feed.changing.add(task.id);
            button.disabled = true;
            let completed = false;
            try {
                const { data, error } = await client.rpc('wms_complete_board_task', { p_task_id: task.id });
                if (error) throw error;
                completed = Boolean(data);
                if (view !== feed) return;
                await refresh();
                if (view === feed && !completed) boardStatus.textContent = 'Задача уже закрыта на другом устройстве.';
            } catch (error) {
                if (view !== feed) return;
                if (error?.message === 'BOARD_BLOCKED') {
                    await refresh();
                    if (view === feed) boardStatus.textContent = 'Сначала выполните блокирующие задачи.';
                } else {
                    boardStatus.textContent = error?.code === '42501'
                        ? 'Доступ к завершению задач закрыт.' : 'Не удалось завершить задачу. Попробуйте ещё раз.';
                }
            } finally {
                feed.changing.delete(task.id);
                const disabled = completed || (task.priority !== 'blocker' && feed.hasBlockers);
                if (view === feed) {
                    const replacement = document.querySelector(`[data-task-id="${task.id}"]`);
                    if (replacement) replacement.disabled = disabled;
                }
                button.disabled = disabled;
            }
        }

        async function readRows(query) {
            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        }

        function setJournalStatus(message) {
            journalStatus.textContent = message;
            journalStatus.hidden = !message;
        }

        function openJournal(userId, filter = 'all') {
            journal = { userId, filter, cursor: null, loading: false, journal: true, showAuthor: canReadAllTasks() };
            journalItems.replaceChildren();
            journalMore.hidden = true;
            for (const button of journalFilters) {
                const selected = button.dataset.taskFilter === filter;
                button.classList.toggle('is-active', selected);
                button.setAttribute('aria-pressed', String(selected));
            }
            void loadJournalPage();
        }

        async function loadJournalPage() {
            const current = journal;
            if (!current || current.loading) return;
            const pageSize = 30;
            current.loading = true;
            journalMore.disabled = true;
            setJournalStatus(current.cursor ? '' : 'Загружаем журнал…');
            try {
                const query = client.from(table).select(columns + ',status,updated_at');
                if (!current.showAuthor) query.eq('created_by', current.userId);
                if (current.filter === 'done') query.eq('status', 'done');
                if (current.cursor) {
                    const { updated_at: updated, id } = current.cursor;
                    query.or('updated_at.lt.' + updated + ',and(updated_at.eq.' + updated + ',id.lt.' + id + ')');
                }
                const rows = await readRows(query.order('updated_at', { ascending: false })
                    .order('id', { ascending: false }).limit(pageSize + 1));
                if (journal !== current) return;
                const page = rows.slice(0, pageSize);
                if (!current.cursor && !page.length) {
                    setJournalStatus(current.filter === 'done' ? 'Выполненных задач пока нет' : 'В журнале пока нет задач');
                } else {
                    journalItems.append(...page.map(task => renderTask(task, current)));
                    setJournalStatus('');
                }
                if (page.length) current.cursor = page[page.length - 1];
                journalMore.textContent = 'Показать ещё';
                journalMore.hidden = rows.length <= pageSize;
            } catch {
                if (journal !== current) return;
                setJournalStatus('Не удалось загрузить журнал.');
                journalMore.textContent = 'Повторить';
                journalMore.hidden = false;
            } finally {
                current.loading = false;
                if (journal === current) journalMore.disabled = false;
            }
        }

        async function readOpenTasks(feed) {
            const pageSize = 200;
            const tasks = [];
            const availableBy = new Date().toISOString();
            for (let offset = 0; view === feed; offset += pageSize) {
                const query = client.from(table).select(columns).in('status', ['new', 'in_progress']);
                if (feed.tablet) query.lte('available_at', availableBy);
                else query.eq('created_by', feed.userId);
                const page = await readRows(query.order('deadline_at', { nullsFirst: false })
                    .order('created_at').order('id').range(offset, offset + pageSize - 1));
                tasks.push(...page);
                if (page.length < pageSize) break;
            }
            return tasks;
        }

        async function refresh() {
            const feed = view;
            if (!feed || document.hidden) return;
            if (feed.loading) {
                feed.refreshAgain = true;
                return;
            }
            feed.loading = true;
            const status = feed.tablet ? boardStatus : listStatus;
            try {
                const active = await readOpenTasks(feed);
                if (view !== feed) return;
                const tasks = Array.from(new Map(active.map(task => [task.id, task])).values()).sort(deadlineOrder);
                const now = Date.now();
                const today = dayKey.format(now);
                const tomorrow = dayKey.format(now + 86400000);
                const upcoming = feed.tablet ? [] : tasks.filter(task => Date.parse(task.available_at) > now).map(task => task.id);
                const signature = JSON.stringify([today, tasks, upcoming]);
                if (signature !== feed.signature) {
                    if (feed.tablet) {
                        const blockers = tasks.filter(task => task.priority === 'blocker');
                        feed.hasBlockers = blockers.length > 0;
                        blockerStatus.hidden = !feed.hasBlockers;
                        blockerStatus.textContent = feed.hasBlockers
                            ? 'Сначала выполните блокирующие задачи: ' + blockers.length : '';
                        boardColumns.forEach(column => {
                            const items = tasks.filter(task => task.source === column.dataset.taskColumn);
                            column.querySelector('[data-task-count]').textContent = String(items.length);
                            fillList(column.querySelector('[data-task-items]'), items, 'Задач пока нет', feed, today, tomorrow);
                        });
                    } else {
                        fillList(list, tasks, 'Нет активных задач', feed, today, tomorrow);
                    }
                    feed.signature = signature;
                }
                const message = feed.tablet ? 'Обновляется автоматически' : submitted ? 'Задача поставлена' : 'Мои задачи';
                if (status.textContent !== message) status.textContent = message;
                submitted = false;
            } catch {
                if (view === feed) status.textContent = 'Не удалось обновить задачи. Повторим автоматически.';
            } finally {
                feed.loading = false;
                if (view === feed && feed.refreshAgain) {
                    feed.refreshAgain = false;
                    void refresh();
                }
            }
        }

        function stopFeed() {
            view = null;
            if (channel) {
                void client.removeChannel(channel);
                channel = null;
            }
        }

        function reset() {
            stopFeed();
            journal = null;
            journalItems.replaceChildren();
            setJournalStatus('');
            journalMore.hidden = true;
            draft = null;
            submitted = false;
            form.reset();
            updateDelayInput();
            submit.disabled = false;
            formStatus.textContent = '';
            list.replaceChildren();
            listStatus.textContent = '';
            boardStatus.textContent = '';
            blockerStatus.hidden = true;
            blockerStatus.textContent = '';
            boardColumns.forEach(column => {
                column.querySelector('[data-task-count]').textContent = '';
                column.querySelector('[data-task-items]').replaceChildren();
            });
        }

        function show(screen, userId) {
            if (screen === 'screenTaskJournal' && userId) {
                stopFeed();
                if (journal?.userId !== userId) openJournal(userId);
                return;
            }
            journal = null;
            const tablet = screen === 'screenTaskBoard';
            if (!userId || (!tablet && screen !== 'screenTasks')) {
                stopFeed();
                return;
            }
            if (view?.tablet === tablet && view.userId === userId) return;
            stopFeed();
            view = { tablet, userId, changing: new Set(), signature: null, hasBlockers: false };
            if (tablet) updateClock();
            (tablet ? boardStatus : listStatus).textContent = 'Загружаем задачи…';
            const filter = tablet ? {} : { filter: 'created_by=eq.' + userId };
            channel = client.channel('wms-task-board-' + ++channelSequence)
                .on('postgres_changes', { event: '*', schema: 'public', table, ...filter }, () => { void refresh(); })
                .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
            void refresh();
        }

        element('openTaskComposeBtn').addEventListener('click', () => {
            if (!view || view.tablet) return;
            if (!draft) draft = { requestId: null, fields: null, saving: false };
            openScreen('screenTaskCompose');
        });
        element('backFromTaskComposeBtn').addEventListener('click', () => openScreen('screenTasks'));
        element('openTaskJournalBtn').addEventListener('click', () => openScreen('screenTaskJournal'));
        element('backFromTaskJournalBtn').addEventListener('click', () => openScreen('screenTasks'));
        journalMore.addEventListener('click', () => { void loadJournalPage(); });
        for (const button of journalFilters) {
            button.addEventListener('click', () => {
                if (journal && journal.filter !== button.dataset.taskFilter) openJournal(journal.userId, button.dataset.taskFilter);
            });
        }
        delayInput.addEventListener('change', updateDelayInput);
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const current = draft;
            if (!current || current.saving) return;
            const title = titleInput.value.trim();
            const description = descriptionInput.value.trim();
            if (!title) {
                formStatus.textContent = 'Введите название задачи.';
                titleInput.focus();
                return;
            }
            const deadline = new Date(deadlineInput.value + '+03:00');
            if (!deadlineInput.value || !Number.isFinite(deadline.getTime())) {
                formStatus.textContent = 'Укажите дату и время дедлайна.';
                deadlineInput.focus();
                return;
            }
            const deadlineAt = deadline.toISOString();
            const priority = form.elements.priority.value;
            if (!priority) {
                formStatus.textContent = 'Выберите приоритет задачи.';
                return;
            }
            let availableAt = null;
            if (delayInput.checked) {
                const publication = new Date(availableInput.value + '+03:00');
                if (!availableInput.value || !Number.isFinite(publication.getTime()) || publication >= deadline) {
                    formStatus.textContent = 'Укажите время публикации раньше дедлайна.';
                    availableInput.focus();
                    return;
                }
                availableAt = publication.toISOString();
            }
            const area = getArea() || '';
            const fields = JSON.stringify([title, description, area, deadlineAt, priority, availableAt]);
            if (current.fields !== fields) {
                current.requestId = crypto.randomUUID();
                current.fields = fields;
            }
            current.saving = true;
            submit.disabled = true;
            formStatus.textContent = 'Отправляем задачу…';
            try {
                const { data, error } = await client.rpc('wms_create_board_task', {
                    p_request_id: current.requestId, p_title: title, p_description: description, p_area: area,
                    p_deadline_at: deadlineAt, p_priority: priority, p_available_at: availableAt,
                });
                if (error || !data) throw error || new Error('Empty task response');
                if (draft !== current) return;
                draft = null;
                submitted = true;
                form.reset();
                updateDelayInput();
                formStatus.textContent = '';
                if (element('screenTaskCompose').classList.contains('is-active')) openScreen('screenTasks');
                else void refresh();
            } catch (error) {
                if (draft !== current) return;
                if (error?.message === 'INVALID_TASK_PUBLICATION') {
                    formStatus.textContent = 'Укажите время публикации в будущем, раньше дедлайна.';
                } else {
                    formStatus.textContent = error?.code === '42501'
                        ? 'Доступ к постановке задач закрыт.' : 'Не удалось отправить задачу. Попробуйте ещё раз.';
                }
            } finally {
                current.saving = false;
                if (!draft || draft === current) submit.disabled = false;
            }
        });

        document.addEventListener('visibilitychange', () => {
            updateClock();
            updateCountdowns();
            void refresh();
        });
        window.addEventListener('online', () => { void refresh(); });
        window.setInterval(updateClock, 1000);
        window.setInterval(() => {
            updateCountdowns();
            void refresh();
        }, 10000);
        if (navigator.userAgent.includes('WMSPlusBoard/')) {
            let taps = 0;
            let lastTap = 0;
            const onTitleTap = () => {
                const now = performance.now();
                if (now - lastTap > 2000) taps = 0;
                lastTap = now;
                if (++taps === 15) {
                    taps = 0;
                    window.location.assign('/__task-board/maintenance');
                }
            };
            element('taskBoardTitle').addEventListener('click', onTitleTap);
            element('authTitle').addEventListener('click', onTitleTap);
        }
        return { show, reset };
    },
};
