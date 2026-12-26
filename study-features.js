(function () {
    'use strict';

    const DAY_MS = 24 * 60 * 60 * 1000;
    const SEVEN_DAYS_MS = 7 * DAY_MS;

    const EXAM_DURATION_MIN = { 20: 15, 40: 30, 60: 45 };
    const PASS_THRESHOLD_PCT = 75;

    let hub = null;

    // -------------------------------------------------------------------------
    // State Containers (Exam, AI Interview, Mobile 3D Flashcards)
    // -------------------------------------------------------------------------
    let examState = {
        active: false,
        submitted: false,
        count: 40,
        scope: 'all',
        questions: [],
        currentIndex: 0,
        answers: {},       // { [idx]: { key, text } }
        flagged: new Set(),
        paletteFilter: 'all',
        reviewFilter: 'all',
        bilingual: true,
        durationSec: 1800,
        remainingSec: 1800,
        timerId: null,
        lastResult: null
    };

    let interviewState = {
        poolScope: 'netsec_m365',
        queue: [],
        idx: 0,
        practicedCount: 0,
        hintVisible: false,
        graded: false
    };

    let fcState = {
        scope: 'all',
        cards: [],
        index: 0,
        flipped: false,
        touchStartX: null,
        touchStartY: null
    };

    // -------------------------------------------------------------------------
    // Date & Normalization Helpers
    // -------------------------------------------------------------------------
    function getLocalDateKey(dateObj = new Date()) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function diffDaysFromDateKey(olderKey, newerKey) {
        if (!olderKey || !newerKey) return 999;
        const a = new Date(`${olderKey}T00:00:00`);
        const b = new Date(`${newerKey}T00:00:00`);
        return Math.round((b - a) / DAY_MS);
    }

    function normalizeText(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd');
    }

    function ensureProgressExtensions() {
        const p = hub.getProgressState();
        if (!p.srMap || typeof p.srMap !== 'object') p.srMap = {};
        if (!p.sectionReviewedAt || typeof p.sectionReviewedAt !== 'object') p.sectionReviewedAt = {};
        if (!p.streak || typeof p.streak !== 'object') {
            p.streak = { current: 0, best: 0, lastStudyDate: '', todayCount: 0, activeDates: [] };
        }
        if (!Array.isArray(p.streak.activeDates)) p.streak.activeDates = [];

        const today = getLocalDateKey();
        if (p.streak.lastStudyDate && p.streak.lastStudyDate !== today) {
            const gap = diffDaysFromDateKey(p.streak.lastStudyDate, today);
            if (gap > 1) p.streak.current = 0;
            p.streak.todayCount = 0;
        }
        return p;
    }

    // -------------------------------------------------------------------------
    // 1. DAILY STREAK & SPACED REPETITION ENGINE
    // -------------------------------------------------------------------------
    function bumpDailyStreak(stepCount = 1) {
        const p = ensureProgressExtensions();
        const today = getLocalDateKey();
        const prev = p.streak.lastStudyDate;

        if (!prev) {
            p.streak.current = 1;
            p.streak.todayCount = stepCount;
        } else if (prev === today) {
            p.streak.current = Math.max(1, p.streak.current || 1);
            p.streak.todayCount = (p.streak.todayCount || 0) + stepCount;
        } else {
            const gap = diffDaysFromDateKey(prev, today);
            p.streak.current = gap === 1 ? (p.streak.current || 0) + 1 : 1;
            p.streak.todayCount = stepCount;
        }

        p.streak.lastStudyDate = today;
        p.streak.best = Math.max(p.streak.best || 0, p.streak.current);
        if (!p.streak.activeDates.includes(today)) {
            p.streak.activeDates.push(today);
            if (p.streak.activeDates.length > 30) {
                p.streak.activeDates = p.streak.activeDates.slice(-30);
            }
        }
    }

    function recordSpacedRepetition(q, isCorrect, explicitDifficulty = null) {
        if (!q || !q.id) return;
        const p = ensureProgressExtensions();
        const now = Date.now();
        const prev = p.srMap[q.id] || { wrongCount: 0, correctStreak: 0, lastReviewedAt: 0, nextDueAt: 0 };

        let intervalDays;
        if (!isCorrect || explicitDifficulty === 'hard') {
            prev.wrongCount = (prev.wrongCount || 0) + 1;
            prev.correctStreak = 0;
            intervalDays = 0; // Due immediately
            if (!p.wrongIds.includes(q.id)) p.wrongIds.push(q.id);
        } else {
            prev.correctStreak = explicitDifficulty === 'medium'
                ? Math.max(1, prev.correctStreak || 0)
                : (prev.correctStreak || 0) + 1;
            const table = [1, 1, 3, 7, 14];
            intervalDays = explicitDifficulty === 'medium'
                ? 1
                : table[Math.min(prev.correctStreak, table.length - 1)];
            p.wrongIds = p.wrongIds.filter(id => id !== q.id);
            if (!p.masteredIds.includes(q.id)) p.masteredIds.push(q.id);
        }

        prev.lastReviewedAt = now;
        prev.nextDueAt = now + intervalDays * DAY_MS;
        p.srMap[q.id] = prev;

        if (q.section) {
            p.sectionReviewedAt[q.section] = now;
        }
    }

    function recordQuestionOutcome(q, isCorrect, explicitDifficulty = null, shouldSave = true) {
        recordSpacedRepetition(q, isCorrect, explicitDifficulty);
        bumpDailyStreak(1);
        if (shouldSave) {
            hub.saveProgress();
            hub.updateAllStats();
            renderSmartReviewBanner();
        }
    }

    function computeSmartReviewReport() {
        const p = ensureProgressExtensions();
        const now = Date.now();
        const allDecks = hub.getAllDecks();

        const wrongDue = [];
        const overdueDue = [];
        const staleSectionDue = [];
        const seen = new Set();

        for (const deck of allDecks) {
            const deckStats = p.deckStats[deck.id] || {};
            for (const q of (deck.questions || [])) {
                const sr = p.srMap[q.id];
                const isWrong = p.wrongIds.includes(q.id) || (sr && sr.wrongCount > 0 && sr.correctStreak === 0);
                const isSrDue = Boolean(sr && (now >= sr.nextDueAt || (now - sr.lastReviewedAt) >= SEVEN_DAYS_MS));
                const secTs = p.sectionReviewedAt[q.section] || deckStats.lastTestedTs || 0;
                const isStaleSec = Boolean(secTs > 0 && (now - secTs) >= SEVEN_DAYS_MS && (!sr || (now - sr.lastReviewedAt) >= SEVEN_DAYS_MS));

                const enriched = { ...q, _deckTitle: deck.title };
                if (isWrong && !seen.has(q.id)) {
                    wrongDue.push(enriched);
                    seen.add(q.id);
                } else if (isSrDue && !seen.has(q.id)) {
                    overdueDue.push(enriched);
                    seen.add(q.id);
                } else if (isStaleSec && staleSectionDue.length < 15 && !seen.has(q.id)) {
                    staleSectionDue.push(enriched);
                    seen.add(q.id);
                }
            }
        }

        const dueQuestions = [...wrongDue, ...overdueDue, ...staleSectionDue];
        const staleCount = overdueDue.length + staleSectionDue.length;
        return {
            dueQuestions,
            wrongCount: wrongDue.length,
            staleCount,
            streak: p.streak
        };
    }

    function renderSmartReviewBanner() {
        const mount = document.getElementById('smartReviewBanner');
        if (!mount) return;
        const report = computeSmartReviewReport();
        const dueTotal = report.dueQuestions.length;
        const st = report.streak;
        const today = getLocalDateKey();
        const checkedInToday = st.lastStudyDate === today && (st.todayCount || 0) > 0;

        // Build last 7 days mini calendar dots
        const dayDots = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(Date.now() - i * DAY_MS);
            const k = getLocalDateKey(d);
            const active = (st.activeDates || []).includes(k);
            const isToday = i === 0;
            dayDots.push(
                `<span title="${k}" class="w-2.5 h-2.5 rounded-full ${active ? 'bg-amber-400 shadow-sm shadow-amber-400/60' : 'bg-slate-700'} ${isToday ? 'ring-1 ring-amber-300' : ''}"></span>`
            );
        }

        const bannerHeading = dueTotal > 0
            ? `Hôm nay có <span class="text-amber-300 underline decoration-amber-500/60 underline-offset-4">${dueTotal} câu</span> cần ôn lại`
            : `Hệ thống nhắc ôn đang theo dõi <span class="text-emerald-300">${hub.getAllDecks().reduce((s, d) => s + (d.questions ? d.questions.length : 0), 0)} câu</span> — Sẵn sàng rèn phản xạ!`;

        const breakdown = dueTotal > 0
            ? `${report.wrongCount > 0 ? `${report.wrongCount} câu từng sai` : ''}${report.wrongCount > 0 && report.staleCount > 0 ? ' · ' : ''}${report.staleCount > 0 ? `${report.staleCount} câu quá 7 ngày / đến hạn` : ''}`
            : (checkedInToday
                ? `Hôm nay bạn đã hoàn thành ${st.todayCount} câu. Học thêm hoặc thi thử để nâng kỷ lục chuỗi ngày!`
                : 'Chọn 10 câu khởi động hôm nay hoặc mở Flashcard 3D để bắt đầu tính Daily Streak.');

        const actionLabel = dueTotal > 0 ? `Ôn Ngay ${dueTotal} Câu Này` : 'Ôn Khởi Động 10 Câu';

        mount.innerHTML = `
            <div class="glass-card rounded-2xl p-4 sm:p-5 border ${dueTotal > 0 ? 'border-amber-500/40 bg-gradient-to-r from-amber-950/35 via-slate-900/90 to-rose-950/25' : 'border-emerald-500/30 bg-gradient-to-r from-slate-900/90 via-slate-900/85 to-emerald-950/25'} flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
                <div class="flex flex-wrap sm:flex-nowrap items-center gap-4">
                    <!-- Daily Streak Widget -->
                    <div class="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-950/75 border ${checkedInToday ? 'border-amber-500/45' : 'border-slate-700/80'} shrink-0">
                        <div class="w-10 h-10 rounded-xl ${checkedInToday ? 'bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950' : 'bg-slate-800 text-amber-400'} flex items-center justify-center text-lg shadow">
                            <i class="fas fa-fire"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-1.5">
                                <span id="streakDaysVal" class="text-lg font-extrabold text-white leading-none">${st.current || 0}</span>
                                <span class="text-xs font-bold text-amber-400">ngày liên tục</span>
                            </div>
                            <div class="flex items-center gap-1.5 mt-1.5">
                                <span class="text-[10px] font-terminal text-slate-400 mr-1">7D:</span>
                                ${dayDots.join('')}
                                <span class="text-[10px] font-terminal text-slate-400 ml-1">Best: ${st.best || 0}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Smart Review Prompt -->
                    <div>
                        <div class="flex items-center gap-2 mb-0.5">
                            <span class="px-2 py-0.5 rounded-md text-[10px] font-terminal font-bold uppercase tracking-wider ${dueTotal > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}">
                                <i class="fas fa-bell mr-1"></i> Spaced Repetition
                            </span>
                            ${checkedInToday ? `<span class="text-[11px] text-emerald-400 font-semibold"><i class="fas fa-check-circle"></i> Đã học hôm nay (${st.todayCount} câu)</span>` : ''}
                        </div>
                        <h3 id="srBannerTitle" class="text-base sm:text-lg font-bold text-white">${bannerHeading}</h3>
                        <p class="text-xs text-slate-300/90 mt-0.5">${breakdown}</p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <button id="srStartDueQuizBtn" type="button" class="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition cursor-pointer">
                        <i class="fas fa-bolt"></i> <span>${actionLabel}</span>
                    </button>
                    <button id="srOpenFlashcardBtn" type="button" class="px-3.5 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-white border border-sky-500/30 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer">
                        <i class="fas fa-mobile-alt"></i> Ôn Flashcard 3D
                    </button>
                </div>
            </div>
        `;

        document.getElementById('srStartDueQuizBtn').addEventListener('click', () => {
            if (dueTotal > 0) {
                hub.startCustomPoolQuiz(`Ôn Tập Thông Minh (${dueTotal} Câu Đến Hạn / Hay Sai)`, hub.shuffleArray(report.dueQuestions));
            } else {
                const allQs = hub.getAllDecks().flatMap(d => d.questions || []);
                hub.startCustomPoolQuiz('Khởi Động 10 Câu Daily Streak', hub.shuffleArray(allQs).slice(0, Math.min(10, allQs.length)));
            }
        });

        document.getElementById('srOpenFlashcardBtn').addEventListener('click', () => {
            fcState.scope = dueTotal > 0 ? 'due' : 'all';
            hub.switchView('flashcards');
        });
    }

    // -------------------------------------------------------------------------
    // 2. MOCK EXAM MODE (20 / 40 / 60 TIMED + FLAG + PASS/FAIL)
    // -------------------------------------------------------------------------
    function stopExamTimer() {
        if (examState.timerId) {
            clearInterval(examState.timerId);
            examState.timerId = null;
        }
    }

    function formatTimer(seconds) {
        const s = Math.max(0, Math.floor(seconds));
        const m = String(Math.floor(s / 60)).padStart(2, '0');
        const rem = String(s % 60).padStart(2, '0');
        return `${m}:${rem}`;
    }

    function getExamCandidatePool(scope) {
        const decks = hub.getAllDecks();
        let list = [];
        if (scope === 'all') {
            list = decks.flatMap(d => (d.questions || []).map(q => ({ ...q, _deckId: d.id, _deckTitle: d.title })));
        } else {
            const target = decks.find(d => d.id === scope);
            if (target) {
                list = (target.questions || []).map(q => ({ ...q, _deckId: target.id, _deckTitle: target.title }));
            }
        }
        return list;
    }

    function renderExamSetupView() {
        stopExamTimer();
        hub.setChromeHidden(false);
        const container = document.getElementById('viewExam');
        if (!container) return;

        const decks = hub.getAllDecks();
        const totalAll = decks.reduce((s, d) => s + (d.questions ? d.questions.length : 0), 0);

        container.innerHTML = `
            <div class="glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/30 max-w-4xl mx-auto">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-800">
                    <div>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-terminal font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30 uppercase">Certification Exam Simulator</span>
                        <h2 class="text-xl sm:text-2xl font-bold text-white mt-1.5 flex items-center gap-2">
                            <i class="fas fa-stopwatch text-sky-400"></i> Chế Độ Thi Thử Tính Giờ (Mock Exam)
                        </h2>
                        <p class="text-xs sm:text-sm text-slate-400 mt-1">Trộn ngẫu nhiên câu hỏi từ kho ${totalAll} câu, bật đồng hồ đếm ngược, gắn cờ câu phân vân và chấm ĐẠT / TRƯỢT (chuẩn ${PASS_THRESHOLD_PCT}%).</p>
                    </div>
                </div>

                <div class="space-y-6">
                    <!-- Question Count Options -->
                    <div>
                        <label class="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">1. Chọn số câu & thời lượng thi:</label>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5" id="examCountChoices">
                            ${[20, 40, 60].map(cnt => {
                                const mins = EXAM_DURATION_MIN[cnt];
                                const active = examState.count === cnt;
                                const label = cnt === 20 ? 'Sprint Nhanh' : (cnt === 40 ? 'Chuẩn Chứng Chỉ' : 'Sát Hạch Toàn Diện');
                                return `
                                <button type="button" data-exam-count="${cnt}" class="exam-count-card text-left p-4 rounded-2xl border transition cursor-pointer ${active ? 'bg-sky-500/15 border-sky-400 ring-2 ring-sky-500/30' : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'}">
                                    <div class="flex items-center justify-between mb-1">
                                        <span class="text-2xl font-extrabold text-white">${cnt} Câu</span>
                                        <span class="px-2 py-0.5 rounded-lg text-[11px] font-terminal font-bold bg-slate-900 text-amber-400 border border-slate-700">${mins} phút</span>
                                    </div>
                                    <div class="text-xs font-semibold ${active ? 'text-sky-300' : 'text-slate-400'}">${label}</div>
                                </button>`;
                            }).join('')}
                        </div>
                    </div>

                    <!-- Scope Select -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">2. Phạm vi trộn đề:</label>
                            <select id="examScopeSelect" class="w-full bg-slate-950/90 border border-slate-700 rounded-xl px-4 py-3 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-500">
                                <option value="all" ${examState.scope === 'all' ? 'selected' : ''}>🌐 Trộn toàn bộ ${totalAll} câu hỏi hiện có</option>
                                ${decks.map(d => `<option value="${hub.escapeHtml(d.id)}" ${examState.scope === d.id ? 'selected' : ''}>📘 ${hub.escapeHtml(d.title)} (${(d.questions || []).length} câu)</option>`).join('')}
                            </select>
                        </div>
                        <div class="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-center">
                            <div class="text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5"><i class="fas fa-award text-emerald-400"></i> Quy chế thi chứng chỉ:</div>
                            <p class="text-xs text-slate-400 leading-relaxed">Không hiện đáp án ngay khi chọn. Hết giờ sẽ tự động nộp bài. Điểm đạt chứng chỉ là <strong class="text-emerald-400">≥ ${PASS_THRESHOLD_PCT}%</strong>.</p>
                        </div>
                    </div>

                    <div class="pt-2 flex items-center justify-end">
                        <button id="startMockExamBtn" type="button" class="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-bold text-sm shadow-lg shadow-sky-500/25 flex items-center gap-2 transition cursor-pointer">
                            <i class="fas fa-play-circle"></i> Bắt Đầu Bài Thi (${examState.count} Câu · ${EXAM_DURATION_MIN[examState.count]} Phút)
                        </button>
                    </div>
                </div>
            </div>
        `;

        container.querySelectorAll('.exam-count-card').forEach(btn => {
            btn.addEventListener('click', () => {
                examState.count = Number(btn.dataset.examCount);
                renderExamSetupView();
            });
        });

        document.getElementById('examScopeSelect').addEventListener('change', (e) => {
            examState.scope = e.target.value;
        });

        document.getElementById('startMockExamBtn').addEventListener('click', startMockExam);
    }

    function startMockExam() {
        const pool = getExamCandidatePool(examState.scope);
        if (pool.length === 0) {
            hub.showToast('Không có câu hỏi nào trong phạm vi đã chọn!', 'error');
            return;
        }
        const chosen = hub.shuffleArray(pool).slice(0, Math.min(examState.count, pool.length));
        const totalSecs = (EXAM_DURATION_MIN[examState.count] || 30) * 60;

        examState = {
            ...examState,
            active: true,
            submitted: false,
            questions: chosen,
            currentIndex: 0,
            answers: {},
            flagged: new Set(),
            paletteFilter: 'all',
            reviewFilter: 'all',
            durationSec: totalSecs,
            remainingSec: totalSecs,
            lastResult: null
        };

        hub.setChromeHidden(true);
        renderExamRunnerLayout();
        renderExamQuestion();
        renderExamPalette();

        stopExamTimer();
        examState.timerId = setInterval(() => {
            examState.remainingSec--;
            updateExamTimerDisplay();
            if (examState.remainingSec <= 0) {
                stopExamTimer();
                hub.showToast('Đã hết thời gian làm bài! Hệ thống tự động nộp bài.', 'info');
                submitMockExam(true);
            }
        }, 1000);
    }

    function updateExamTimerDisplay() {
        const el = document.getElementById('examTimerDisplay');
        if (!el) return;
        el.textContent = formatTimer(examState.remainingSec);
        if (examState.remainingSec <= 60) {
            el.parentElement.className = 'px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500 text-rose-300 font-terminal font-bold text-xs sm:text-sm animate-pulse flex items-center gap-1.5';
        } else if (examState.remainingSec <= 300) {
            el.parentElement.className = 'px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/60 text-amber-300 font-terminal font-bold text-xs sm:text-sm flex items-center gap-1.5';
        }
    }

    function renderExamRunnerLayout() {
        const container = document.getElementById('viewExam');
        container.innerHTML = `
            <!-- Sticky Top Exam Bar -->
            <div class="glass-card rounded-2xl p-4 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <button id="exitExamBtn" type="button" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                        <i class="fas fa-times"></i> Hủy thi
                    </button>
                    <div>
                        <div class="text-xs sm:text-sm font-bold text-white">Thi Thử Tính Giờ · ${examState.questions.length} Câu</div>
                        <div class="text-[11px] font-terminal text-slate-400">
                            Đã làm: <span id="examAnsweredCount" class="text-emerald-400 font-bold">0</span>/${examState.questions.length} ·
                            Phân vân (Flag): <span id="examFlaggedCount" class="text-amber-400 font-bold">0</span>
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2.5">
                    <button id="examBilingualBtn" type="button" class="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sky-400 text-xs font-semibold cursor-pointer">
                        <i class="fas fa-language mr-1"></i> ${examState.bilingual ? 'Song ngữ EN+VI' : 'Tiếng Việt'}
                    </button>
                    <div class="px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 font-terminal font-bold text-xs sm:text-sm flex items-center gap-1.5">
                        <i class="fas fa-hourglass-half"></i> <span id="examTimerDisplay">${formatTimer(examState.remainingSec)}</span>
                    </div>
                    <button id="submitMockExamBtn" type="button" class="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer">
                        <i class="fas fa-paper-plane"></i> Nộp Bài
                    </button>
                </div>
            </div>

            <!-- Main Grid: Active Question + Palette -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div class="lg:col-span-8 glass-card rounded-3xl p-6 sm:p-8 border border-slate-700/80 space-y-6" id="examQuestionCard">
                    <!-- Rendered dynamically -->
                </div>

                <div class="lg:col-span-4 glass-card rounded-3xl p-5 border border-slate-800 space-y-4">
                    <div class="flex items-center justify-between gap-2">
                        <h3 class="text-sm font-bold text-white flex items-center gap-1.5"><i class="fas fa-th text-sky-400"></i> Bảng Điều Hướng</h3>
                        <span class="text-[11px] font-terminal text-slate-400">Nhấn số để nhảy câu</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5 text-[11px]">
                        <button type="button" data-pal-filter="all" class="pal-filter-btn px-2.5 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer">Tất cả</button>
                        <button type="button" data-pal-filter="unanswered" class="pal-filter-btn px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-semibold cursor-pointer">Chưa làm</button>
                        <button type="button" data-pal-filter="flagged" class="pal-filter-btn px-2.5 py-1 rounded-lg bg-slate-800 text-amber-400 font-semibold cursor-pointer">🚩 Flag</button>
                    </div>
                    <div id="examPaletteGrid" class="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1"></div>
                    <div class="pt-3 border-t border-slate-800 flex flex-wrap gap-3 text-[11px] text-slate-400">
                        <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500 inline-block"></span> Đã chọn</span>
                        <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-amber-500/30 border border-amber-400 inline-block"></span> Flag phân vân</span>
                        <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-slate-900 border border-slate-700 inline-block"></span> Chưa làm</span>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('exitExamBtn').addEventListener('click', () => {
            if (Object.keys(examState.answers).length > 0 && !confirm('Bạn đang trong bài thi tính giờ. Hủy bỏ kết quả hiện tại?')) return;
            examState.active = false;
            renderExamSetupView();
        });

        document.getElementById('examBilingualBtn').addEventListener('click', () => {
            examState.bilingual = !examState.bilingual;
            document.getElementById('examBilingualBtn').innerHTML = `<i class="fas fa-language mr-1"></i> ${examState.bilingual ? 'Song ngữ EN+VI' : 'Tiếng Việt'}`;
            renderExamQuestion();
        });

        document.getElementById('submitMockExamBtn').addEventListener('click', () => submitMockExam(false));

        container.querySelectorAll('.pal-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                examState.paletteFilter = btn.dataset.palFilter;
                container.querySelectorAll('.pal-filter-btn').forEach(b => {
                    const active = b.dataset.palFilter === examState.paletteFilter;
                    b.className = `pal-filter-btn px-2.5 py-1 rounded-lg font-bold cursor-pointer ${active ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;
                });
                renderExamPalette();
            });
        });
    }

    function renderExamQuestion() {
        const i = examState.currentIndex;
        const q = examState.questions[i];
        if (!q) return;

        const card = document.getElementById('examQuestionCard');
        const total = examState.questions.length;
        const saved = examState.answers[i] || null;
        const isFlagged = examState.flagged.has(i);

        let promptHtml = '';
        if (q.questionEn && q.questionVi && examState.bilingual) {
            promptHtml = `
                <h3 class="text-lg sm:text-xl font-bold text-white leading-relaxed">${hub.escapeHtml(q.questionEn)}</h3>
                <p class="text-sm text-sky-300 leading-relaxed bg-sky-500/5 border-l-2 border-sky-500/50 pl-3.5 py-1.5 rounded-r-lg">VI: ${hub.escapeHtml(q.questionVi)}</p>
            `;
        } else {
            promptHtml = `<h3 class="text-lg sm:text-xl font-bold text-white leading-relaxed">${hub.escapeHtml(q.questionVi || q.questionEn || '')}</h3>`;
        }

        let answerBody = '';
        if (q.options && q.options.length > 0) {
            answerBody = `<div class="space-y-2.5">` + q.options.map(opt => {
                const picked = saved && saved.key === opt.key;
                return `
                <button type="button" data-exam-opt="${opt.key}" class="exam-opt-btn w-full text-left p-4 rounded-2xl border flex items-start gap-3.5 transition cursor-pointer ${picked ? 'bg-sky-500/20 border-sky-400 text-white ring-1 ring-sky-400/50' : 'bg-slate-900/75 border-slate-700/80 text-slate-200 hover:border-sky-500/50'}">
                    <span class="w-8 h-8 rounded-xl ${picked ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-sky-400 border border-slate-700'} font-terminal font-bold text-sm flex items-center justify-center shrink-0">${opt.key}</span>
                    <span class="text-sm sm:text-base leading-snug pt-0.5">${hub.escapeHtml(opt.text)}</span>
                </button>`;
            }).join('') + `</div>`;
        } else {
            answerBody = `
                <div class="space-y-2">
                    <label class="text-xs text-slate-400 block">Câu tự luận ngắn — Nhập đáp án của bạn:</label>
                    <input type="text" id="examOpenInput" value="${hub.escapeHtml(saved ? saved.text : '')}" placeholder="Nhập câu trả lời..." class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-500">
                </div>
            `;
        }

        card.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div class="flex items-center gap-2">
                    <span class="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs font-terminal font-bold">Câu ${i + 1} / ${total}</span>
                    <span class="text-xs text-slate-400 font-terminal line-clamp-1">${hub.escapeHtml(q.section || q._deckTitle || '')}</span>
                </div>
                <button id="flagExamQBtn" type="button" class="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${isFlagged ? 'bg-amber-500 text-slate-950 border-amber-400 shadow' : 'bg-slate-900 text-amber-400 border-amber-500/35 hover:bg-amber-500/15'}">
                    <i class="fas fa-flag"></i> ${isFlagged ? 'Đã gắn Flag phân vân' : 'Đánh dấu phân vân (Flag)'}
                </button>
            </div>

            <div class="space-y-2.5">${promptHtml}</div>
            ${answerBody}

            <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <button id="examPrevBtn" type="button" ${i === 0 ? 'disabled' : ''} class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <i class="fas fa-arrow-left"></i> Câu trước
                </button>
                <button id="examNextBtn" type="button" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    ${i < total - 1 ? 'Câu tiếp theo <i class="fas fa-arrow-right"></i>' : '<i class="fas fa-check-double"></i> Hoàn tất & Nộp bài'}
                </button>
            </div>
        `;

        card.querySelectorAll('.exam-opt-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const key = btn.dataset.examOpt;
                const opt = q.options.find(o => o.key === key);
                examState.answers[i] = { key, text: opt ? `${opt.key}. ${opt.text}` : key };
                renderExamQuestion();
                renderExamPalette();
            });
        });

        const openInput = document.getElementById('examOpenInput');
        if (openInput) {
            openInput.addEventListener('input', (e) => {
                const v = e.target.value.trim();
                if (v) examState.answers[i] = { key: null, text: v };
                else delete examState.answers[i];
                renderExamPalette();
            });
        }

        document.getElementById('flagExamQBtn').addEventListener('click', () => {
            if (examState.flagged.has(i)) examState.flagged.delete(i);
            else examState.flagged.add(i);
            renderExamQuestion();
            renderExamPalette();
        });

        document.getElementById('examPrevBtn').addEventListener('click', () => {
            if (examState.currentIndex > 0) {
                examState.currentIndex--;
                renderExamQuestion();
                renderExamPalette();
            }
        });

        document.getElementById('examNextBtn').addEventListener('click', () => {
            if (examState.currentIndex < total - 1) {
                examState.currentIndex++;
                renderExamQuestion();
                renderExamPalette();
            } else {
                submitMockExam(false);
            }
        });
    }

    function renderExamPalette() {
        const grid = document.getElementById('examPaletteGrid');
        if (!grid) return;
        const answeredCount = Object.keys(examState.answers).length;
        const ansEl = document.getElementById('examAnsweredCount');
        const flgEl = document.getElementById('examFlaggedCount');
        if (ansEl) ansEl.textContent = answeredCount;
        if (flgEl) flgEl.textContent = examState.flagged.size;

        const items = examState.questions.map((_, idx) => ({
            idx,
            isAnswered: Boolean(examState.answers[idx]),
            isFlagged: examState.flagged.has(idx)
        })).filter(it => {
            if (examState.paletteFilter === 'unanswered') return !it.isAnswered;
            if (examState.paletteFilter === 'flagged') return it.isFlagged;
            return true;
        });

        if (items.length === 0) {
            grid.innerHTML = `<div class="col-span-full text-center text-xs text-slate-500 py-4">Không có câu nào trong bộ lọc này.</div>`;
            return;
        }

        grid.innerHTML = items.map(it => {
            const isCur = it.idx === examState.currentIndex;
            let cls = 'bg-slate-900 border-slate-700 text-slate-300';
            if (it.isFlagged) cls = 'bg-amber-500/20 border-amber-400 text-amber-300';
            else if (it.isAnswered) cls = 'bg-emerald-500/20 border-emerald-500 text-emerald-300';
            return `
                <button type="button" data-jump-idx="${it.idx}" class="relative h-9 rounded-lg border font-terminal text-xs font-bold flex items-center justify-center transition cursor-pointer ${cls} ${isCur ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-slate-900' : ''}">
                    ${it.idx + 1}
                    ${it.isFlagged ? '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400"></span>' : ''}
                </button>
            `;
        }).join('');

        grid.querySelectorAll('[data-jump-idx]').forEach(b => {
            b.addEventListener('click', () => {
                examState.currentIndex = Number(b.dataset.jumpIdx);
                renderExamQuestion();
                renderExamPalette();
            });
        });
    }

    function evaluateAnswerCorrectness(q, ansObj) {
        if (!ansObj) return false;
        if (q.options && q.options.length > 0) {
            return ansObj.key === q.correctKey;
        }
        const u = normalizeText(ansObj.text);
        const target = normalizeText(q.correctAnswer);
        const words = target.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
        return target.includes(u) || u.includes(target) || words.some(w => u.includes(w));
    }

    function submitMockExam(autoSubmit = false) {
        const total = examState.questions.length;
        const unanswered = total - Object.keys(examState.answers).length;
        if (!autoSubmit && unanswered > 0) {
            if (!confirm(`Bạn còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài ngay?`)) return;
        }

        stopExamTimer();
        examState.active = false;
        examState.submitted = true;
        hub.setChromeHidden(false);

        const elapsedSec = Math.max(1, examState.durationSec - examState.remainingSec);
        let rightCount = 0;
        const domainStats = {};

        const details = examState.questions.map((q, idx) => {
            const ans = examState.answers[idx] || null;
            const isCorrect = evaluateAnswerCorrectness(q, ans);
            if (isCorrect) rightCount++;

            const domain = q._deckTitle || 'Tổng hợp';
            if (!domainStats[domain]) domainStats[domain] = { right: 0, total: 0 };
            domainStats[domain].total++;
            if (isCorrect) domainStats[domain].right++;

            // Persist into Spaced Repetition & wrongIds
            recordSpacedRepetition(q, isCorrect);

            return {
                index: idx,
                question: q,
                userText: ans ? ans.text : '(Bỏ trống)',
                isCorrect,
                isFlagged: examState.flagged.has(idx)
            };
        });

        bumpDailyStreak(total);
        hub.saveProgress();
        hub.updateAllStats();
        renderSmartReviewBanner();

        const pct = total > 0 ? Math.round((rightCount / total) * 100) : 0;
        const passed = pct >= PASS_THRESHOLD_PCT;

        examState.lastResult = { total, rightCount, pct, passed, elapsedSec, domainStats, details };
        renderExamResultView();
    }

    function renderExamResultView() {
        const res = examState.lastResult;
        if (!res) return;
        const container = document.getElementById('viewExam');

        const domainHtml = Object.entries(res.domainStats).map(([name, st]) => {
            const dpct = Math.round((st.right / st.total) * 100);
            return `
                <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div class="flex items-center justify-between text-xs mb-1.5">
                        <span class="text-slate-200 font-semibold line-clamp-1">${hub.escapeHtml(name)}</span>
                        <span class="font-terminal font-bold ${dpct >= PASS_THRESHOLD_PCT ? 'text-emerald-400' : 'text-amber-400'}">${st.right}/${st.total} (${dpct}%)</span>
                    </div>
                    <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div class="h-full ${dpct >= PASS_THRESHOLD_PCT ? 'bg-emerald-500' : 'bg-amber-500'}" style="width: ${dpct}%"></div>
                    </div>
                </div>
            `;
        }).join('');

        const filteredDetails = res.details.filter(d => {
            if (examState.reviewFilter === 'wrong') return !d.isCorrect;
            if (examState.reviewFilter === 'flagged') return d.isFlagged;
            return true;
        });

        const wrongQs = res.details.filter(d => !d.isCorrect).map(d => d.question);

        container.innerHTML = `
            <div class="glass-card rounded-3xl p-6 sm:p-9 border ${res.passed ? 'border-emerald-500/45 bg-gradient-to-br from-slate-900 to-emerald-950/30' : 'border-rose-500/40 bg-gradient-to-br from-slate-900 to-rose-950/25'} max-w-4xl mx-auto text-center space-y-6">
                <div>
                    <div class="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl ${res.passed ? 'bg-emerald-500/20 text-emerald-400 shadow-lg shadow-emerald-500/20' : 'bg-rose-500/20 text-rose-400 shadow-lg shadow-rose-500/20'}">
                        <i class="fas ${res.passed ? 'fa-certificate' : 'fa-redo-alt'}"></i>
                    </div>
                    <div id="examVerdictBadge" class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider mb-2 ${res.passed ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'}">
                        ${res.passed ? `🏆 ĐẠT CHỨNG CHỈ (PASS · ≥ ${PASS_THRESHOLD_PCT}%)` : `📘 CHƯA ĐẠT (FAIL · CẦN ≥ ${PASS_THRESHOLD_PCT}%)`}
                    </div>
                    <h2 class="text-2xl sm:text-3xl font-bold text-white">Kết Quả Kỳ Thi Thử ${res.total} Câu</h2>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div class="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div id="examScorePct" class="text-2xl sm:text-3xl font-extrabold ${res.passed ? 'text-emerald-400' : 'text-amber-400'}">${res.pct}%</div>
                        <div class="text-[11px] text-slate-400 mt-1">Điểm tổng kết</div>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div class="text-2xl sm:text-3xl font-extrabold text-white">${res.rightCount}/${res.total}</div>
                        <div class="text-[11px] text-slate-400 mt-1">Số câu đúng</div>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div class="text-2xl sm:text-3xl font-extrabold text-sky-400 font-terminal">${formatTimer(res.elapsedSec)}</div>
                        <div class="text-[11px] text-slate-400 mt-1">Thời gian làm bài</div>
                    </div>
                    <div class="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div class="text-2xl sm:text-3xl font-extrabold text-amber-400">${examState.flagged.size}</div>
                        <div class="text-[11px] text-slate-400 mt-1">Câu gắn Flag</div>
                    </div>
                </div>

                <div class="text-left space-y-2">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">Phân tích theo nhóm kiến thức:</h4>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${domainHtml}</div>
                </div>

                <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
                    ${wrongQs.length > 0 ? `<button id="examRetryWrongBtn" type="button" class="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs sm:text-sm cursor-pointer"><i class="fas fa-exclamation-triangle mr-1"></i> Ôn Lại ${wrongQs.length} Câu Sai</button>` : ''}
                    <button id="examNewBtn" type="button" class="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm cursor-pointer"><i class="fas fa-dice mr-1"></i> Thi Đề Mới</button>
                </div>
            </div>

            <!-- Detailed Answer Key Review -->
            <div class="max-w-4xl mx-auto space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-base sm:text-lg font-bold text-white"><i class="fas fa-clipboard-list text-sky-400 mr-1.5"></i> Chi Tiết Bài Thi & Giải Đáp</h3>
                    <div class="flex gap-2 text-xs">
                        <button type="button" data-rev-filter="all" class="exam-rev-filter px-3 py-1.5 rounded-lg font-bold cursor-pointer ${examState.reviewFilter === 'all' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}">Tất cả (${res.total})</button>
                        <button type="button" data-rev-filter="wrong" class="exam-rev-filter px-3 py-1.5 rounded-lg font-bold cursor-pointer ${examState.reviewFilter === 'wrong' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-rose-400'}">Câu sai (${res.total - res.rightCount})</button>
                        <button type="button" data-rev-filter="flagged" class="exam-rev-filter px-3 py-1.5 rounded-lg font-bold cursor-pointer ${examState.reviewFilter === 'flagged' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-amber-400'}">🚩 Flag (${examState.flagged.size})</button>
                    </div>
                </div>
                <div class="space-y-3">
                    ${filteredDetails.map(d => `
                        <div class="glass-card rounded-2xl p-4 sm:p-5 border ${d.isCorrect ? 'border-emerald-500/30' : 'border-rose-500/40 bg-rose-950/10'}">
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs font-terminal">
                                <span class="font-bold ${d.isCorrect ? 'text-emerald-400' : 'text-rose-400'}">${d.isCorrect ? '✅ ĐÚNG' : '❌ SAI'} · Câu ${d.index + 1}</span>
                                ${d.isFlagged ? '<span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">🚩 Đã đánh dấu phân vân</span>' : ''}
                            </div>
                            <p class="text-sm font-bold text-white mb-1">${hub.escapeHtml(d.question.questionVi || d.question.questionEn)}</p>
                            <p class="text-xs text-slate-300 mb-2">Bạn chọn: <strong class="${d.isCorrect ? 'text-emerald-400' : 'text-rose-400'}">${hub.escapeHtml(d.userText)}</strong> · Đáp án đúng: <strong class="text-emerald-400">${d.question.correctKey ? d.question.correctKey + '. ' : ''}${hub.escapeHtml(d.question.correctAnswer)}</strong></p>
                            <p class="text-xs text-slate-400 leading-relaxed"><strong>Giải thích:</strong> ${hub.escapeHtml(d.question.explainRight)}</p>
                        </div>
                    `).join('') || '<div class="text-center text-xs text-slate-400 py-6">Không có câu hỏi nào khớp bộ lọc.</div>'}
                </div>
            </div>
        `;

        document.getElementById('examNewBtn').addEventListener('click', renderExamSetupView);
        const rwBtn = document.getElementById('examRetryWrongBtn');
        if (rwBtn) {
            rwBtn.addEventListener('click', () => {
                hub.startCustomPoolQuiz(`Ôn Lại ${wrongQs.length} Câu Sai Sau Thi Thử`, wrongQs);
            });
        }
        container.querySelectorAll('.exam-rev-filter').forEach(btn => {
            btn.addEventListener('click', () => {
                examState.reviewFilter = btn.dataset.revFilter;
                renderExamResultView();
            });
        });
    }

    // -------------------------------------------------------------------------
    // 3. AI 1-ON-1 MOCK INTERVIEW MODE (OPEN-ENDED, NO A/B/C/D)
    // -------------------------------------------------------------------------
    function getInterviewPool(scope) {
        const decks = hub.getBuiltInDecks();
        let targetIds = ['net-sec-200', 'm365-sop-61'];
        if (scope === 'netsec200') targetIds = ['net-sec-200'];
        else if (scope === 'm365') targetIds = ['m365-sop-61'];
        else if (scope === 'all341') targetIds = decks.map(d => d.id);

        return decks
            .filter(d => targetIds.includes(d.id))
            .flatMap(d => (d.questions || []).map(q => ({ ...q, _deckTitle: d.title })));
    }

    function ensureInterviewQueue(reset = false) {
        if (reset || interviewState.queue.length === 0) {
            interviewState.queue = hub.shuffleArray(getInterviewPool(interviewState.poolScope));
            interviewState.idx = 0;
        }
    }

    function extractKeywordHints(q) {
        const combined = `${q.correctAnswer || ''} ${q.explainRight || ''}`;
        const stopWords = new Set(['trong', 'nhung', 'nguoi', 'chinh', 'thiet', 'mang', 'thong', 'chuc', 'nang', 'duoc', 'khong', 'phai', 'nham', 'tranh', 'kiem', 'that', 'when', 'with', 'that', 'this', 'from', 'your']);
        const rawTokens = combined.match(/[A-Za-z0-9][A-Za-z0-9+._/-]{2,}/g) || [];
        const unique = [];
        for (const t of rawTokens) {
            const clean = t.replace(/[.,;:!?)]+$/, '');
            if (clean.length >= 2 && !stopWords.has(clean.toLowerCase()) && !unique.some(u => u.toLowerCase() === clean.toLowerCase())) {
                unique.push(clean);
            }
            if (unique.length >= 5) break;
        }
        return unique;
    }

    function evaluateInterviewLocally(q, userAnswer) {
        const uNorm = normalizeText(userAnswer);
        const uTokens = new Set((uNorm.match(/[a-z0-9]{2,}/g) || []));
        const targetRaw = `${q.correctAnswer || ''} ${q.explainRight || ''}`;
        const targetNorm = normalizeText(targetRaw);

        // Extract meaningful key terms (acronyms, protocols, commands, actions)
        const stopSet = new Set(['nhu', 'cua', 'voi', 'cho', 'nay', 'khi', 'hay', 'bao', 'dam', 'giup', 'la', 'mot', 'cac', 'duoc', 'khong', 'tranh', 'tren', 'bang', 'vao', 'the', 'and', 'for', 'with', 'that', 'this', 'from']);
        const keyTerms = (targetNorm.match(/[a-z0-9]{3,}/g) || []).filter(w => !stopSet.has(w));
        const uniqTerms = [...new Set(keyTerms)];

        const rawPrimary = (q.correctAnswer || '').split('(')[0].trim() || (q.correctAnswer || '');
        const primaryWords = normalizeText(rawPrimary).split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !stopSet.has(w));
        const allAnsWords = normalizeText(q.correctAnswer || '').split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !stopSet.has(w));

        const matchedPrimary = primaryWords.filter(w => uTokens.has(w) || uNorm.includes(w));
        const matchedCore = allAnsWords.filter(w => uTokens.has(w) || uNorm.includes(w));
        const matchedAll = uniqTerms.filter(w => uTokens.has(w) || uNorm.includes(w));

        const primaryRatio = primaryWords.length > 0 ? (matchedPrimary.length / primaryWords.length) : 0;
        const fullAnsRatio = allAnsWords.length > 0 ? (matchedCore.length / allAnsWords.length) : 0;
        const coreRatio = Math.max(primaryRatio, fullAnsRatio);

        const denom = Math.max(1, Math.min(7, uniqTerms.length));
        const expRatio = uniqTerms.length > 0 ? (matchedAll.length / denom) : 0;
        const lengthBonus = userAnswer.trim().length >= 50 ? 10 : (userAnswer.trim().length >= 25 ? 6 : 0);

        let score = Math.round(coreRatio * 52 + Math.min(1, expRatio) * 38 + lengthBonus);
        if (userAnswer.trim().length < 10) score = Math.min(score, 25);
        score = Math.max(15, Math.min(95, score));

        const matched = [];
        if (matchedCore.length > 0) {
            matched.push(`Nêu đúng khái niệm trọng tâm: ${matchedCore.slice(0, 5).join(', ').toUpperCase()}`);
        }
        if (matchedAll.length > matchedCore.length) {
            const extra = matchedAll.filter(w => !matchedCore.includes(w)).slice(0, 4);
            if (extra.length) matched.push(`Có nhắc tới bối cảnh kỹ thuật liên quan (${extra.join(', ')})`);
        }
        if (matched.length === 0) {
            matched.push('Đã chủ động diễn đạt ý hiểu của bản thân thay vì chọn trắc nghiệm.');
        }

        const missing = [];
        if (coreRatio < 0.7 && allAnsWords.length > 0) {
            missing.push(`Cần nhấn mạnh cụm từ khóa cốt lõi: "${q.correctAnswer}"`);
        }
        if (score < 78 && q.explainRight) {
            missing.push(`Cần giải thích rõ cơ chế / SOP hành động: ${q.explainRight}`);
        }
        if (q.explainWrong) {
            missing.push(`Điểm cộng khi phỏng vấn: giải thích ngắn gọn vì sao tránh phương án sai (${q.explainWrong.slice(0, 140)}${q.explainWrong.length > 140 ? '...' : ''})`);
        }

        const verdict = score >= 80
            ? 'Xuất sắc — Trả lời chuẩn kỹ sư thực chiến!'
            : (score >= 60 ? 'Đạt yêu cầu — Cần mài sắc thêm ý SOP' : 'Chưa đủ ý — Xem gợi ý câu trả lời ăn điểm');

        const modelAnswer = `${q.correctAnswer}. ${q.explainRight || ''}`.trim();
        return {
            source: 'local',
            score,
            verdict,
            matched,
            missing,
            modelAnswer,
            tip: 'Mẹo phỏng vấn 1-1: Mở đầu chốt thẳng tên giải pháp/chính sách, sau đó nêu 1 lý do kỹ thuật hoặc rủi ro ngăn chặn được.'
        };
    }

    function parseGeminiInterviewJson(raw) {
        if (!raw) return null;
        try {
            const cleaned = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
            const first = cleaned.indexOf('{');
            const last = cleaned.lastIndexOf('}');
            if (first === -1 || last === -1) return null;
            const parsed = JSON.parse(cleaned.slice(first, last + 1));
            if (typeof parsed.score !== 'number') return null;
            return {
                source: 'gemini',
                score: Math.max(0, Math.min(100, Math.round(parsed.score))),
                verdict: String(parsed.verdict || 'Đã chấm xong'),
                matched: Array.isArray(parsed.matched) ? parsed.matched : [],
                missing: Array.isArray(parsed.missing) ? parsed.missing : [],
                modelAnswer: String(parsed.modelAnswer || ''),
                tip: String(parsed.tip || '')
            };
        } catch (e) {
            return null;
        }
    }

    function renderInterviewView() {
        hub.setChromeHidden(false);
        ensureInterviewQueue(false);
        const q = interviewState.queue[interviewState.idx];
        const container = document.getElementById('viewInterview');
        if (!container || !q) return;

        const hints = extractKeywordHints(q);

        container.innerHTML = `
            <!-- Interview Top Bar -->
            <div class="glass-card rounded-2xl p-4 border border-violet-500/30 flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2.5">
                    <span class="px-3 py-1 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/30 text-xs font-bold flex items-center gap-1.5">
                        <i class="fas fa-user-tie"></i> Phỏng Vấn 1-1 AI (Ẩn A/B/C/D)
                    </span>
                    <select id="interviewPoolSelect" class="bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-violet-400">
                        <option value="netsec_m365" ${interviewState.poolScope === 'netsec_m365' ? 'selected' : ''}>🌐 Trộn 200 Mạng/Bảo mật + 61 M365 SOP (261 câu)</option>
                        <option value="netsec200" ${interviewState.poolScope === 'netsec200' ? 'selected' : ''}>🛡️ Bộ 200 Câu Mạng, Bảo mật & Hệ thống</option>
                        <option value="m365" ${interviewState.poolScope === 'm365' ? 'selected' : ''}>☁️ Bộ 61 Tình Huống M365 Admin SOP</option>
                        <option value="all341" ${interviewState.poolScope === 'all341' ? 'selected' : ''}>🔥 Toàn bộ 341 câu</option>
                    </select>
                </div>

                <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 font-terminal text-slate-300">
                        Đã luyện: <strong class="text-violet-300">${interviewState.practicedCount}</strong>
                    </span>
                    <button id="toggleInterviewHintBtn" type="button" class="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold cursor-pointer">
                        <i class="fas fa-lightbulb mr-1"></i> Gợi ý từ khóa
                    </button>
                    <button id="nextInterviewQBtn" type="button" class="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 cursor-pointer">
                        <i class="fas fa-random mr-1"></i> Rút câu khác
                    </button>
                </div>
            </div>

            <!-- Interviewer Prompt & User Answer Card -->
            <div class="glass-card rounded-3xl p-6 sm:p-8 border border-slate-700/80 space-y-5">
                <div class="flex items-start gap-3.5">
                    <div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-500 to-sky-500 text-white flex items-center justify-center text-lg shadow shrink-0">
                        <i class="fas fa-microphone-alt"></i>
                    </div>
                    <div class="flex-1 space-y-2">
                        <div class="flex flex-wrap items-center gap-2 text-[11px] font-terminal text-violet-300">
                            <span>TECH LEAD INTERVIEWER</span> ·
                            <span class="text-slate-400">${hub.escapeHtml(q.section || q._deckTitle)}</span> ·
                            <span class="px-2 py-0.5 rounded bg-slate-800 text-amber-300">Chế độ tự luận 100%</span>
                        </div>
                        <h3 class="text-lg sm:text-xl font-bold text-white leading-relaxed">${hub.escapeHtml(q.questionVi || q.questionEn)}</h3>
                        ${q.questionEn && q.questionVi ? `<p class="text-xs sm:text-sm text-sky-300/90 italic">EN: ${hub.escapeHtml(q.questionEn)}</p>` : ''}
                    </div>
                </div>

                <div id="interviewHintBox" class="${interviewState.hintVisible ? '' : 'hidden'} p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-wrap items-center gap-2">
                    <span class="font-bold"><i class="fas fa-key mr-1"></i> Từ khóa gợi ý:</span>
                    ${hints.map(h => `<span class="px-2 py-0.5 rounded bg-slate-900/90 border border-amber-500/30 font-terminal">${hub.escapeHtml(h)}</span>`).join('')}
                </div>

                <div class="space-y-3">
                    <label for="interviewAnswerInput" class="block text-xs font-semibold text-slate-300">Câu trả lời của bạn (hãy trả lời như đang phỏng vấn trực tiếp):</label>
                    <textarea id="interviewAnswerInput" rows="5" placeholder="VD: Tôi sẽ kiểm tra... áp dụng chính sách... vì lý do kỹ thuật..." class="w-full bg-slate-950/85 border border-slate-700 rounded-2xl p-4 text-xs sm:text-sm text-white leading-relaxed focus:outline-none focus:border-violet-400"></textarea>
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <span class="text-[11px] text-slate-400">Không có đáp án A/B/C/D để tránh "đoán mò" — AI sẽ chấm theo ý đúng & ý thiếu.</span>
                        <button id="submitInterviewBtn" type="button" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-sky-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-500/25 flex items-center gap-2 cursor-pointer">
                            <i class="fas fa-paper-plane"></i> AI Chấm Ý & Sửa Bài
                        </button>
                    </div>
                </div>

                <!-- Feedback Mount -->
                <div id="interviewFeedbackMount" class="hidden"></div>
            </div>
        `;

        document.getElementById('interviewPoolSelect').addEventListener('change', (e) => {
            interviewState.poolScope = e.target.value;
            interviewState.hintVisible = false;
            ensureInterviewQueue(true);
            renderInterviewView();
        });

        document.getElementById('toggleInterviewHintBtn').addEventListener('click', () => {
            interviewState.hintVisible = !interviewState.hintVisible;
            const box = document.getElementById('interviewHintBox');
            if (box) box.classList.toggle('hidden', !interviewState.hintVisible);
        });

        document.getElementById('nextInterviewQBtn').addEventListener('click', () => {
            interviewState.idx = (interviewState.idx + 1) % interviewState.queue.length;
            interviewState.hintVisible = false;
            interviewState.graded = false;
            renderInterviewView();
        });

        document.getElementById('submitInterviewBtn').addEventListener('click', () => gradeCurrentInterviewQuestion(q));
    }

    async function gradeCurrentInterviewQuestion(q) {
        const input = document.getElementById('interviewAnswerInput');
        const btn = document.getElementById('submitInterviewBtn');
        const mount = document.getElementById('interviewFeedbackMount');
        if (!input || !mount) return;

        const userText = input.value.trim();
        if (userText.length < 4) {
            hub.showToast('Hãy gõ câu trả lời ngắn bằng lời của bạn trước khi nhờ AI chấm nhé!', 'info');
            input.focus();
            return;
        }

        btn.disabled = true;
        mount.classList.remove('hidden');
        mount.innerHTML = `<div class="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs flex items-center gap-2.5"><i class="fas fa-spinner fa-spin text-base"></i> AI Interviewer đang đối chiếu ý đúng / ý thiếu của bạn với chuẩn kỹ thuật...</div>`;

        const prompt = `Bạn là Senior System & Network Hiring Manager đang phỏng vấn 1-1 ứng viên.
Câu hỏi phỏng vấn:
- VI: ${q.questionVi || ''}
- EN: ${q.questionEn || ''}

Đáp án chuẩn tham chiếu: ${q.correctAnswer}
Giải thích chuyên môn: ${q.explainRight || ''}
Các hiểu nhầm thường gặp: ${q.explainWrong || ''}

Câu trả lời tự luận của ứng viên:
"${userText}"

Hãy chấm điểm khách quan và trả về DUY NHẤT 1 JSON object hợp lệ (không markdown dư thừa) theo schema:
{
  "score": <số nguyên 0..100>,
  "verdict": "<Nhận xét ngắn gọn 1 câu>",
  "matched": ["<Ý đúng ứng viên đã nói được>"],
  "missing": ["<Ý quan trọng còn thiếu hoặc chưa rõ>"],
  "modelAnswer": "<Câu trả lời mẫu 2-4 câu sắc bén, ăn điểm phỏng vấn bằng Tiếng Việt kèm thuật ngữ chuẩn>",
  "tip": "<1 mẹo nhỏ khi trả lời nhà tuyển dụng>"
}`;

        let result = null;
        try {
            const raw = await hub.callGemini(prompt, 1200);
            result = parseGeminiInterviewJson(raw);
        } catch (e) {}

        if (!result) {
            result = evaluateInterviewLocally(q, userText);
        }

        btn.disabled = false;
        interviewState.practicedCount++;
        interviewState.graded = true;
        recordQuestionOutcome(q, result.score >= 60);

        const scoreColor = result.score >= 80 ? 'text-emerald-400 border-emerald-500/40 bg-emerald-950/30'
            : (result.score >= 60 ? 'text-sky-300 border-sky-500/40 bg-sky-950/30' : 'text-amber-300 border-amber-500/40 bg-rose-950/20');

        mount.innerHTML = `
            <div class="rounded-2xl p-5 border space-y-4 ${scoreColor}">
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                    <div class="flex items-center gap-3">
                        <span id="interviewScoreBadge" class="px-3.5 py-1.5 rounded-xl bg-slate-950/80 border border-white/15 font-terminal font-extrabold text-lg">${result.score}/100</span>
                        <div>
                            <div class="text-sm sm:text-base font-bold text-white">${hub.escapeHtml(result.verdict)}</div>
                            <div class="text-[11px] text-slate-300">${result.source === 'gemini' ? 'Chấm bởi Google Gemini Interviewer ⚡' : 'Chấm bởi Semantic Rubric Engine ⚡'}</div>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div class="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/25 space-y-1.5">
                        <div class="font-bold text-emerald-400 flex items-center gap-1.5"><i class="fas fa-check-circle"></i> Ý đã đúng / Ghi nhận:</div>
                        <ul class="list-disc list-inside space-y-1 text-slate-200">
                            ${(result.matched.length ? result.matched : ['Đã nắm đúng hướng xử lý']).map(m => `<li>${hub.escapeHtml(m)}</li>`).join('')}
                        </ul>
                    </div>
                    <div class="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/25 space-y-1.5">
                        <div class="font-bold text-amber-300 flex items-center gap-1.5"><i class="fas fa-plus-circle"></i> Ý còn thiếu / Nên bổ sung:</div>
                        <ul class="list-disc list-inside space-y-1 text-slate-200">
                            ${(result.missing.length ? result.missing : ['Đã bao phủ đầy đủ ý chính']).map(m => `<li>${hub.escapeHtml(m)}</li>`).join('')}
                        </ul>
                    </div>
                </div>

                <div class="p-4 rounded-xl bg-slate-950/80 border border-violet-500/35 space-y-1.5 text-xs sm:text-sm">
                    <div class="font-bold text-violet-300 flex items-center gap-1.5"><i class="fas fa-award"></i> Câu trả lời mẫu "Ăn điểm" Phỏng vấn:</div>
                    <p class="text-slate-100 leading-relaxed">${hub.escapeHtml(result.modelAnswer)}</p>
                    ${result.tip ? `<p class="text-[11px] text-sky-300 pt-1"><i class="fas fa-comment-dots mr-1"></i> ${hub.escapeHtml(result.tip)}</p>` : ''}
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span class="text-[11px] text-slate-300">Đáp án tham chiếu đầy đủ: <strong>${q.correctKey ? q.correctKey + '. ' : ''}${hub.escapeHtml(q.correctAnswer)}</strong></span>
                    <button id="interviewGoNextBtn" type="button" class="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5">
                        Câu tiếp theo <i class="fas fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;

        document.getElementById('interviewGoNextBtn').addEventListener('click', () => {
            interviewState.idx = (interviewState.idx + 1) % interviewState.queue.length;
            interviewState.hintVisible = false;
            interviewState.graded = false;
            renderInterviewView();
        });
    }

    // -------------------------------------------------------------------------
    // 4. MOBILE-FIRST 3D FLIP FLASHCARD VIEW
    // -------------------------------------------------------------------------
    function buildFlashcardPool() {
        const allDecks = hub.getAllDecks();
        let list = [];
        if (fcState.scope === 'due') {
            list = computeSmartReviewReport().dueQuestions;
            if (list.length === 0) {
                list = allDecks.flatMap(d => (d.questions || []).map(q => ({ ...q, _deckTitle: d.title })));
            }
        } else if (fcState.scope === 'all') {
            list = allDecks.flatMap(d => (d.questions || []).map(q => ({ ...q, _deckTitle: d.title })));
        } else {
            const target = allDecks.find(d => d.id === fcState.scope);
            if (target) {
                list = (target.questions || []).map(q => ({ ...q, _deckTitle: target.title }));
            }
        }
        fcState.cards = list;
        fcState.index = 0;
        fcState.flipped = false;
    }

    function renderFlashcardsView(keepPool = false) {
        hub.setChromeHidden(false);
        if (!keepPool || fcState.cards.length === 0) {
            buildFlashcardPool();
        }
        const container = document.getElementById('viewFlashcards');
        if (!container) return;

        const allDecks = hub.getAllDecks();
        const dueLen = computeSmartReviewReport().dueQuestions.length;
        const total = fcState.cards.length;
        const card = fcState.cards[fcState.index];
        const p = ensureProgressExtensions();

        if (!card) {
            container.innerHTML = `<div class="glass-card rounded-3xl p-8 text-center text-slate-400">Không có thẻ nào khả dụng.</div>`;
            return;
        }

        const isMastered = p.masteredIds.includes(card.id);
        const isWrong = p.wrongIds.includes(card.id);
        const statusBadge = isWrong
            ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">Cần ôn lại</span>'
            : (isMastered ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Đã thuộc</span>'
                : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">Thẻ mới</span>');

        container.innerHTML = `
            <!-- Top Filter & Shuffle Bar -->
            <div class="glass-card rounded-2xl p-4 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
                    <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5 shrink-0"><i class="fas fa-clone"></i> Bộ thẻ:</span>
                    <select id="fcDeckSelect" class="flex-1 sm:flex-initial sm:max-w-[320px] bg-slate-950/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400">
                        <option value="all" ${fcState.scope === 'all' ? 'selected' : ''}>🌐 Toàn bộ tất cả bộ đề</option>
                        <option value="due" ${fcState.scope === 'due' ? 'selected' : ''}>⏰ Thẻ đến hạn / Hay sai (${dueLen} câu)</option>
                        ${allDecks.map(d => `<option value="${hub.escapeHtml(d.id)}" ${fcState.scope === d.id ? 'selected' : ''}>📘 ${hub.escapeHtml(d.title)} (${(d.questions || []).length})</option>`).join('')}
                    </select>
                </div>

                <div class="flex items-center gap-2">
                    <span id="fcCounterBadge" class="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-terminal font-bold text-sky-300">${fcState.index + 1} / ${total}</span>
                    <button id="fcShuffleBtn" type="button" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold border border-slate-700 cursor-pointer">
                        <i class="fas fa-random mr-1"></i> Trộn thẻ
                    </button>
                </div>
            </div>

            <!-- 3D Flip Scene -->
            <div class="fc-scene select-none" id="fcScene">
                <div id="fcCard3d" class="fc-card ${fcState.flipped ? 'is-flipped' : ''}" role="button" tabindex="0" aria-label="Chạm để lật flashcard">
                    <!-- FRONT FACE -->
                    <div class="fc-face fc-face-front rounded-3xl p-6 sm:p-9 border-2 border-sky-500/35 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 flex flex-col justify-between gap-5 shadow-2xl min-h-[320px]">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-terminal bg-amber-500/15 text-amber-300 border border-amber-500/30">${hub.escapeHtml(card.section || card._deckTitle || 'Flashcard')}</span>
                            ${statusBadge}
                        </div>

                        <div class="space-y-3 my-auto py-2">
                            ${card.questionEn ? `<h3 class="text-lg sm:text-2xl font-bold text-white leading-snug">${hub.escapeHtml(card.questionEn)}</h3>` : ''}
                            ${card.questionVi ? `<p class="text-sm sm:text-base text-sky-300 leading-relaxed bg-sky-500/5 border-l-2 border-sky-500/50 pl-3.5 py-1.5 rounded-r-lg">${card.questionEn ? 'VI: ' : ''}${hub.escapeHtml(card.questionVi)}</p>` : ''}
                        </div>

                        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                            <span><i class="fas fa-hand-pointer text-amber-400 mr-1.5"></i> Chạm vào thẻ (hoặc Space) để lật đáp án</span>
                            <span class="hidden sm:inline font-terminal text-[11px]">← / → đổi thẻ</span>
                        </div>
                    </div>

                    <!-- BACK FACE -->
                    <div class="fc-face fc-face-back rounded-3xl p-6 sm:p-9 border-2 border-emerald-500/45 bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-900 flex flex-col justify-between gap-4 shadow-2xl min-h-[320px]">
                        <div class="flex items-center justify-between gap-2">
                            <span class="px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                                <i class="fas fa-check-circle mr-1"></i> Đáp Án & SOP Chi Tiết
                            </span>
                            <span class="text-[11px] font-terminal text-slate-400">Mặt sau #${fcState.index + 1}</span>
                        </div>

                        <div class="space-y-3 my-auto">
                            <div class="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35">
                                <div class="text-xs font-bold text-emerald-300 uppercase mb-1">Đáp án chuẩn:</div>
                                <div class="text-base sm:text-lg font-extrabold text-white">${card.correctKey ? hub.escapeHtml(card.correctKey) + '. ' : ''}${hub.escapeHtml(card.correctAnswer)}</div>
                            </div>
                            ${card.explainRight ? `
                            <div class="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 text-xs sm:text-sm text-slate-200 leading-relaxed">
                                <strong class="text-sky-400 block mb-1"><i class="fas fa-clipboard-check mr-1"></i> Giải thích / Quy trình SOP:</strong>
                                ${hub.escapeHtml(card.explainRight)}
                            </div>` : ''}
                            ${card.explainWrong ? `
                            <div class="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
                                <strong class="text-amber-400">Lưu ý tránh nhầm:</strong> ${hub.escapeHtml(card.explainWrong)}
                            </div>` : ''}
                        </div>

                        <div class="pt-2 border-t border-slate-800/80 text-xs text-slate-400 text-center">
                            <i class="fas fa-sync-alt mr-1 text-emerald-400"></i> Chạm thẻ để lật lại mặt câu hỏi — Chọn mức độ nhớ ở bên dưới
                        </div>
                    </div>
                </div>
            </div>

            <!-- Spaced-Repetition Self-Rating & Nav Controls (Mobile Thumb Friendly) -->
            <div class="grid grid-cols-3 gap-2.5">
                <button id="fcRateHardBtn" type="button" class="py-3 px-2 rounded-2xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/35 text-xs font-bold transition cursor-pointer">
                    😰 Chưa nhớ
                </button>
                <button id="fcRateMedBtn" type="button" class="py-3 px-2 rounded-2xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/35 text-xs font-bold transition cursor-pointer">
                    🤔 Nhớ tạm (+1d)
                </button>
                <button id="fcRateEasyBtn" type="button" class="py-3 px-2 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/35 text-xs font-bold transition cursor-pointer">
                    😎 Đã thuộc (+7d)
                </button>
            </div>

            <div class="flex items-center justify-between gap-3">
                <button id="fcPrevBtn" type="button" class="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer">
                    <i class="fas fa-chevron-left mr-1"></i> Thẻ trước
                </button>
                <button id="fcFlipBtn" type="button" class="py-2.5 px-5 rounded-xl bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-white border border-sky-500/35 text-xs font-bold cursor-pointer">
                    <i class="fas fa-sync-alt mr-1"></i> Lật thẻ
                </button>
                <button id="fcNextBtn" type="button" class="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer">
                    Thẻ tiếp <i class="fas fa-chevron-right ml-1"></i>
                </button>
            </div>
        `;

        const cardEl = document.getElementById('fcCard3d');
        const toggleFlip = () => {
            fcState.flipped = !fcState.flipped;
            cardEl.classList.toggle('is-flipped', fcState.flipped);
        };

        cardEl.addEventListener('click', toggleFlip);
        cardEl.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches[0]) {
                fcState.touchStartX = e.touches[0].clientX;
                fcState.touchStartY = e.touches[0].clientY;
            }
        }, { passive: true });
        cardEl.addEventListener('touchend', (e) => {
            if (fcState.touchStartX === null || !e.changedTouches || !e.changedTouches[0]) return;
            const dx = e.changedTouches[0].clientX - fcState.touchStartX;
            const dy = e.changedTouches[0].clientY - fcState.touchStartY;
            fcState.touchStartX = null;
            fcState.touchStartY = null;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                if (dx < 0) stepFlashcard(1);
                else stepFlashcard(-1);
            }
        }, { passive: true });

        document.getElementById('fcFlipBtn').addEventListener('click', toggleFlip);
        document.getElementById('fcPrevBtn').addEventListener('click', () => stepFlashcard(-1));
        document.getElementById('fcNextBtn').addEventListener('click', () => stepFlashcard(1));

        document.getElementById('fcDeckSelect').addEventListener('change', (e) => {
            fcState.scope = e.target.value;
            renderFlashcardsView(false);
        });

        document.getElementById('fcShuffleBtn').addEventListener('click', () => {
            fcState.cards = hub.shuffleArray(fcState.cards);
            fcState.index = 0;
            fcState.flipped = false;
            renderFlashcardsView(true);
            hub.showToast('Đã trộn ngẫu nhiên bộ Flashcard!', 'success');
        });

        const rateCard = (difficulty) => {
            const isOk = difficulty !== 'hard';
            recordQuestionOutcome(card, isOk, difficulty);
            hub.showToast(
                difficulty === 'hard'
                    ? 'Đã đánh dấu Cần ôn lại ngay!'
                    : (difficulty === 'medium' ? 'Đã lưu hẹn ôn lại sau 1 ngày!' : 'Tuyệt vời! Đã nâng cấp trí nhớ Spaced Repetition!'),
                difficulty === 'hard' ? 'info' : 'success'
            );
            stepFlashcard(1);
        };

        document.getElementById('fcRateHardBtn').addEventListener('click', () => rateCard('hard'));
        document.getElementById('fcRateMedBtn').addEventListener('click', () => rateCard('medium'));
        document.getElementById('fcRateEasyBtn').addEventListener('click', () => rateCard('easy'));
    }

    function stepFlashcard(delta) {
        const len = fcState.cards.length;
        if (!len) return;
        fcState.index = (fcState.index + delta + len) % len;
        fcState.flipped = false;
        renderFlashcardsView(true);
    }

    // Keyboard shortcuts when inside Flashcards tab
    window.addEventListener('keydown', (e) => {
        const fcView = document.getElementById('viewFlashcards');
        if (!fcView || fcView.classList.contains('hidden')) return;
        if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

        if (e.key === ' ') {
            e.preventDefault();
            const cardEl = document.getElementById('fcCard3d');
            if (cardEl) {
                fcState.flipped = !fcState.flipped;
                cardEl.classList.toggle('is-flipped', fcState.flipped);
            }
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepFlashcard(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            stepFlashcard(-1);
        }
    });

    // -------------------------------------------------------------------------
    // Public Bootstrap Bridge
    // -------------------------------------------------------------------------
    window.initStudyFeatures = function (studyHubBridge) {
        hub = studyHubBridge;
        ensureProgressExtensions();
        renderSmartReviewBanner();

        window.StudyFeatures = {
            onQuestionRecorded: (q, isCorrect) => recordQuestionOutcome(q, isCorrect),
            refreshBanner: () => renderSmartReviewBanner(),
            onSwitchView: (viewName) => {
                if (viewName === 'exam') {
                    if (!examState.active && !examState.submitted) renderExamSetupView();
                    else if (examState.submitted) renderExamResultView();
                } else if (viewName === 'interview') {
                    renderInterviewView();
                } else if (viewName === 'flashcards') {
                    renderFlashcardsView(false);
                } else {
                    stopExamTimer();
                    examState.active = false;
                }
            },
            evaluateInterviewLocallyForTest: (q, ans) => evaluateInterviewLocally(q, ans),
            getSmartReviewReportForTest: () => computeSmartReviewReport()
        };
    };
})();
