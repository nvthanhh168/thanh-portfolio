(function () {
    'use strict';

    const THEME_MODE_KEY = 'portfolio_color_mode';
    const LIKES_COUNTS_KEY = 'portfolio_project_likes_v1';
    const USER_LIKED_KEY = 'portfolio_liked_projects_v1';
    const GUESTBOOK_LOCAL_KEY = 'portfolio_guestbook_v1';

    const DEFAULT_LIKE_COUNTS = {
        'netuptime': 18,
        'vntt-itam': 16,
        'm365-migration': 11,
        'ad-infrastructure': 9,
        'enterprise-network': 14,
        'endpoint-security': 12
    };

    const isEn = document.documentElement.lang === 'en' || window.location.pathname.includes('-en');

    // -------------------------------------------------------------------------
    // 1. SOFT EYE-COMFORT LIGHT THEME CSS & SWITCHER
    // -------------------------------------------------------------------------
    const lightCss = `
/* ===== UX SUITE: SOFT LIGHT THEME (EYE-COMFORT READER & PORTFOLIO) ===== */
html.light-mode body {
    background-color: #f4f7fb !important;
    color: #0f172a !important;
}
html.light-mode nav {
    background-color: rgba(255, 255, 255, 0.92) !important;
    border-color: #e2e8f0 !important;
    box-shadow: 0 4px 20px -10px rgba(15, 23, 42, 0.1) !important;
}
html.light-mode #mobile-menu {
    background-color: #ffffff !important;
    border-color: #e2e8f0 !important;
}
html.light-mode footer {
    background-color: #e2e8f0 !important;
    border-color: #cbd5e1 !important;
}
html.light-mode .glass-card,
html.light-mode .glass-panel {
    background: rgba(255, 255, 255, 0.94) !important;
    border-color: rgba(148, 163, 184, 0.35) !important;
    box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.08) !important;
}
html.light-mode .glass-card:hover {
    border-color: rgba(14, 165, 233, 0.45) !important;
}
html.light-mode [class*="bg-slate-950"]:not(#terminalModal):not(#terminalModal *):not(pre):not(code):not(#cute-ai-bot-root *),
html.light-mode [class*="bg-slate-900"]:not(#terminalModal):not(#terminalModal *):not(#cute-ai-bot-root *):not(pre) {
    background-color: #ffffff !important;
}
html.light-mode [class*="bg-slate-800"]:not(#terminalModal):not(#terminalModal *):not(#cute-ai-bot-root *):not(pre):not(.bg-gradient-to-r) {
    background-color: #f1f5f9 !important;
}
html.light-mode section[class*="bg-slate-900"],
html.light-mode section[class*="bg-slate-950"] {
    background-color: #edf2f7 !important;
}
html.light-mode [class*="border-slate-800"]:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode [class*="border-slate-700"]:not(#terminalModal *):not(#cute-ai-bot-root *) {
    border-color: #cbd5e1 !important;
}
html.light-mode [class*="from-slate-900"] {
    --tw-gradient-from: #ffffff !important;
    --tw-gradient-via: #f8fafc !important;
    --tw-gradient-to: #f1f5f9 !important;
}

/* Typography contrast adjustments inside Light Mode */
html.light-mode .text-white:not(.bg-gradient-to-r):not(.bg-gradient-to-r *):not([class*="bg-sky-500"]):not([class*="bg-sky-600"]):not([class*="bg-rose-500"]):not([class*="bg-emerald-500"]):not([class*="bg-indigo-500"]):not([class*="bg-violet-500"]):not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #0f172a !important;
}
html.light-mode .bg-gradient-to-r,
html.light-mode .bg-gradient-to-r *,
html.light-mode button.bg-sky-500,
html.light-mode button.bg-sky-600,
html.light-mode button.bg-rose-500,
html.light-mode a.bg-sky-500 {
    color: #ffffff !important;
}
html.light-mode .text-slate-950,
html.light-mode .bg-amber-500,
html.light-mode .bg-amber-500 * {
    color: #0f172a !important;
}
html.light-mode .text-slate-100:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-slate-200:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #1e293b !important;
}
html.light-mode .text-slate-300:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #334155 !important;
}
html.light-mode .text-slate-400:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-slate-500:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #475569 !important;
}
html.light-mode .text-sky-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-sky-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #0369a1 !important;
}
html.light-mode .text-emerald-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-emerald-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #047857 !important;
}
html.light-mode .text-amber-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-amber-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #b45309 !important;
}
html.light-mode .text-rose-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-rose-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #be123c !important;
}
html.light-mode .text-violet-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-violet-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #6d28d9 !important;
}
html.light-mode .text-indigo-300:not(#terminalModal *):not(#cute-ai-bot-root *),
html.light-mode .text-indigo-400:not(#terminalModal *):not(#cute-ai-bot-root *) {
    color: #4338ca !important;
}
html.light-mode input:not(#cute-ai-bot-root *):not(#terminalModal *),
html.light-mode textarea:not(#cute-ai-bot-root *):not(#terminalModal *),
html.light-mode select:not(#cute-ai-bot-root *):not(#terminalModal *) {
    background-color: #ffffff !important;
    color: #0f172a !important;
    border-color: #cbd5e1 !important;
}
html.light-mode .option-btn.opt-correct {
    background-color: #dcfce7 !important;
    border-color: #16a34a !important;
    color: #14532d !important;
}
html.light-mode .option-btn.opt-wrong {
    background-color: #ffe4e6 !important;
    border-color: #e11d48 !important;
    color: #881337 !important;
}
html.light-mode .fc-face {
    background-color: #ffffff !important;
    color: #0f172a !important;
}
html.light-mode pre:not(#terminal-output):not(#terminal-output *):not(#terminalModal *) {
    background-color: #0f172a !important;
    color: #e2e8f0 !important;
}
@keyframes heartPop {
    0% { transform: scale(1); }
    45% { transform: scale(1.3); }
    100% { transform: scale(1); }
}
.ux-heart-pop {
    animation: heartPop 0.35s ease;
}
`;

    function injectStyles() {
        if (document.getElementById('ux-suite-styles')) return;
        const style = document.createElement('style');
        style.id = 'ux-suite-styles';
        style.textContent = lightCss;
        document.head.appendChild(style);
    }

    function getThemeMode() {
        try {
            return localStorage.getItem(THEME_MODE_KEY) === 'light' ? 'light' : 'dark';
        } catch (e) {
            return 'dark';
        }
    }

    function applyThemeMode(mode) {
        const isLight = mode === 'light';
        document.documentElement.classList.toggle('light-mode', isLight);
        try {
            localStorage.setItem(THEME_MODE_KEY, isLight ? 'light' : 'dark');
        } catch (e) {}

        document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
            btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
            const compact = btn.dataset.compact === 'true';
            if (isLight) {
                btn.innerHTML = compact
                    ? `<i class="fas fa-moon text-indigo-600"></i>`
                    : `<i class="fas fa-moon text-indigo-600"></i> <span>Dark</span>`;
                btn.title = isEn ? 'Switch to Dark Cyber mode' : 'Chuyển sang giao diện Tối (Dark Cyber)';
            } else {
                btn.innerHTML = compact
                    ? `<i class="fas fa-sun text-amber-400"></i>`
                    : `<i class="fas fa-sun text-amber-400"></i> <span>${isEn ? 'Light' : 'Sáng dịu'}</span>`;
                btn.title = isEn ? 'Switch to Soft Light mode' : 'Chuyển sang chế độ Sáng dịu mắt';
            }
        });
    }

    function toggleThemeMode() {
        const next = getThemeMode() === 'dark' ? 'light' : 'dark';
        applyThemeMode(next);
    }

    function mountThemeToggles() {
        // Bind existing placed buttons (e.g. study.html, blog.html)
        const existingBtns = document.querySelectorAll('#themeToggleBtn, [data-theme-toggle]');
        if (existingBtns.length > 0) {
            existingBtns.forEach(btn => {
                btn.setAttribute('data-theme-toggle', 'true');
                if (!btn.dataset.uxBound) {
                    btn.dataset.uxBound = 'true';
                    btn.addEventListener('click', toggleThemeMode);
                }
            });
        }

        // Auto-inject into main index/blog/study nav bars if desktop toggle is absent
        if (!document.getElementById('themeToggleBtn')) {
            const nav = document.querySelector('nav');
            if (nav) {
                // index.html / index-en.html desktop language container
                const desktopRightGroup = nav.querySelector('.hidden.xl\\:flex .border-l.pl-2\\.5');
                const mobileGroup = nav.querySelector('.flex.items-center.gap-4.xl\\:hidden');

                if (desktopRightGroup) {
                    const btn = document.createElement('button');
                    btn.id = 'themeToggleBtn';
                    btn.type = 'button';
                    btn.setAttribute('data-theme-toggle', 'true');
                    btn.className = 'ml-1 px-2.5 py-1 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-600/60 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition cursor-pointer';
                    btn.addEventListener('click', toggleThemeMode);
                    desktopRightGroup.appendChild(btn);
                }
                if (mobileGroup) {
                    const mBtn = document.createElement('button');
                    mBtn.id = 'themeToggleBtnMobile';
                    mBtn.type = 'button';
                    mBtn.dataset.compact = 'true';
                    mBtn.setAttribute('data-theme-toggle', 'true');
                    mBtn.className = 'w-8 h-8 rounded-full bg-slate-800/90 border border-slate-600/60 flex items-center justify-center text-sm cursor-pointer';
                    mBtn.addEventListener('click', toggleThemeMode);
                    mobileGroup.insertBefore(mBtn, mobileGroup.firstChild);
                }
            }
        }

        applyThemeMode(getThemeMode());
    }

    // -------------------------------------------------------------------------
    // 2. HTML ESCAPE & STORAGE HELPERS
    // -------------------------------------------------------------------------
    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function loadJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function saveJson(key, val) {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {}
    }

    // -------------------------------------------------------------------------
    // 3. PROJECT LIKE ❤️ SYSTEM
    // -------------------------------------------------------------------------
    let likeCounts = { ...DEFAULT_LIKE_COUNTS, ...loadJson(LIKES_COUNTS_KEY, {}) };
    let userLiked = loadJson(USER_LIKED_KEY, {});

    function renderLikeButtons() {
        document.querySelectorAll('.project-like-btn[data-project-id]').forEach(btn => {
            const pid = btn.dataset.projectId;
            const liked = Boolean(userLiked[pid]);
            const count = Number(likeCounts[pid] ?? DEFAULT_LIKE_COUNTS[pid] ?? 0);

            btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
            btn.className = liked
                ? 'project-like-btn px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-sm'
                : 'project-like-btn px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer';
            btn.innerHTML = `<i class="${liked ? 'fas' : 'far'} fa-heart text-rose-400"></i> <span>${count}</span>`;
        });
    }

    async function syncLikesFromCloud() {
        const fb = window.PortfolioFirebase;
        if (!fb || !fb.db) return;
        try {
            const snap = await fb.getDoc(fb.doc(fb.db, 'portfolioData', 'projectLikes'));
            if (snap.exists() && snap.data() && snap.data().counts) {
                const remote = snap.data().counts;
                Object.keys(DEFAULT_LIKE_COUNTS).forEach(k => {
                    const rVal = Number(remote[k] ?? 0);
                    const lVal = Number(likeCounts[k] ?? DEFAULT_LIKE_COUNTS[k] ?? 0);
                    likeCounts[k] = Math.max(rVal, lVal);
                });
                saveJson(LIKES_COUNTS_KEY, likeCounts);
                renderLikeButtons();
            }
        } catch (e) {}
    }

    async function pushLikesToCloud() {
        const fb = window.PortfolioFirebase;
        if (!fb || !fb.db || !fb.setDoc) return;
        try {
            await fb.setDoc(fb.doc(fb.db, 'portfolioData', 'projectLikes'), {
                counts: likeCounts,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } catch (e) {}
    }

    function mountProjectLikes() {
        const slots = document.querySelectorAll('.project-like-slot[data-project-like]');
        if (slots.length === 0) return;

        slots.forEach(slot => {
            const pid = slot.dataset.projectLike;
            slot.innerHTML = `<button type="button" class="project-like-btn" data-project-id="${esc(pid)}" title="${isEn ? 'Appreciate this project' : 'Thả tim yêu thích dự án'}"></button>`;
        });

        renderLikeButtons();

        document.querySelectorAll('.project-like-btn[data-project-id]').forEach(btn => {
            btn.addEventListener('click', () => {
                const pid = btn.dataset.projectId;
                const currentlyLiked = Boolean(userLiked[pid]);
                const curCount = Number(likeCounts[pid] ?? DEFAULT_LIKE_COUNTS[pid] ?? 0);

                if (currentlyLiked) {
                    userLiked[pid] = false;
                    likeCounts[pid] = Math.max(0, curCount - 1);
                } else {
                    userLiked[pid] = true;
                    likeCounts[pid] = curCount + 1;
                }

                saveJson(USER_LIKED_KEY, userLiked);
                saveJson(LIKES_COUNTS_KEY, likeCounts);
                renderLikeButtons();

                const icon = btn.querySelector('i');
                if (icon) {
                    icon.classList.remove('ux-heart-pop');
                    void icon.offsetWidth;
                    icon.classList.add('ux-heart-pop');
                }
                pushLikesToCloud();
            });
        });

        syncLikesFromCloud();
    }

    // -------------------------------------------------------------------------
    // 4. GUESTBOOK & ANONYMOUS PEER FEEDBACK (ADMIN-MODERATED)
    // -------------------------------------------------------------------------
    let guestbookEntries = loadJson(GUESTBOOK_LOCAL_KEY, []);

    function withTimeout(promise, ms = 1400) {
        return Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud sync timeout')), ms))
        ]);
    }

    async function loadGuestbookFromCloud() {
        const fb = window.PortfolioFirebase;
        if (!fb || !fb.db) return;
        const map = new Map();
        (guestbookEntries || []).forEach(e => { if (e && e.id) map.set(e.id, e); });

        try {
            if (fb.collection && fb.getDocs) {
                const snap = await withTimeout(fb.getDocs(fb.collection(fb.db, 'guestbook')));
                snap.forEach(d => {
                    const data = d.data();
                    if (data && data.id) map.set(data.id, data);
                    else map.set(d.id, { id: d.id, ...data });
                });
            }
        } catch (e) {}

        try {
            const pDoc = await withTimeout(fb.getDoc(fb.doc(fb.db, 'portfolioData', 'guestbook')));
            if (pDoc.exists() && Array.isArray(pDoc.data().list)) {
                pDoc.data().list.forEach(item => {
                    if (item && item.id) map.set(item.id, item);
                });
            }
        } catch (e) {}

        guestbookEntries = Array.from(map.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        saveJson(GUESTBOOK_LOCAL_KEY, guestbookEntries);
        renderApprovedGuestbookList();
    }

    async function submitGuestbookEntry(entry) {
        guestbookEntries = [entry, ...guestbookEntries.filter(x => x.id !== entry.id)];
        saveJson(GUESTBOOK_LOCAL_KEY, guestbookEntries);

        const fb = window.PortfolioFirebase;
        if (fb && fb.db && fb.setDoc) {
            try {
                await withTimeout(fb.setDoc(fb.doc(fb.db, 'guestbook', entry.id), entry), 1200);
                return;
            } catch (e) {}

            try {
                await withTimeout(fb.setDoc(fb.doc(fb.db, 'portfolioData', 'guestbook'), { list: guestbookEntries }, { merge: true }), 1200);
            } catch (e) {}
        }
    }

    function renderApprovedGuestbookList() {
        const grid = document.getElementById('guestbookApprovedGrid');
        if (!grid) return;
        const approved = (guestbookEntries || []).filter(item => item.approved === true);

        if (approved.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full p-6 rounded-2xl border border-dashed border-slate-700/80 text-center text-xs sm:text-sm text-slate-400">
                    <i class="fas fa-comments text-sky-400 text-xl mb-2 block"></i>
                    ${isEn
                        ? 'No approved public messages yet. Leave an anonymous or named note using the form — entries appear here after review in Admin Portal!'
                        : 'Chưa có lời nhắn nào được duyệt hiển thị công khai. Hãy gửi lời nhắn ẩn danh hoặc kèm tên ở biểu mẫu bên cạnh — phản hồi sẽ xuất hiện sau khi duyệt qua Admin Portal!'}
                </div>
            `;
            return;
        }

        grid.innerHTML = approved.map(item => `
            <div class="glass-card p-5 rounded-2xl border border-slate-800 space-y-2.5 flex flex-col justify-between">
                <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">${esc(item.badge || '⭐⭐⭐⭐⭐')}</span>
                        <span class="text-[11px] font-terminal text-slate-400">${esc(item.createdAt || '')}</span>
                    </div>
                    <p class="text-sm text-slate-200 leading-relaxed">"${esc(item.message)}"</p>
                </div>
                <div class="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span class="font-bold text-white flex items-center gap-1.5">
                        <i class="fas ${item.anonymous ? 'fa-user-secret text-emerald-400' : 'fa-user-check text-sky-400'}"></i>
                        ${esc(item.name || (isEn ? 'Anonymous Visitor' : 'Khách Ẩn Danh'))}
                    </span>
                    <span class="text-[11px] text-slate-400">${esc(item.role || '')}</span>
                </div>
            </div>
        `).join('');
    }

    function mountGuestbook() {
        const mount = document.getElementById('guestbookSectionMount');
        if (!mount) return;

        mount.innerHTML = `
            <div class="max-w-6xl mx-auto">
                <div class="text-center mb-10">
                    <span class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-terminal uppercase tracking-widest mb-3">
                        <i class="fas fa-heart"></i> ${isEn ? 'Recruiter & Peer Guestbook' : 'Sổ Lưu Bút & Phản Hồi Nhanh'}
                    </span>
                    <h2 class="text-3xl md:text-4xl font-bold text-gradient mb-3">${isEn ? 'Leave a Note or Anonymous Feedback' : 'Gửi Lời Nhắn / Đánh Giá Ẩn Danh'}</h2>
                    <p class="text-slate-400 text-sm max-w-2xl mx-auto">
                        ${isEn
                            ? 'Recruiters, colleagues, and engineering peers can leave a short note anonymously or with their name. All submissions are moderated in admin.html before going public.'
                            : 'Nhà tuyển dụng, đồng nghiệp hoặc khách ghé thăm có thể để lại lời nhắn ngắn (hỗ trợ ẩn danh). Nội dung sẽ được kiểm duyệt qua admin.html trước khi hiển thị công khai.'}
                    </p>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Submission Form -->
                    <form id="guestbookForm" class="lg:col-span-5 glass-card p-6 rounded-3xl border border-rose-500/25 space-y-4">
                        <div class="flex items-center justify-between">
                            <h3 class="text-base font-bold text-white flex items-center gap-2">
                                <i class="fas fa-pen-fancy text-sky-400"></i> ${isEn ? 'Write Feedback' : 'Viết Lời Nhắn'}
                            </h3>
                            <label class="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 cursor-pointer select-none">
                                <input type="checkbox" id="gbAnonymousToggle" class="w-4 h-4 accent-emerald-500 rounded">
                                <span>${isEn ? 'Post Anonymously' : 'Gửi ẩn danh'}</span>
                            </label>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block text-xs text-slate-400 mb-1">${isEn ? 'Your Name / Initials' : 'Tên hoặc Biệt danh'}</label>
                                <input type="text" id="gbNameInput" placeholder="${isEn ? 'e.g. HR @ TechCorp' : 'VD: HR / Anh Minh VNTT'}" class="w-full bg-slate-900/60 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500">
                            </div>
                            <div>
                                <label class="block text-xs text-slate-400 mb-1">${isEn ? 'Role' : 'Vai trò'}</label>
                                <select id="gbRoleSelect" class="w-full bg-slate-900/60 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500">
                                    <option value="${isEn ? 'Recruiter / HR' : 'Nhà tuyển dụng / HR'}">${isEn ? 'Recruiter / HR' : 'Nhà tuyển dụng / HR'}</option>
                                    <option value="${isEn ? 'Tech Lead / Manager' : 'Tech Lead / Quản lý IT'}">${isEn ? 'Tech Lead / Manager' : 'Tech Lead / Quản lý IT'}</option>
                                    <option value="${isEn ? 'Colleague / Engineer' : 'Đồng nghiệp / Kỹ sư IT'}">${isEn ? 'Colleague / Engineer' : 'Đồng nghiệp / Kỹ sư IT'}</option>
                                    <option value="${isEn ? 'Visitor' : 'Khách tham quan'}">${isEn ? 'Visitor' : 'Khách tham quan'}</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label class="block text-xs text-slate-400 mb-1">${isEn ? 'Quick Reaction Badge' : 'Đánh giá nhanh'}</label>
                            <select id="gbBadgeSelect" class="w-full bg-slate-900/60 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-sky-500">
                                <option value="⭐⭐⭐⭐⭐ Xuất sắc">${isEn ? '⭐⭐⭐⭐⭐ Strong Profile' : '⭐⭐⭐⭐⭐ Hồ sơ ấn tượng'}</option>
                                <option value="🚀 Demo Live Quá Chất">${isEn ? '🚀 Great Live Demos' : '🚀 Live Demo thực chiến'}</option>
                                <option value="🤝 Đề xuất kết nối Phỏng vấn">${isEn ? '🤝 Interview Recommended' : '🤝 Muốn trao đổi cơ hội'}</option>
                                <option value="👍 Góp ý xây dựng">${isEn ? '👍 Constructive Feedback' : '👍 Góp ý xây dựng'}</option>
                            </select>
                        </div>

                        <div>
                            <label class="block text-xs text-slate-400 mb-1">${isEn ? 'Message *' : 'Nội dung lời nhắn *'}</label>
                            <textarea id="gbMessageInput" rows="3" maxlength="400" required placeholder="${isEn ? 'Share a quick note about Thanh projects, skills, or portfolio...' : 'Để lại lời nhắn ngắn về dự án NetUptime, ITAM hoặc ấn tượng hồ sơ của Thành...'}" class="w-full bg-slate-900/60 border border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-sky-500 resize-none"></textarea>
                        </div>

                        <div id="gbFormFeedback" class="hidden p-3 rounded-xl text-xs leading-relaxed"></div>

                        <button id="gbSubmitBtn" type="submit" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-sky-500 hover:opacity-95 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-rose-500/20">
                            <i class="fas fa-paper-plane"></i> ${isEn ? 'Send Note (Pending Admin Review)' : 'Gửi Lời Nhắn (Chờ Duyệt)'}
                        </button>
                    </form>

                    <!-- Approved Public Guestbook Wall -->
                    <div class="lg:col-span-7 space-y-4">
                        <div class="flex items-center justify-between">
                            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                                <i class="fas fa-shield-check text-emerald-400"></i> ${isEn ? 'Approved Community Notes' : 'Lời Nhắn Đã Được Duyệt'}
                            </h3>
                            <span class="text-[11px] font-terminal text-slate-400"><i class="fas fa-lock mr-1 text-amber-400"></i>${isEn ? 'Moderated via admin.html' : 'Kiểm duyệt qua admin.html'}</span>
                        </div>
                        <div id="guestbookApprovedGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-4"></div>
                    </div>
                </div>
            </div>
        `;

        const anonCheck = document.getElementById('gbAnonymousToggle');
        const nameInput = document.getElementById('gbNameInput');
        anonCheck.addEventListener('change', () => {
            if (anonCheck.checked) {
                nameInput.value = '';
                nameInput.disabled = true;
                nameInput.placeholder = isEn ? 'Posting anonymously' : 'Đang bật chế độ Ẩn danh';
            } else {
                nameInput.disabled = false;
                nameInput.placeholder = isEn ? 'e.g. HR @ TechCorp' : 'VD: HR / Anh Minh VNTT';
            }
        });

        document.getElementById('guestbookForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const msgEl = document.getElementById('gbMessageInput');
            const msg = msgEl.value.trim();
            if (msg.length < 4) return;

            const isAnon = anonCheck.checked || !nameInput.value.trim();
            const displayName = isAnon
                ? (isEn ? 'Anonymous Colleague / Recruiter' : 'Khách Ẩn Danh')
                : nameInput.value.trim();

            const entry = {
                id: 'gb-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
                name: displayName,
                role: document.getElementById('gbRoleSelect').value,
                badge: document.getElementById('gbBadgeSelect').value,
                message: msg,
                anonymous: isAnon,
                approved: false,
                createdAt: new Date().toLocaleDateString('vi-VN'),
                ts: Date.now()
            };

            const btn = document.getElementById('gbSubmitBtn');
            btn.disabled = true;
            await submitGuestbookEntry(entry);
            btn.disabled = false;

            msgEl.value = '';
            const fbBox = document.getElementById('gbFormFeedback');
            fbBox.className = 'p-3 rounded-xl text-xs leading-relaxed bg-emerald-500/15 border border-emerald-500/35 text-emerald-300';
            fbBox.innerHTML = isEn
                ? '<i class="fas fa-check-circle mr-1"></i> Thank you! Your feedback has been saved as <strong>Pending Review</strong> and will appear publicly once approved in <code>admin.html</code>.'
                : '<i class="fas fa-check-circle mr-1"></i> Cảm ơn bạn! Lời nhắn đã được gửi vào hàng đợi <strong>Chờ duyệt tại Admin Portal</strong> và sẽ hiển thị công khai sau khi duyệt.';
            fbBox.classList.remove('hidden');
        });

        renderApprovedGuestbookList();
        loadGuestbookFromCloud();
    }

    // -------------------------------------------------------------------------
    // 5. BOOT & SYNC HOOKS
    // -------------------------------------------------------------------------
    injectStyles();
    applyThemeMode(getThemeMode());

    function initUx() {
        mountThemeToggles();
        mountProjectLikes();
        mountGuestbook();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUx);
    } else {
        initUx();
    }

    window.addEventListener('portfolio:firebase-ready', () => {
        syncLikesFromCloud();
        loadGuestbookFromCloud();
    });

    window.UxSuite = {
        getThemeMode,
        applyThemeMode,
        toggleThemeMode,
        reloadGuestbook: () => {
            guestbookEntries = loadJson(GUESTBOOK_LOCAL_KEY, []);
            renderApprovedGuestbookList();
            loadGuestbookFromCloud();
        }
    };
})();
