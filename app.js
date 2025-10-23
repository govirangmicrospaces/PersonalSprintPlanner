// Personal Sprint Planner - With Export/Import
const availableHoursInput = document.getElementById('availableHours');
const presets = document.querySelectorAll('.preset-btn');
const capacityFill = document.getElementById('capacityFill');
const capacityText = document.getElementById('capacityText');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskModal = document.getElementById('taskModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelModalBtn = document.getElementById('cancelModalBtn');
const taskForm = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const loadSprintBtn = document.getElementById('loadSprintBtn');
const hoursCompletedInput = document.getElementById('hoursCompleted');
const updateProgressBtn = document.getElementById('updateProgressBtn');
const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const closeHelpBtn = document.getElementById('closeHelpBtn');
const themeBtn = document.getElementById('themeBtn');
const toast = document.getElementById('toast');
const backlogList = document.getElementById('backlogList');
const emptyState = document.getElementById('emptyState');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const fileInput = document.getElementById('fileInput');

// Tab elements
const tabBtns = document.querySelectorAll('.tab-btn');
const planningContent = document.getElementById('planningContent');
const sprintContent = document.getElementById('sprintContent');
const backlogContent = document.getElementById('backlogContent');
const sprintStatusBar = document.getElementById('sprintStatusBar');

// Progress elements
const totalTasksElem = document.getElementById('totalTasks');
const completedTasksElem = document.getElementById('completedTasks');
const inProgressTasksElem = document.getElementById('inProgressTasks');
const taskProgressList = document.getElementById('taskProgressList');
const progressCircle = document.getElementById('progressCircle');
const progressText = document.getElementById('progressText');
const statusCapacity = document.getElementById('statusCapacity');
const statusCompleted = document.getElementById('statusCompleted');
const statusRemaining = document.getElementById('statusRemaining');

let sprintTasks = [];
let sprintConfig = { availableHours: 0, loaded: false, hoursCompleted: 0 };
let loadedTasks = [];
let backlogTasks = [];

// IndexedDB Setup
let db;
const DB_NAME = 'PersonalSprintPlannerDB';
const DB_VERSION = 2;

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        request.onupgradeneeded = (event) => {
            db = event.target.result;
            if (!db.objectStoreNames.contains('tasks')) {
                db.createObjectStore('tasks', { keyPath: 'id', autoIncrement: true });
            }
            if (!db.objectStoreNames.contains('config')) {
                db.createObjectStore('config', { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains('loadedTasks')) {
                db.createObjectStore('loadedTasks', { keyPath: 'id', autoIncrement: true });
            }
            if (!db.objectStoreNames.contains('backlogTasks')) {
                db.createObjectStore('backlogTasks', { keyPath: 'id', autoIncrement: true });
            }
        };
    });
}

async function saveTasks() {
    const tx = db.transaction('tasks', 'readwrite');
    const store = tx.objectStore('tasks');
    await store.clear();
    sprintTasks.forEach(task => store.add(task));
}

async function loadTasks() {
    const tx = db.transaction('tasks', 'readonly');
    const store = tx.objectStore('tasks');
    const request = store.getAll();
    return new Promise((resolve) => {
        request.onsuccess = () => resolve(request.result || []);
    });
}

async function saveConfig() {
    const tx = db.transaction('config', 'readwrite');
    const store = tx.objectStore('config');
    await store.put({ key: 'sprintConfig', value: sprintConfig });
}

async function loadConfig() {
    const tx = db.transaction('config', 'readonly');
    const store = tx.objectStore('config');
    const request = store.get('sprintConfig');
    return new Promise((resolve) => {
        request.onsuccess = () => resolve(request.result?.value || { availableHours: 0, loaded: false, hoursCompleted: 0 });
    });
}

async function saveLoadedAndBacklog() {
    const txLoaded = db.transaction('loadedTasks', 'readwrite');
    const storeLoaded = txLoaded.objectStore('loadedTasks');
    await storeLoaded.clear();
    loadedTasks.forEach(task => storeLoaded.add(task));

    const txBacklog = db.transaction('backlogTasks', 'readwrite');
    const storeBacklog = txBacklog.objectStore('backlogTasks');
    await storeBacklog.clear();
    backlogTasks.forEach(task => storeBacklog.add(task));
}

