// Shared task feed for the mobile author and the tablet board.
window.WmsTaskBoard = {
    connect({ client, getArea, openScreen }) {
        const table = 'wms_board_tasks';
        const columns = 'id,author_name,area,title,description,status,created_at,deadline_at';
        const labels = { new: 'Новая', in_progress: 'В работе', done: 'Выполнена' };
        const dateFormat = new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
            timeZone: 'Europe/Moscow',
        });
        const element = id => document.getElementById(id);
        const form = element('boardTaskForm');
        const titleInput = element('boardTaskTitle');
        const descriptionInput = element('boardTaskDescription');
        const deadlineInput = element('boardTaskDeadline');
        const submit = element('submitBoardTaskBtn');
        const formStatus = element('boardTaskFormStatus');
        const list = element('myBoardTasks');
        const listStatus = element('taskListStatus');
        const boardStatus = element('taskBoardStatus');
        const boardColumns = Array.from(document.querySelectorAll('[data-task-column]'));

        let view = null;
        let channel = null;
        let draft = null;
        let submitted = false;

        function textNode(tag, text, className) {
            const node = document.createElement(tag);
            node.textContent = text;
            if (className) node.className = className;
            return node;
        }

        function fillList(container, tasks, emptyText, feed) {
            const scroll = container.scrollTop;
            container.replaceChildren(...(tasks.length
                ? tasks.map(task => renderTask(task, feed))
                : [textNode('p', emptyText, 'task-empty')]));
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
            node.dataset.overdue = String(overdue);
        }

        function updateCountdowns() {
            if (!view || document.hidden) return;
            const now = Date.now();
            document.querySelectorAll('[data-task-deadline]').forEach(node => updateCountdown(node, now));
        }

        function renderTask(task, feed) {
            const card = document.createElement('article');
            card.className = 'task-card';
            if (!feed.tablet) {
                const badge = textNode('span', labels[task.status], 'task-status');
                badge.dataset.status = task.status;
                card.appendChild(badge);
            }
            card.appendChild(textNode('h3', task.title));
            if (task.description) card.appendChild(textNode('p', task.description, 'task-description'));
            const meta = [feed.tablet ? task.author_name : '', task.area, dateFormat.format(new Date(task.created_at))]
                .filter(Boolean).join(' · ');
            card.appendChild(textNode('p', meta, 'task-meta'));
            const deadline = document.createElement('p');
            deadline.className = 'task-deadline';
            if (task.deadline_at) {
                const date = new Date(task.deadline_at);
                if (task.status !== 'done') {
                    const countdown = textNode('strong', '', 'task-countdown');
                    countdown.dataset.taskDeadline = String(date.getTime());
                    updateCountdown(countdown, Date.now());
                    deadline.appendChild(countdown);
                }
                const label = textNode('time', 'До ' + dateFormat.format(date) + ' МСК');
                label.dateTime = task.deadline_at;
                deadline.appendChild(label);
            } else {
                deadline.textContent = 'Без дедлайна';
            }
            card.appendChild(deadline);
            if (feed.tablet && task.status !== 'done') {
                const button = textNode('button', task.status === 'new' ? 'Взять в работу' : 'Завершить', 'secondary-btn');
                button.type = 'button';
                button.dataset.taskId = task.id;
                button.disabled = feed.changing.has(task.id);
                button.addEventListener('click', () => { void advanceTask(task, feed, button); });
                card.appendChild(button);
            }
            return card;
        }

        async function advanceTask(task, feed, button) {
            if (view !== feed || feed.changing.has(task.id)) return;
            feed.changing.add(task.id);
            button.disabled = true;
            try {
                const { data: updated, error } = await client.rpc('wms_advance_board_task', {
                    p_task_id: task.id, p_current_status: task.status,
                });
                if (error) throw error;
                if (view !== feed) return;
                await refresh();
                if (view === feed && !updated) boardStatus.textContent = 'Статус уже изменился на другом устройстве.';
            } catch (error) {
                if (view === feed) boardStatus.textContent = error?.code === '42501'
                    ? 'Доступ к смене статусов закрыт.' : 'Не удалось сохранить статус. Попробуйте ещё раз.';
            } finally {
                feed.changing.delete(task.id);
                if (view === feed) {
                    const replacement = document.querySelector(`[data-task-id="${task.id}"]`);
                    if (replacement) replacement.disabled = false;
                }
                button.disabled = false;
            }
        }

        async function readRows(query) {
            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        }

        async function readOpenTasks(feed) {
            const pageSize = 200;
            const tasks = [];
            for (let offset = 0; view === feed; offset += pageSize) {
                const query = client.from(table).select(columns).in('status', ['new', 'in_progress']);
                if (!feed.tablet) query.eq('created_by', feed.userId);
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
                const doneQuery = client.from(table).select(columns).eq('status', 'done');
                if (!feed.tablet) doneQuery.eq('created_by', feed.userId);
                const [active, done] = await Promise.all([
                    readOpenTasks(feed),
                    readRows(doneQuery.order('updated_at', { ascending: false }).limit(feed.tablet ? 30 : 50)),
                ]);
                if (view !== feed) return;
                const tasks = Array.from(new Map([...active, ...done].map(task => [task.id, task])).values());
                tasks.sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || deadlineOrder(a, b));
                const signature = JSON.stringify(tasks);
                if (signature !== feed.signature) {
                    if (feed.tablet) {
                        boardColumns.forEach(column => {
                            const items = tasks.filter(task => task.status === column.dataset.taskColumn);
                            column.querySelector('[data-task-count]').textContent = String(items.length);
                            fillList(column.querySelector('[data-task-items]'), items, 'Задач пока нет', feed);
                        });
                    } else {
                        fillList(list, tasks, 'Вы пока не поставили ни одной задачи', feed);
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
            draft = null;
            submitted = false;
            form.reset();
            submit.disabled = false;
            formStatus.textContent = '';
            list.replaceChildren();
            listStatus.textContent = '';
            boardStatus.textContent = '';
            boardColumns.forEach(column => {
                column.querySelector('[data-task-count]').textContent = '';
                column.querySelector('[data-task-items]').replaceChildren();
            });
        }

        function show(screen, userId) {
            const tablet = screen === 'screenTaskBoard';
            if (!userId || (!tablet && screen !== 'screenTasks')) {
                stopFeed();
                return;
            }
            if (view?.tablet === tablet && view.userId === userId) return;
            stopFeed();
            view = { tablet, userId, changing: new Set(), signature: null };
            (tablet ? boardStatus : listStatus).textContent = 'Загружаем задачи…';
            if (tablet) {
                channel = client.channel('wms-task-board')
                    .on('postgres_changes', { event: '*', schema: 'public', table }, () => { void refresh(); })
                    .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
            }
            void refresh();
        }

        element('openTaskComposeBtn').addEventListener('click', () => {
            if (!view || view.tablet) return;
            if (!draft) draft = { requestId: null, fields: null, saving: false };
            openScreen('screenTaskCompose');
        });
        element('backFromTaskComposeBtn').addEventListener('click', () => openScreen('screenTasks'));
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
            const area = getArea() || '';
            const fields = JSON.stringify([title, description, area, deadlineAt]);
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
                    p_deadline_at: deadlineAt,
                });
                if (error || !data) throw error || new Error('Empty task response');
                if (draft !== current) return;
                draft = null;
                submitted = true;
                form.reset();
                formStatus.textContent = '';
                if (element('screenTaskCompose').classList.contains('is-active')) openScreen('screenTasks');
                else void refresh();
            } catch (error) {
                if (draft === current) formStatus.textContent = error?.code === '42501'
                    ? 'Доступ к постановке задач закрыт.' : 'Не удалось отправить задачу. Попробуйте ещё раз.';
            } finally {
                current.saving = false;
                if (!draft || draft === current) submit.disabled = false;
            }
        });

        document.addEventListener('visibilitychange', () => {
            updateCountdowns();
            void refresh();
        });
        window.addEventListener('online', () => { void refresh(); });
        window.setInterval(() => {
            updateCountdowns();
            void refresh();
        }, 10000);
        return { show, reset };
    },
};
