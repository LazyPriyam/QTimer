// State Variables
let timerInterval;
let startTime;
let elapsedTime = 0;
let isRunning = false;
let questions = JSON.parse(localStorage.getItem('qtimer_data')) || [];

// DOM Elements - Navigation
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');

// DOM Elements - Timer
const timeDisplay = document.getElementById('time-display');
const btnStartPause = document.getElementById('btn-start-pause');
const btnSubmit = document.getElementById('btn-submit');
const btnReset = document.getElementById('btn-reset');
const diffBtns = document.querySelectorAll('.diff-btn');
const subjectSelect = document.getElementById('subject-select');
const topicInput = document.getElementById('topic-input');
const headerTodayCount = document.getElementById('header-today-count');
const progressCircle = document.querySelector('.progress-ring__circle');

// DOM Elements - History
const historyContainer = document.getElementById('history-container');
const btnClearHistory = document.getElementById('btn-clear-history');

// DOM Elements - Analytics
const statTotalQs = document.getElementById('stat-total-qs');
const statAvgTime = document.getElementById('stat-avg-time');
const statTotalTime = document.getElementById('stat-total-time');
let subjectChartInstance = null;
let diffChartInstance = null;

const circumference = 2 * Math.PI * 110;

// Initialize
function init() {
    updateTodayCount();
    setupNavigation();
    setupDifficultySelector();
    setupTimerControls();
    renderHistory();
}

// ---------------- Navigation ----------------
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Update Active Nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Show target view
            const targetId = item.getAttribute('data-target');
            views.forEach(view => {
                if(view.id === targetId) {
                    view.classList.add('active');
                } else {
                    view.classList.remove('active');
                }
            });

            // Specific view actions
            if (targetId === 'view-history') renderHistory();
            if (targetId === 'view-analytics') renderAnalytics();
        });
    });
}