async function loadLoadedAndBacklog() {
    const txLoaded = db.transaction('loadedTasks', 'readonly');
    const storeLoaded = txLoaded.objectStore('loadedTasks');
    const requestLoaded = storeLoaded.getAll();

    const txBacklog = db.transaction('backlogTasks', 'readonly');
    const storeBacklog = txBacklog.objectStore('backlogTasks');
    const requestBacklog = storeBacklog.getAll();

    return new Promise((resolve) => {
        requestLoaded.onsuccess = () => {
            loadedTasks = requestLoaded.result || [];
            requestBacklog.onsuccess = () => {
                backlogTasks = requestBacklog.result || [];
                resolve();
            };
        };
    });
}

async function initApp() {
    await initDB();
    sprintConfig = await loadConfig();
    sprintTasks = await loadTasks();
    await loadLoadedAndBacklog();

    if (sprintConfig.availableHours) {
        availableHoursInput.value = sprintConfig.availableHours;
        availableHoursInput.dispatchEvent(new Event('input'));
    }

    renderTasks();

    if (sprintConfig.loaded && loadedTasks.length > 0) {
        sprintStatusBar.classList.remove('hidden');
        renderBacklog();
        updateSprintProgress();
        switchTab('sprint');
    }
}

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('visible');
    setTimeout(() => toast.classList.remove('visible'), 3200);
}

// Export Data
exportBtn.addEventListener('click', async () => {
    try {
        const exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            sprintTasks: sprintTasks,
            sprintConfig: sprintConfig,
            loadedTasks: loadedTasks,
            backlogTasks: backlogTasks
        };

        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });

        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `sprint-planner-backup-${new Date().toISOString().split('T')[0]}.json`;
        link.click();

        URL.revokeObjectURL(link.href);
        showToast('✅ Data exported successfully!');
    } catch (error) {
        console.error('Export error:', error);
        showToast('❌ Export failed. Please try again.');
    }
});

// Import Data
importBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
        showToast('❌ Please select a valid JSON file.');
        return;
    }

    try {
        const text = await file.text();
        const importData = JSON.parse(text);

        // Validate import data structure
        if (!importData.sprintTasks || !importData.sprintConfig) {
            showToast('❌ Invalid file format.');
            return;
        }

        // Confirm import
        if (!confirm('This will replace all current data. Are you sure you want to continue?')) {
            fileInput.value = '';
            return;
        }

        // Import data
        sprintTasks = importData.sprintTasks || [];
        sprintConfig = importData.sprintConfig || { availableHours: 0, loaded: false, hoursCompleted: 0 };
        loadedTasks = importData.loadedTasks || [];
        backlogTasks = importData.backlogTasks || [];

        // Save to IndexedDB
        await saveTasks();
        await saveConfig();
        await saveLoadedAndBacklog();

        // Update UI
        if (sprintConfig.availableHours) {
            availableHoursInput.value = sprintConfig.availableHours;
            availableHoursInput.dispatchEvent(new Event('input'));
        }

        renderTasks();

        if (sprintConfig.loaded && loadedTasks.length > 0) {
            sprintStatusBar.classList.remove('hidden');
            renderBacklog();
            updateSprintProgress();
            switchTab('sprint');
        } else {
            sprintStatusBar.classList.add('hidden');
            switchTab('planning');
        }

        showToast('✅ Data imported successfully!');
        fileInput.value = '';
    } catch (error) {
        console.error('Import error:', error);
        showToast('❌ Import failed. Invalid file format.');
        fileInput.value = '';
    }
});

// Tab Navigation
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        switchTab(targetTab);
    });
});

function switchTab(tabName) {
    tabBtns.forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    planningContent.classList.toggle('active', tabName === 'planning');
    sprintContent.classList.toggle('active', tabName === 'sprint');
    backlogContent.classList.toggle('active', tabName === 'backlog');
}

presets.forEach(btn => {
    btn.addEventListener('click', () => {
        availableHoursInput.value = btn.dataset.hours;
        availableHoursInput.dispatchEvent(new Event('input'));
    });
});

availableHoursInput.addEventListener('input', async (e) => {
    let hours = parseFloat(e.target.value);
    if (isNaN(hours)) hours = 0;
    let percent = (hours / 168) * 100;
    capacityFill.style.width = Math.min(percent, 100) + '%';
    if (hours > 0) {
        capacityText.textContent = `${hours}h available this sprint`;
        loadSprintBtn.disabled = sprintTasks.length === 0;
    } else {
        capacityText.textContent = 'Set your available hours to begin';
        loadSprintBtn.disabled = true;
    }
    sprintConfig.availableHours = hours;
    await saveConfig();
});

