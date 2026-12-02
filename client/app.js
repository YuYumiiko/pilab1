import { tasksApi } from "./api.js";

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const priorityInput = document.querySelector("#task-priority");
const deadlineInput = document.querySelector("#task-deadline");
const list = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const modal = document.querySelector("#task-modal");
const btnAddTask = document.querySelector("#btn-add-task");
const closeModalBtn = document.querySelector("#close-modal");
const filterBtns = document.querySelectorAll(".filter-btn");
const sortSelect = document.querySelector("#sort-select");

let currentFilter = "all";

function formatDate(isoString, isDeadline = false) {
    if (!isoString) return isDeadline ? "Нет дедлайна" : "—";
    const date = new Date(isoString);
    return date.toLocaleString('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}
function toDatetimeLocal(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    const pad = (num) => String(num).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function openModal() { modal.classList.remove("hidden"); titleInput.focus(); }
function closeModal() { modal.classList.add("hidden"); form.reset(); }
btnAddTask.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });

filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        filterBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        loadTasks();
    });
});

sortSelect.addEventListener("change", () => loadTasks());

function createTaskCard(task) {
    const card = document.createElement("div");
    card.className = "task-card";
    if (task.is_completed) card.classList.add("completed");

    const ring = document.createElement("div");
    ring.className = "task-ring";
    ring.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    ring.addEventListener("click", async () => {
        try {
            const updatedTask = await tasksApi.toggle(task.id);
            if (updatedTask.is_completed) {
                card.classList.add("completed");
            } else {
                card.classList.remove("completed");
            }
        } catch (err) { alert(err.message); }
    });

    const content = document.createElement("div");
    content.className = "card-content";

    const title = document.createElement("div");
    title.className = "card-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const badge = document.createElement("span");
    badge.className = `badge badge-${task.priority.toLowerCase()}`;
    badge.textContent = task.priority;

    const created = document.createElement("span");
    created.className = "meta-item";
    created.innerHTML = `📅 ${formatDate(task.created_at)}`;

    const deadline = document.createElement("span");
    deadline.className = `meta-item ${task.deadline ? 'deadline' : ''}`;
    deadline.innerHTML = `⏰ ${formatDate(task.deadline, true)}`;

    meta.appendChild(badge);
    meta.appendChild(created);
    meta.appendChild(deadline);

    content.appendChild(title);
    content.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn-icon";
    editBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`;
    editBtn.addEventListener("click", () => enterEditMode(card, task));

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-icon delete";
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
    deleteBtn.addEventListener("click", async () => {
        try { await tasksApi.remove(task.id); await loadTasks(); }
        catch (err) { alert(err.message); }
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    card.appendChild(ring);
    card.appendChild(content);
    card.appendChild(actions);

    return card;
}

function enterEditMode(card, task) {
    card.innerHTML = "";
    card.classList.add("editing");

    const editForm = document.createElement("div");
    editForm.className = "edit-form";

    const titleInp = document.createElement("input");
    titleInp.type = "text";
    titleInp.className = "edit-input";
    titleInp.value = task.title;

    const row = document.createElement("div");
    row.className = "edit-row";

    const prioInp = document.createElement("select");
    prioInp.className = "edit-input";
    ["Низкий", "Средний", "Высокий"].forEach(p => {
        const opt = document.createElement("option");
        opt.value = p;
        opt.textContent = p;
        if (p === task.priority) opt.selected = true;
        prioInp.appendChild(opt);
    });

    const deadInp = document.createElement("input");
    deadInp.type = "datetime-local";
    deadInp.className = "edit-input";
    deadInp.value = toDatetimeLocal(task.deadline);

    const btnRow = document.createElement("div");
    btnRow.className = "edit-actions";

    const saveBtn = document.createElement("button");
    saveBtn.className = "btn-save";
    saveBtn.textContent = "Сохранить";

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "btn-cancel";
    cancelBtn.textContent = "Отмена";

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(saveBtn);

    row.appendChild(prioInp);
    row.appendChild(deadInp);
    row.appendChild(btnRow);

    editForm.appendChild(titleInp);
    editForm.appendChild(row);
    card.appendChild(editForm);

    titleInp.focus();

    saveBtn.addEventListener("click", async () => {
        try {
            const changes = {
                title: titleInp.value.trim(),
                priority: prioInp.value,
                deadline: deadInp.value ? deadInp.value : null
            };
            if (!changes.title) throw new Error("Название не может быть пустым");
            await tasksApi.update(task.id, changes);
            await loadTasks();
        } catch (err) { alert(err.message); }
    });

    cancelBtn.addEventListener("click", () => loadTasks());
}

async function loadTasks() {
    list.style.opacity = "0.5";
    const sortQuery = sortSelect.value;

    try {
        const tasks = await tasksApi.getAll(currentFilter, sortQuery);
        list.innerHTML = "";

        if (tasks.length === 0) {
            emptyState.classList.remove("hidden");
        } else {
            emptyState.classList.add("hidden");
            tasks.forEach(task => {
                list.appendChild(createTaskCard(task));
            });
        }
    } catch (error) {
        alert(error.message);
    } finally {
        list.style.opacity = "1";
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const priority = priorityInput.value;
    const deadline = deadlineInput.value ? deadlineInput.value : null;

    try {
        await tasksApi.create({ title, priority, deadline });
        closeModal();
        loadTasks();
    } catch (error) {
        alert(error.message);
    }
});

document.addEventListener("DOMContentLoaded", loadTasks);