// ============================================================================
// VISTA DOCENT · EN DIRECTE, INTENTS, PROGRÉS I GESTIÓ DE PINS
// ============================================================================

import { LEVELS, PRESENCE_CONFIG, getEfficiencyStats } from "./config.js";
import {
    hasTeacherSession,
    signInTeacherSupabase,
    fetchTeacherDashboardData,
    fetchLivePresenceRows,
    resetStudentPin
} from "./storage.js";

export function initTeacherView({ showToast }) {
    const btnOpenTeacher = document.getElementById("btn-open-teacher");

    // Modal login docent
    const loginModal = document.getElementById("modal-teacher-login");
    const loginForm = document.getElementById("teacher-login-form");
    const emailInput = document.getElementById("teacher-email");
    const passwordInput = document.getElementById("teacher-password");
    const loginError = document.getElementById("teacher-login-error");
    const loginErrorText = document.getElementById("teacher-login-error-text");
    const btnCloseLogin = document.getElementById("btn-close-teacher-login");
    const btnLoginSubmit = document.getElementById("btn-teacher-login-submit");

    // Modal panell docent
    const panelModal = document.getElementById("modal-teacher-panel");
    const btnClosePanel = document.getElementById("btn-close-teacher-panel");
    const btnRefreshPanel = document.getElementById("btn-refresh-teacher");
    const searchInput = document.getElementById("teacher-search");
    const cloudBadge = document.getElementById("teacher-cloud-badge");

    // Pestanyes (4 pestanyes)
    const tabLive = document.getElementById("tab-teacher-live");
    const tabAttempts = document.getElementById("tab-teacher-attempts");
    const tabProgress = document.getElementById("tab-teacher-progress");
    const tabPins = document.getElementById("tab-teacher-pins");

    const viewLive = document.getElementById("teacher-live-view");
    const viewAttempts = document.getElementById("teacher-attempts-view");
    const viewProgress = document.getElementById("teacher-progress-view");
    const viewPins = document.getElementById("teacher-pins-view");

    // Elements pestanya "En directe"
    const liveCountActive = document.getElementById("live-count-active");
    const liveCountIdle = document.getElementById("live-count-idle");
    const liveCountOffline = document.getElementById("live-count-offline");
    const liveTabBadge = document.getElementById("live-tab-count-badge");
    const tbodyLive = document.getElementById("teacher-live-body");

    const tbodyAttempts = document.getElementById("teacher-attempts-body");
    const tbodyProgress = document.getElementById("teacher-progress-body");
    const tbodyPins = document.getElementById("teacher-pins-body");

    let activeTab = "live";
    let autoRefreshTimer = null;
    let dashboardData = { students: [], attempts: [], progressRows: [], presenceRows: [], cloudAvailable: false };

    function openLoginModal() {
        loginError.classList.add("hidden");
        passwordInput.value = "";
        loginModal.classList.remove("hidden");
        setTimeout(() => emailInput.focus(), 60);
        if (window.lucide) window.lucide.createIcons();
    }

    function closeLoginModal() {
        loginModal.classList.add("hidden");
    }

    async function openPanel() {
        panelModal.classList.remove("hidden");
        setTab(activeTab);
        await refreshData();
        startLivePolling();
        if (window.lucide) window.lucide.createIcons();
    }

    function closePanel() {
        panelModal.classList.add("hidden");
        stopLivePolling();
    }

    function startLivePolling() {
        stopLivePolling();
        autoRefreshTimer = setInterval(async () => {
            if (panelModal.classList.contains("hidden")) {
                stopLivePolling();
                return;
            }
            const freshPresence = await fetchLivePresenceRows();
            dashboardData.presenceRows = freshPresence;
            updateLiveBadgeCount();
            if (activeTab === "live") {
                renderLiveTab();
            }
        }, 10000);
    }

    function stopLivePolling() {
        if (autoRefreshTimer) {
            clearInterval(autoRefreshTimer);
            autoRefreshTimer = null;
        }
    }

    async function refreshData() {
        dashboardData = await fetchTeacherDashboardData();
        if (dashboardData.cloudAvailable) {
            cloudBadge.className = "inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200";
            cloudBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Supabase connectat`;
        } else {
            cloudBadge.className = "inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200";
            cloudBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Mode local (crea les taules SQL)`;
        }
        updateLiveBadgeCount();
        renderActiveTab();
    }

    function classifyPresence(row, nowMs) {
        const heartbeatMs = row?.last_heartbeat_at ? new Date(row.last_heartbeat_at).getTime() : 0;
        const interactionMs = row?.last_interaction_at ? new Date(row.last_interaction_at).getTime() : 0;
        const hbAge = nowMs - heartbeatMs;
        const interactionAge = nowMs - interactionMs;

        if (!row || !heartbeatMs || row.current_screen === "offline") {
            return {
                code: "offline",
                priority: 4,
                label: "Desconnectat",
                badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
                dotClass: "bg-slate-400"
            };
        }

        if (!row.is_visible) {
            if (hbAge <= PRESENCE_CONFIG.backgroundMaxMs) {
                return {
                    code: "background",
                    priority: 3,
                    label: "Pestanya en segon pla",
                    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
                    dotClass: "bg-orange-500"
                };
            }
            return {
                code: "offline",
                priority: 4,
                label: "Desconnectat",
                badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
                dotClass: "bg-slate-400"
            };
        }

        if (hbAge > PRESENCE_CONFIG.offlineThresholdMs) {
            return {
                code: "offline",
                priority: 4,
                label: "Desconnectat",
                badgeClass: "bg-slate-100 text-slate-500 border-slate-200",
                dotClass: "bg-slate-400"
            };
        }

        if (interactionAge > PRESENCE_CONFIG.inactiveThresholdMs) {
            return {
                code: "idle",
                priority: 2,
                label: "Obert però inactiu",
                badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
                dotClass: "bg-amber-500"
            };
        }

        const isPracticing = row.current_screen === "module";
        return {
            code: "active",
            priority: isPracticing ? 0 : 1,
            label: isPracticing ? "Practicant activament" : "Actiu a l'app",
            badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
            dotClass: "bg-emerald-500 live-dot-pulse"
        };
    }

    function buildMergedLiveList() {
        const nowMs = Date.now();
        const presenceByKey = {};
        (dashboardData.presenceRows || []).forEach(p => {
            presenceByKey[p.student_key] = p;
        });

        const mergedKeys = new Set([
            ...Object.keys(presenceByKey),
            ...(dashboardData.students || []).map(s => s.student_key)
        ]);

        const list = [];
        mergedKeys.forEach(key => {
            const p = presenceByKey[key] || null;
            const s = (dashboardData.students || []).find(st => st.student_key === key) || null;
            const displayName = p?.display_name || s?.display_name || key;
            const status = classifyPresence(p, nowMs);

            list.push({
                student_key: key,
                display_name: displayName,
                presence: p,
                status,
                lastInteractionMs: p?.last_interaction_at ? new Date(p.last_interaction_at).getTime() : 0
            });
        });

        list.sort((a, b) => {
            if (a.status.priority !== b.status.priority) return a.status.priority - b.status.priority;
            return b.lastInteractionMs - a.lastInteractionMs;
        });

        return list;
    }

    function updateLiveBadgeCount() {
        const list = buildMergedLiveList();
        const activeCount = list.filter(x => x.status.code === "active").length;
        if (liveTabBadge) {
            liveTabBadge.textContent = String(activeCount);
            liveTabBadge.classList.toggle("hidden", activeCount === 0);
        }
    }

    function formatLocation(presence) {
        if (!presence) return "—";
        if (presence.current_screen === "module") {
            const lvl = LEVELS.find(l => l.id === Number(presence.current_module_id));
            if (lvl) {
                return lvl.isMilestone ? `${lvl.title} (${lvl.milestoneLabel})` : lvl.title;
            }
            return `Nivell ${presence.current_module_id || ""}`;
        }
        return "Ruta de nivells";
    }

    function renderLiveTab() {
        const q = (searchInput.value || "").trim().toLowerCase();
        const fullList = buildMergedLiveList();

        const activeCount = fullList.filter(x => x.status.code === "active").length;
        const idleCount = fullList.filter(x => x.status.code === "idle" || x.status.code === "background").length;
        const offlineCount = fullList.filter(x => x.status.code === "offline").length;

        liveCountActive.textContent = String(activeCount);
        liveCountIdle.textContent = String(idleCount);
        liveCountOffline.textContent = String(offlineCount);

        const filtered = fullList.filter(item =>
            !q || item.display_name.toLowerCase().includes(q)
        );

        if (!filtered.length) {
            tbodyLive.innerHTML = `<tr><td colspan="4" class="py-10 text-center text-slate-400 text-sm">Cap alumne registrat encara.</td></tr>`;
            return;
        }

        tbodyLive.innerHTML = filtered.map(item => `
            <tr class="hover:bg-slate-50/70">
                <td class="py-3 pr-3 font-semibold text-slate-800">${escapeHtml(item.display_name)}</td>
                <td class="py-3 px-3">
                    <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${item.status.badgeClass}">
                        <span class="w-2 h-2 rounded-full ${item.status.dotClass}"></span>
                        <span>${item.status.label}</span>
                    </span>
                </td>
                <td class="py-3 px-3 text-xs font-medium text-slate-600">${escapeHtml(formatLocation(item.presence))}</td>
                <td class="py-3 pl-3 text-right text-xs text-slate-500 font-mono">${formatRelativeTime(item.presence?.last_interaction_at)}</td>
            </tr>
        `).join("");
    }

    function setTab(tab) {
        activeTab = tab;
        const tabs = [
            { id: "live", btn: tabLive, view: viewLive },
            { id: "attempts", btn: tabAttempts, view: viewAttempts },
            { id: "progress", btn: tabProgress, view: viewProgress },
            { id: "pins", btn: tabPins, view: viewPins }
        ];
        tabs.forEach(t => {
            const isSelected = t.id === tab;
            t.view.classList.toggle("hidden", !isSelected);
            t.btn.className = isSelected
                ? "px-4 py-2 text-xs sm:text-sm font-bold border-b-2 border-teal-700 text-teal-800 transition-colors whitespace-nowrap flex items-center gap-1.5"
                : "px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-stone-500 hover:text-zinc-900 transition-colors whitespace-nowrap flex items-center gap-1.5";
        });
        renderActiveTab();
    }

    function renderActiveTab() {
        const q = (searchInput.value || "").trim().toLowerCase();

        if (activeTab === "live") {
            renderLiveTab();
            return;
        }

        if (activeTab === "attempts") {
            const filtered = dashboardData.attempts.filter(a =>
                !q || String(a.display_name || "").toLowerCase().includes(q) || String(a.module_name || "").toLowerCase().includes(q)
            );
            if (!filtered.length) {
                tbodyAttempts.innerHTML = `<tr><td colspan="5" class="py-10 text-center text-slate-400 text-sm">Encara no hi ha intents registrats.</td></tr>`;
                return;
            }
            tbodyAttempts.innerHTML = filtered.map(a => `
                <tr class="hover:bg-slate-50/70">
                    <td class="py-3 pr-3 font-semibold text-slate-800">${escapeHtml(a.display_name)}</td>
                    <td class="py-3 px-3 text-slate-600">${escapeHtml(a.module_name)}</td>
                    <td class="py-3 px-3 text-center font-mono text-xs">${a.hits} / ${a.total_questions}</td>
                    <td class="py-3 px-3 text-center font-bold text-indigo-700">${Number(a.grade || 0).toFixed(1)}</td>
                    <td class="py-3 pl-3 text-right text-xs text-slate-500">${formatDate(a.created_at)}</td>
                </tr>
            `).join("");
        }

        if (activeTab === "progress") {
            const filtered = dashboardData.students.filter(s =>
                !q || String(s.display_name || "").toLowerCase().includes(q)
            );
            if (!filtered.length) {
                tbodyProgress.innerHTML = `<tr><td colspan="4" class="py-10 text-center text-slate-400 text-sm">Encara no hi ha alumnes registrats.</td></tr>`;
                return;
            }
            tbodyProgress.innerHTML = filtered.map(s => {
                const sProg = dashboardData.progressRows.filter(p => p.student_key === s.student_key);
                const completed = sProg.filter(p => p.completed).length;
                const milestones = sProg.filter(p => {
                    const lvl = LEVELS.find(l => l.id === Number(p.module_id));
                    return p.completed && lvl && lvl.isMilestone;
                }).length;
                const totalHits = sProg.reduce((acc, p) => acc + (Number(p.total_hits) || 0), 0);
                const totalAttempts = sProg.reduce((acc, p) => acc + (Number(p.total_questions) || 0), 0);
                const eff = getEfficiencyStats(totalHits, totalAttempts);
                const points = (milestones * 0.25).toFixed(2).replace(".", ",");
                return `
                    <tr class="hover:bg-stone-50/70">
                        <td class="py-3 pr-3 font-semibold text-zinc-900">${escapeHtml(s.display_name)}</td>
                        <td class="py-3 px-3 text-center font-mono text-xs text-stone-600">${completed} nivells</td>
                        <td class="py-3 px-3 text-center">
                            <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${eff.badgeClass}">
                                <span class="math-display font-extrabold">${eff.rank}</span>
                                ${eff.percent !== null ? `<span class="opacity-75 font-mono text-[11px]">${eff.display}</span>` : ""}
                            </span>
                        </td>
                        <td class="py-3 pl-3 text-right font-mono text-xs font-bold text-teal-700">${points} p</td>
                    </tr>
                `;
            }).join("");
        }

        if (activeTab === "pins") {
            const filtered = dashboardData.students.filter(s =>
                !q || String(s.display_name || "").toLowerCase().includes(q)
            );
            if (!filtered.length) {
                tbodyPins.innerHTML = `<tr><td colspan="3" class="py-10 text-center text-slate-400 text-sm">Cap alumne registrat encara.</td></tr>`;
                return;
            }
            tbodyPins.innerHTML = filtered.map(s => `
                <tr class="hover:bg-slate-50/70">
                    <td class="py-3 pr-3 font-semibold text-slate-800">${escapeHtml(s.display_name)}</td>
                    <td class="py-3 px-3 text-center">
                        <span class="font-mono font-bold text-sm bg-slate-100 text-slate-800 px-3 py-1 rounded-lg tracking-widest">${escapeHtml(s.pin_code)}</span>
                    </td>
                    <td class="py-3 pl-3 text-right">
                        <button type="button" data-reset-pin="${escapeHtml(s.student_key)}" class="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors">
                            Reiniciar PIN
                        </button>
                    </td>
                </tr>
            `).join("");

            tbodyPins.querySelectorAll("[data-reset-pin]").forEach(btn => {
                btn.addEventListener("click", async () => {
                    const key = btn.getAttribute("data-reset-pin");
                    await resetStudentPin(key);
                    showToast("PIN reiniciat correctament.", "success");
                    await refreshData();
                });
            });
        }
    }

    btnOpenTeacher.addEventListener("click", () => {
        if (hasTeacherSession()) {
            openPanel();
        } else {
            openLoginModal();
        }
    });

    loginForm.addEventListener("submit", async e => {
        e.preventDefault();
        loginError.classList.add("hidden");
        btnLoginSubmit.disabled = true;
        btnLoginSubmit.textContent = "Verificant...";

        try {
            const ok = await signInTeacherSupabase(emailInput.value, passwordInput.value);
            if (!ok) {
                loginErrorText.textContent = "Correu o contrasenya incorrectes.";
                loginError.classList.remove("hidden");
                return;
            }
            closeLoginModal();
            await openPanel();
        } finally {
            btnLoginSubmit.disabled = false;
            btnLoginSubmit.textContent = "Entrar al Panell";
        }
    });

    btnCloseLogin.addEventListener("click", closeLoginModal);
    loginModal.addEventListener("click", e => {
        if (e.target === loginModal) closeLoginModal();
    });

    btnClosePanel.addEventListener("click", closePanel);
    panelModal.addEventListener("click", e => {
        if (e.target === panelModal) closePanel();
    });

    btnRefreshPanel.addEventListener("click", refreshData);
    searchInput.addEventListener("input", renderActiveTab);

    tabLive.addEventListener("click", () => setTab("live"));
    tabAttempts.addEventListener("click", () => setTab("attempts"));
    tabProgress.addEventListener("click", () => setTab("progress"));
    tabPins.addEventListener("click", () => setTab("pins"));
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function formatDate(iso) {
    if (!iso) return "—";
    try {
        return new Date(iso).toLocaleString("ca-ES", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        });
    } catch {
        return "—";
    }
}

function formatRelativeTime(iso) {
    if (!iso) return "Sense activitat";
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 10) return "Ara mateix";
    if (diffSec < 60) return `Fa ${diffSec} s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `Fa ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    return `Fa ${diffH} h`;
}