addTaskBtn.addEventListener('click', () => {
    taskModal.classList.remove('hidden');
    document.getElementById('modalTitle').textContent = 'Add Task';
    taskForm.reset();
    taskForm.setAttribute('data-edit', '');
    document.getElementById('taskName').focus();
});

closeModalBtn.addEventListener('click', () => {
    taskModal.classList.add('hidden');
});

cancelModalBtn.addEventListener('click', () => {
    taskModal.classList.add('hidden');
});

taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('taskName').value.trim();
    const estimatedHours = parseFloat(document.getElementById('taskHours').value);
    const priority = document.getElementById('taskPriority').value;
    const notes = document.getElementById('taskNotes').value.trim();

    if (!name || isNaN(estimatedHours) || estimatedHours <= 0) return;
    let editIndex = taskForm.getAttribute('data-edit');
    const newTask = { name, estimatedHours, priority, notes, isCompleted: false, hoursWorked: 0 };

    if (editIndex !== '' && editIndex !== null) {
        sprintTasks[editIndex] = newTask;
        showToast('Task updated.');
    } else {
        sprintTasks.push(newTask);
        showToast('Task added.');
    }

    await saveTasks();
    renderTasks();
    taskModal.classList.add('hidden');
    loadSprintBtn.disabled = !sprintConfig.availableHours;
});

function renderTasks() {
    taskList.innerHTML = '';
    if (!sprintTasks.length) {
        emptyState.classList.remove('hidden');
        loadSprintBtn.disabled = true;
        return;
    }
    emptyState.classList.add('hidden');
    sprintTasks.forEach((task, idx) => {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `<div class="task-main">
            <div class="task-name">${escapeHTML(task.name)}</div>
            <div class="task-details">
                <span class="task-priority-${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                • ${task.estimatedHours}h
                ${task.notes ? '• ' + escapeHTML(task.notes) : ''}
            </div>
        </div>
        <div class="task-actions">
            <button class="task-action-btn" aria-label="Edit Task" title="Edit Task" onclick="editTask(${idx})">✏️</button>
            <button class="task-action-btn" aria-label="Delete Task" title="Delete Task" onclick="deleteTask(${idx})">🗑️</button>
        </div>`;
        taskList.appendChild(card);
    });
}

window.editTask = function(idx) {
    const t = sprintTasks[idx];
    taskModal.classList.remove('hidden');
    document.getElementById('modalTitle').textContent = 'Edit Task';
    document.getElementById('taskName').value = t.name;
    document.getElementById('taskHours').value = t.estimatedHours;
    document.getElementById('taskPriority').value = t.priority;
    document.getElementById('taskNotes').value = t.notes;
    taskForm.setAttribute('data-edit', idx);
    document.getElementById('taskName').focus();
};

window.deleteTask = async function(idx) {
    sprintTasks.splice(idx, 1);
    await saveTasks();
    renderTasks();
    showToast('Task deleted.');
    loadSprintBtn.disabled = !sprintConfig.availableHours || !sprintTasks.length;
};

loadSprintBtn.addEventListener('click', async () => {
    if (!sprintConfig.availableHours) {
        showToast('Please enter available hours first.');
        return;
    }
    const result = loadSprint(sprintConfig.availableHours, sprintTasks);
    loadedTasks = result.loaded.map(t => ({...t, isCompleted: false, hoursWorked: 0}));
    backlogTasks = result.backlog;

    sprintConfig.loaded = true;
    sprintConfig.hoursCompleted = 0;

    await saveConfig();
    await saveLoadedAndBacklog();

    sprintStatusBar.classList.remove('hidden');
    renderBacklog();
    updateSprintProgress();
    switchTab('sprint');
    showToast(`Sprint loaded! ${loadedTasks.length} tasks committed. Let's do this! 💪`);
});

function priorityWeight(priority) {
    return priority === 'high' ? 3 : priority === 'medium' ? 2 : 1;
}

function loadSprint(availableHours, tasks) {
    const sortedTasks = [...tasks].sort((a, b) => priorityWeight(b.priority) - priorityWeight(a.priority));
    let remainingCapacity = availableHours;
    const loaded = [], backlog = [];
    sortedTasks.forEach((task) => {
        if (task.estimatedHours <= remainingCapacity) {
            loaded.push(task);
            remainingCapacity -= task.estimatedHours;
        } else {
            backlog.push(task);
        }
    });
    return { loaded, backlog };
}