// ---------------- Difficulty Selector ----------------
function setupDifficultySelector() {
    diffBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            diffBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

function getSelectedDifficulty() {
    const activeBtn = document.querySelector('.diff-btn.active');
    return activeBtn ? activeBtn.getAttribute('data-level') : 'Easy';
}

// ---------------- Timer Logic ----------------
function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const deciseconds = Math.floor((ms % 1000) / 100);
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${deciseconds}`;
}

function updateProgressRing(ms) {
    // 60 seconds loop
    const secondsElapsed = (ms / 1000) % 60;
    const progress = secondsElapsed / 60;
    const offset = circumference - progress * circumference;
    progressCircle.style.strokeDashoffset = offset;
}

function updateTimerDisplay() {
    const now = Date.now();
    const currentElapsed = isRunning ? elapsedTime + (now - startTime) : elapsedTime;
    timeDisplay.textContent = formatTime(currentElapsed);
    updateProgressRing(currentElapsed);
}

function startTimer() {
    if (isRunning) return;
    isRunning = true;
    startTime = Date.now();
    timerInterval = setInterval(updateTimerDisplay, 50);
    btnStartPause.innerHTML = '<ion-icon name="pause"></ion-icon>';
    btnStartPause.classList.replace('btn-primary', 'btn-secondary');
    btnSubmit.disabled = false;
}

function pauseTimer() {
    if (!isRunning) return;
    isRunning = false;
    elapsedTime += Date.now() - startTime;
    clearInterval(timerInterval);
    btnStartPause.innerHTML = '<ion-icon name="play"></ion-icon>';
    btnStartPause.classList.replace('btn-secondary', 'btn-primary');
}

function resetTimer() {
    isRunning = false;
    clearInterval(timerInterval);
    elapsedTime = 0;
    timeDisplay.textContent = "00:00.0";
    progressCircle.style.strokeDashoffset = 0;
    btnStartPause.innerHTML = '<ion-icon name="play"></ion-icon>';
    btnStartPause.classList.replace('btn-secondary', 'btn-primary');
    btnSubmit.disabled = true;
}

function setupTimerControls() {
    btnStartPause.addEventListener('click', () => {
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    });

    btnReset.addEventListener('click', resetTimer);

    btnSubmit.addEventListener('click', () => {
        if (elapsedTime === 0 && !isRunning) return;
        
        // Finalize time
        if (isRunning) {
            pauseTimer();
        }

        const subject = subjectSelect.value;
        const topic = topicInput.value.trim() || 'General';
        const difficulty = getSelectedDifficulty();
        const timeMs = elapsedTime;

        const questionData = {
            id: Date.now(),
            subject,
            topic,
            difficulty,
            timeMs,
            date: new Date().toISOString()
        };

        questions.push(questionData);
        saveData();
        
        // Visual feedback
        btnSubmit.innerHTML = '<ion-icon name="checkmark-circle"></ion-icon>';
        setTimeout(() => {
            btnSubmit.innerHTML = '<ion-icon name="checkmark-done"></ion-icon>';
            resetTimer();
            // Automatically switch to history
            navItems[1].click();
        }, 1000);
    });
}

// ---------------- Data Management ----------------
function saveData() {
    localStorage.setItem('qtimer_data', JSON.stringify(questions));
    updateTodayCount();
}

function getTodayQuestions() {
    const today = new Date().toDateString();
    return questions.filter(q => new Date(q.date).toDateString() === today);
}

function updateTodayCount() {
    headerTodayCount.textContent = getTodayQuestions().length;
}

// ---------------- History View ----------------
function renderHistory() {
    if (questions.length === 0) {
        historyContainer.innerHTML = '<div class="empty-state">No questions solved yet. Start ticking!</div>';
        return;
    }

    // Sort by newest first
    const sorted = [...questions].sort((a, b) => b.id - a.id);
    
    historyContainer.innerHTML = sorted.map(q => {
        const diffClass = q.difficulty.toLowerCase();
        return `
            <div class="history-item">
                <div class="hist-left">
                    <div class="hist-subj">${q.subject}</div>
                    <div class="hist-topic">${q.topic}</div>
                    <div class="hist-diff ${diffClass}">${q.difficulty}</div>
                </div>
                <div class="hist-time">${formatTime(q.timeMs).slice(0, -2)}</div>
            </div>
        `;
    }).join('');
}

btnClearHistory.addEventListener('click', () => {
    if (confirm("Are you sure you want to clear all history? This cannot be undone.")) {
        questions = [];
        saveData();
        renderHistory();
    }
});


// ---------------- Analytics View ----------------
function formatTimeVerbose(ms) {
    if (ms === 0) return '0s';
    const totalSecs = Math.floor(ms / 1000);
    const m = Math.floor(totalSecs / 60);
    const s = totalSecs % 60;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

function formatTimeHours(ms) {
    const totalMins = Math.floor(ms / 1000 / 60);
    if(totalMins > 60) {
        const h = Math.floor(totalMins / 60);
        const m = totalMins % 60;
        return `${h}h ${m}m`;
    }
    return `${totalMins}m`;
}

function renderAnalytics() {
    if (questions.length === 0) return;

    // Overview Stats
    const totalQs = questions.length;
    const totalTimeMs = questions.reduce((sum, q) => sum + q.timeMs, 0);
    const avgTimeMs = totalQs > 0 ? totalTimeMs / totalQs : 0;

    statTotalQs.textContent = totalQs;
    statAvgTime.textContent = formatTimeVerbose(avgTimeMs);
    statTotalTime.textContent = formatTimeHours(totalTimeMs);

    // Prepare Subject Data
    const subjData = { 'Physics': { time: 0, count: 0 }, 'Chemistry': { time: 0, count: 0 }, 'Maths': { time: 0, count: 0 } };
    const diffData = { 'Easy': 0, 'Medium': 0, 'Hard': 0 };

    questions.forEach(q => {
        if(subjData[q.subject]) {
            subjData[q.subject].time += q.timeMs;
            subjData[q.subject].count += 1;
        }
        if(diffData[q.difficulty] !== undefined) {
            diffData[q.difficulty] += 1;
        }
    });

    const subjects = Object.keys(subjData);
    const avgTimes = subjects.map(s => {
        const d = subjData[s];
        return d.count > 0 ? (d.time / d.count) / 1000 : 0; // in seconds
    });

    // Chart.js Theme Colors
    Chart.defaults.color = '#94A3B8';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    // Render Subject Bar Chart
    const ctxSubj = document.getElementById('subjectChart').getContext('2d');
    if (subjectChartInstance) subjectChartInstance.destroy();
    subjectChartInstance = new Chart(ctxSubj, {
        type: 'bar',
        data: {
            labels: subjects,
            datasets: [{
                label: 'Avg Time (Seconds)',
                data: avgTimes,
                backgroundColor: ['#38BDF8', '#10B981', '#A78BFA'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
                x: { grid: { display: false } }
            }
        }
    });

    // Render Difficulty Pie Chart
    const ctxDiff = document.getElementById('diffChart').getContext('2d');
    if (diffChartInstance) diffChartInstance.destroy();
    diffChartInstance = new Chart(ctxDiff, {
        type: 'doughnut',
        data: {
            labels: Object.keys(diffData),
            datasets: [{
                data: Object.values(diffData),
                backgroundColor: ['#10B981', '#FBBF24', '#EF4444'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            cutout: '70%',
            plugins: {
                legend: { position: 'bottom', labels: { padding: 20 } }
            }
        }
    });
}

// Start App
init();

// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW Registered!', reg))
            .catch(err => console.error('SW Registration Failed', err));
    });
}