function renderBacklog() {
    backlogList.innerHTML = '';
    if (!backlogTasks.length) {
        backlogList.innerHTML = '<div class="empty-state">No tasks in backlog</div>';
        return;
    }
    backlogTasks.forEach(task => {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.innerHTML = `<div class="task-main">
            <div class="task-name">${escapeHTML(task.name)}</div>
            <div class="task-details">
                <span class="task-priority-${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                • ${task.estimatedHours}h
                ${task.notes ? '• ' + escapeHTML(task.notes) : ''}
            </div>
        </div>`;
        backlogList.appendChild(card);
    });
}

updateProgressBtn.addEventListener('click', async () => {
    let hours = parseFloat(hoursCompletedInput.value);
    if (isNaN(hours) || hours <= 0) return showToast('Enter valid hours.');

    sprintConfig.hoursCompleted += hours;
    await saveConfig();

    hoursCompletedInput.value = '';
    updateSprintProgress();
    showToast(`Logged ${hours}h. Great progress!`);
});

function updateSprintProgress() {
    const totalHours = loadedTasks.reduce((sum, t) => sum + t.estimatedHours, 0);
    const completedCount = loadedTasks.filter(t => t.isCompleted).length;
    const inProgressCount = loadedTasks.length - completedCount;

    totalTasksElem.textContent = loadedTasks.length;
    completedTasksElem.textContent = completedCount;
    inProgressTasksElem.textContent = inProgressCount;

    const remaining = Math.max(totalHours - sprintConfig.hoursCompleted, 0);
    const percent = totalHours > 0 ? Math.round((sprintConfig.hoursCompleted / totalHours) * 100) : 0;

    statusCapacity.textContent = sprintConfig.availableHours + 'h';
    statusCompleted.textContent = `${sprintConfig.hoursCompleted}h / ${totalHours}h`;
    statusRemaining.textContent = remaining + 'h';

    const circumference = 283;
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
    progressText.textContent = percent + '%';

    renderTaskProgress();
}

function renderTaskProgress() {
    taskProgressList.innerHTML = '';
    loadedTasks.forEach((task, idx) => {
        const percent = task.isCompleted ? 100 : Math.round((task.hoursWorked / task.estimatedHours) * 100);
        const statusClass = task.isCompleted ? 'completed' : (task.hoursWorked > 0 ? 'in-progress' : '');
        const statusText = task.isCompleted ? 'Completed' : `${task.hoursWorked}h / ${task.estimatedHours}h`;

        const item = document.createElement('div');
        item.className = 'task-progress-item';
        item.style.cursor = 'pointer';
        item.onclick = () => toggleTaskComplete(idx);
        item.innerHTML = `
            <div class="task-progress-header">
                <div class="task-progress-name">${escapeHTML(task.name)}</div>
                <div class="task-progress-status">${statusText}</div>
            </div>
            <div class="task-progress-bar">
                <div class="task-progress-fill ${statusClass}" style="width: ${percent}%"></div>
            </div>
        `;
        taskProgressList.appendChild(item);
    });
}

async function toggleTaskComplete(idx) {
    loadedTasks[idx].isCompleted = !loadedTasks[idx].isCompleted;
    if (loadedTasks[idx].isCompleted) {
        loadedTasks[idx].hoursWorked = loadedTasks[idx].estimatedHours;
        sprintConfig.hoursCompleted = loadedTasks.reduce((sum, t) => sum + (t.isCompleted ? t.estimatedHours : 0), 0);
    }
    await saveLoadedAndBacklog();
    await saveConfig();
    updateSprintProgress();
}

let darkMode = localStorage.getItem('theme') === 'dark';
if (darkMode) document.body.classList.add('dark');

themeBtn.addEventListener('click', () => {
    darkMode = !darkMode;
    document.body.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
});

helpBtn.addEventListener('click', () => {
    helpModal.classList.remove('hidden');
});

closeHelpBtn.addEventListener('click', () => {
    helpModal.classList.add('hidden');
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        taskModal.classList.add('hidden');
        helpModal.classList.add('hidden');
    }
});

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, function(tag) {
        const charsToReplace = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        };
        return charsToReplace[tag] || tag;
    });
}

initApp();
