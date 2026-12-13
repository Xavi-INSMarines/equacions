// ============================================================================
// VISTA DOCENT · EN DIRECTE, INTENTS, PROGRÉS I GESTIÓ DE PINS
// ============================================================================

import { LEVELS, CLASS_GROUPS, PRESENCE_CONFIG, getEfficiencyStats } from "./config.js?v=10";
import {
    hasTeacherSession,
    signInTeacherSupabase,
    fetchTeacherDashboardData,
    fetchLivePresenceRows,
    resetStudentPin,
    deleteStudentCompletely,
    updateStudentClassGroup,
    fetchDeadlines,
    saveDeadline,
    getDeadlineInfoForLevel
} from "./storage.js?v=14";

export function initTeacherView({ showToast, onDeadlinesChanged }) {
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

    // Pestanyes (5 pestanyes)
    const tabLive = document.getElementById("tab-teacher-live");
    const tabAttempts = document.getElementById("tab-teacher-attempts");
    const tabProgress = document.getElementById("tab-teacher-progress");
    const tabPins = document.getElementById("tab-teacher-pins");
    const tabDeadlines = document.getElementById("tab-teacher-deadlines");
    const searchBar = document.getElementById("teacher-search-bar");

    const viewLive = document.getElementById("teacher-live-view");
    const viewAttempts = document.getElementById("teacher-attempts-view");
    const viewProgress = document.getElementById("teacher-progress-view");
    const viewPins = document.getElementById("teacher-pins-view");
    const viewDeadlines = document.getElementById("teacher-deadlines-view");
    const deadlineClassesWrap = document.getElementById("teacher-deadline-classes");
    const tbodyDeadlines = document.getElementById("teacher-deadlines-body");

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
    let selectedDeadlineClass = CLASS_GROUPS[0];
    let expandedStudentKey = null;
    let deadlinesData = { "3A": {}, "3D": {}, "3E": {} };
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
        const [data, dl] = await Promise.all([
            fetchTeacherDashboardData(),
            fetchDeadlines()
        ]);
        dashboardData = data;
        deadlinesData = dl;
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
            { id: "pins", btn: tabPins, view: viewPins },
            { id: "deadlines", btn: tabDeadlines, view: viewDeadlines }
        ];
        tabs.forEach(t => {
            if (!t.btn || !t.view) return;
            const isSelected = t.id === tab;
            t.view.classList.toggle("hidden", !isSelected);
            t.btn.className = isSelected
                ? "px-4 py-2 text-xs sm:text-sm font-bold border-b-2 border-teal-700 text-teal-800 transition-colors whitespace-nowrap flex items-center gap-1.5"
                : "px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-stone-500 hover:text-zinc-900 transition-colors whitespace-nowrap flex items-center gap-1.5";
        });
        if (searchBar) searchBar.classList.toggle("hidden", tab === "deadlines");
        renderActiveTab();
    }

    function toDatetimeLocalValue(iso) {
        if (!iso) return "";
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return "";
        const pad = n => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function renderDeadlinesTab() {
        if (!deadlineClassesWrap || !tbodyDeadlines) return;

        deadlineClassesWrap.innerHTML = "";
        CLASS_GROUPS.forEach(cls => {
            const btn = document.createElement("button");
            btn.type = "button";
            const isSel = selectedDeadlineClass === cls;
            btn.className = `px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                isSel
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-xs"
                    : "bg-stone-50 hover:bg-stone-100 text-stone-600 border-stone-200"
            }`;
            btn.textContent = cls;
            btn.addEventListener("click", () => {
                selectedDeadlineClass = cls;
                renderDeadlinesTab();
            });
            deadlineClassesWrap.appendChild(btn);
        });

        const clsMap = deadlinesData[selectedDeadlineClass] || {};
        const visibleLevels = LEVELS.filter(l => l.implemented);

        tbodyDeadlines.innerHTML = visibleLevels.map(lvl => {
            const iso = clsMap[String(lvl.id)] || "";
            const val = toDatetimeLocalValue(iso);
            const effInfo = !iso ? getDeadlineInfoForLevel(deadlinesData, selectedDeadlineClass, lvl.id) : null;
            const inheritedHint = effInfo && effInfo.inherited
                ? `<span class="block text-[10px] font-semibold text-teal-700/80 mt-0.5">Hereta del Nivell ${effInfo.sourceLevelId} (${formatDate(effInfo.deadlineAt)})</span>`
                : "";
            const metaTag = lvl.isMilestone
                ? `<span class="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 ml-1.5"><i data-lucide="gem" class="w-3 h-3"></i>${lvl.milestoneReward}</span>`
                : "";
            return `
                <tr class="hover:bg-stone-50/70">
                    <td class="py-2.5 pr-3">
                        <div class="flex items-center flex-wrap gap-1">
                            <span class="font-bold text-zinc-900 text-xs sm:text-sm">${lvl.title}</span>
                            ${metaTag}
                        </div>
                        <span class="text-[11px] text-stone-400">${escapeHtml(lvl.worldTitle)}</span>
                        ${inheritedHint}
                    </td>
                    <td class="py-2.5 px-3">
                        <input
                            type="datetime-local"
                            data-dl-input="${lvl.id}"
                            value="${val}"
                            class="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono text-zinc-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                        >
                    </td>
                    <td class="py-2.5 pl-3 text-right whitespace-nowrap">
                        <button type="button" data-dl-save="${lvl.id}" class="text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
                            Guardar
                        </button>
                        ${
                            iso
                                ? `<button type="button" data-dl-clear="${lvl.id}" class="ml-1 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer">Esborrar</button>`
                                : ""
                        }
                    </td>
                </tr>
            `;
        }).join("");

        tbodyDeadlines.querySelectorAll("[data-dl-save]").forEach(btn => {
            btn.addEventListener("click", async () => {
                const lvlId = Number(btn.getAttribute("data-dl-save"));
                const input = tbodyDeadlines.querySelector(`[data-dl-input="${lvlId}"]`);
                const rawVal = input ? input.value : "";
                if (!rawVal) {
                    showToast("Selecciona primer una data i hora.", "info");
                    return;
                }
                const isoDate = new Date(rawVal).toISOString();
                deadlinesData = await saveDeadline(selectedDeadlineClass, lvlId, isoDate);
                showToast(`Data límit guardada per a ${selectedDeadlineClass} · Nivell ${lvlId}.`, "success");
                if (typeof onDeadlinesChanged === "function") onDeadlinesChanged(deadlinesData);
                renderDeadlinesTab();
            });
        });

        tbodyDeadlines.querySelectorAll("[data-dl-clear]").forEach(btn => {
            btn.addEventListener("click", async () => {
                const lvlId = Number(btn.getAttribute("data-dl-clear"));
                deadlinesData = await saveDeadline(selectedDeadlineClass, lvlId, null);
                showToast(`Data límit eliminada per a ${selectedDeadlineClass} · Nivell ${lvlId}.`, "info");
                if (typeof onDeadlinesChanged === "function") onDeadlinesChanged(deadlinesData);
                renderDeadlinesTab();
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }

    function renderActiveTab() {
        const q = (searchInput.value || "").trim().toLowerCase();

        if (activeTab === "live") {
            renderLiveTab();
            return;
        }

        if (activeTab === "deadlines") {
            renderDeadlinesTab();
            return;
        }

        if (activeTab === "attempts") {
            const filtered = dashboardData.attempts.filter(a =>
                !q || String(a.display_name || "").toLowerCase().includes(q) || String(a.module_name || "").toLowerCase().includes(q)
            );
            if (!filtered.length) {
                tbodyAttempts.innerHTML = `<tr><td colspan="4" class="py-10 text-center text-slate-400 text-sm">Encara no hi ha intents registrats.</td></tr>`;
                return;
            }
            tbodyAttempts.innerHTML = filtered.map(a => `
                <tr class="hover:bg-slate-50/70">
                    <td class="py-3 pr-3 font-semibold text-slate-800">${escapeHtml(a.display_name)}</td>
                    <td class="py-3 px-3 text-slate-600">${escapeHtml(a.module_name)}</td>
                    <td class="py-3 px-3 text-center font-mono text-xs">${a.hits} / ${a.total_questions}</td>
                    <td class="py-3 pl-3 text-right text-xs text-slate-500">${formatDate(a.created_at)}</td>
                </tr>
            `).join("");
        }

        if (activeTab === "progress") {
            const filtered = dashboardData.students.filter(s =>
                !q ||
                String(s.display_name || "").toLowerCase().includes(q) ||
                String(s.class_group || "").toLowerCase().includes(q)
            );
            if (!filtered.length) {
                tbodyProgress.innerHTML = `<tr><td colspan="5" class="py-10 text-center text-slate-400 text-sm">Encara no hi ha alumnes registrats.</td></tr>`;
                return;
            }
            const goalLevels = LEVELS.filter(l => l.isMilestone);

            tbodyProgress.innerHTML = filtered.map(s => {
                const sProg = dashboardData.progressRows.filter(p => p.student_key === s.student_key);
                const completed = sProg.filter(p => p.completed).length;
                let earnedPoints = 0;

                const metaRowsHtml = goalLevels.map(lvl => {
                    const p = sProg.find(r => Number(r.module_id) === lvl.id);
                    const maxPts = Number(lvl.milestoneRewardValue) || 0;
                    const maxStr = maxPts.toFixed(2).replace(".", ",");
                    const dlInfo = getDeadlineInfoForLevel(deadlinesData, s.class_group, lvl.id);
                    const dlText = dlInfo ? formatDate(dlInfo.deadlineAt) : "Sense data límit";

                    if (p && p.completed) {
                        const isLate = Boolean(p.is_late);
                        const pts = (p.points_earned !== null && p.points_earned !== undefined && p.points_earned !== "")
                            ? Number(p.points_earned)
                            : (isLate ? maxPts * 0.5 : maxPts);
                        earnedPoints += pts;
                        const ptsStr = pts.toFixed(2).replace(".", ",");
                        const statusPill = isLate
                            ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">Fora de termini (50%)</span>`
                            : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">En termini (100%)</span>`;
                        return `
                            <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-stone-200/80 text-xs">
                                <div class="flex items-center gap-2">
                                    <span class="font-bold text-zinc-900">Nivell ${lvl.id} (${lvl.milestoneLabel})</span>
                                    ${statusPill}
                                </div>
                                <div class="flex items-center gap-3 text-[11px] text-stone-500">
                                    <span>Superat: ${formatDate(p.completed_at || p.updated_at)}</span>
                                    <span class="math-display font-extrabold ${isLate ? "text-rose-700" : "text-teal-800"}">+${ptsStr} p</span>
                                </div>
                            </div>
                        `;
                    }

                    return `
                        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-stone-50/80 border border-stone-200/60 text-xs text-stone-500">
                            <div class="flex items-center gap-2">
                                <span class="font-semibold text-stone-700">Nivell ${lvl.id} (${lvl.milestoneLabel})</span>
                                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-stone-200/70 text-stone-500">Pendent</span>
                            </div>
                            <div class="flex items-center gap-3 text-[11px]">
                                <span>Límit: ${dlText}</span>
                                <span class="math-display font-semibold text-stone-400">0,00 / ${maxStr} p</span>
                            </div>
                        </div>
                    `;
                }).join("");

                const totalHits = sProg.reduce((acc, p) => acc + (Number(p.total_hits) || 0), 0);
                const totalAttempts = sProg.reduce((acc, p) => acc + (Number(p.total_questions) || 0), 0);
                const eff = getEfficiencyStats(totalHits, totalAttempts);
                const points = earnedPoints.toFixed(2).replace(".", ",");
                const isExpanded = expandedStudentKey === s.student_key;
                const clsBadge = s.class_group
                    ? `<span class="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-lg bg-stone-100 text-zinc-800 border border-stone-200">${escapeHtml(s.class_group)}</span>`
                    : `<span class="text-xs text-stone-400">—</span>`;

                const classQuickBtns = CLASS_GROUPS.map(cls => `
                    <button type="button" data-assign-class="${escapeHtml(s.student_key)}:${cls}" class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                        s.class_group === cls
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white hover:bg-stone-100 text-stone-600 border-stone-200"
                    }">${cls}</button>
                `).join("");

                return `
                    <tr data-expand-student="${escapeHtml(s.student_key)}" class="hover:bg-teal-50/40 cursor-pointer transition-colors ${isExpanded ? "bg-teal-50/40" : ""}">
                        <td class="py-3 pr-3 font-semibold text-zinc-900">
                            <div class="flex items-center gap-2">
                                <i data-lucide="${isExpanded ? "chevron-down" : "chevron-right"}" class="w-4 h-4 text-stone-400 shrink-0"></i>
                                <span>${escapeHtml(s.display_name)}</span>
                            </div>
                        </td>
                        <td class="py-3 px-2 text-center">${clsBadge}</td>
                        <td class="py-3 px-2 text-center font-mono text-xs text-stone-600">${completed} nivells</td>
                        <td class="py-3 px-2 text-center">
                            <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${eff.badgeClass}">
                                <span class="math-display font-extrabold">${eff.rank}</span>
                                ${eff.percent !== null ? `<span class="opacity-75 font-mono text-[11px]">${eff.display}</span>` : ""}
                            </span>
                        </td>
                        <td class="py-3 pl-3 text-right font-mono text-xs font-bold text-teal-700">${points} p</td>
                    </tr>
                    ${
                        isExpanded
                            ? `
                            <tr class="bg-stone-50/90">
                                <td colspan="5" class="p-3.5 sm:p-4">
                                    <div class="space-y-3">
                                        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/80">
                                            <div class="text-xs text-stone-600">
                                                <strong class="text-zinc-900">Detall de Metes i terminis</strong> · Encerts totals: <span class="font-mono font-bold text-zinc-800">${totalHits}/${totalAttempts}</span>
                                            </div>
                                            <div class="flex items-center gap-1.5">
                                                <span class="text-[11px] font-bold text-stone-500">Classe:</span>
                                                ${classQuickBtns}
                                            </div>
                                        </div>
                                        <div class="space-y-1.5">
                                            ${metaRowsHtml}
                                        </div>
                                    </div>
                                </td>
                            </tr>
                            `
                            : ""
                    }
                `;
            }).join("");

            tbodyProgress.querySelectorAll("[data-expand-student]").forEach(row => {
                row.addEventListener("click", () => {
                    const key = row.getAttribute("data-expand-student");
                    expandedStudentKey = expandedStudentKey === key ? null : key;
                    renderActiveTab();
                });
            });

            tbodyProgress.querySelectorAll("[data-assign-class]").forEach(btn => {
                btn.addEventListener("click", async e => {
                    e.stopPropagation();
                    const [key, cls] = btn.getAttribute("data-assign-class").split(":");
                    await updateStudentClassGroup(key, cls);
                    const st = dashboardData.students.find(item => item.student_key === key);
                    if (st) st.class_group = cls;
                    showToast(`Classe actualitzada a ${cls}.`, "success");
                    renderActiveTab();
                });
            });

            if (window.lucide) window.lucide.createIcons();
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
                    <td class="py-3 pr-3 font-semibold text-slate-800">
                        <span>${escapeHtml(s.display_name)}</span>
                        ${s.class_group ? `<span class="ml-1.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-600 border border-stone-200">${escapeHtml(s.class_group)}</span>` : ""}
                    </td>
                    <td class="py-3 px-3 text-center">
                        <span class="font-mono font-bold text-sm bg-slate-100 text-slate-800 px-3 py-1 rounded-lg tracking-widest">${escapeHtml(s.pin_code)}</span>
                    </td>
                    <td class="py-3 pl-3 text-right whitespace-nowrap">
                        <button type="button" data-reset-pin="${escapeHtml(s.student_key)}" class="text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer">
                            Reiniciar PIN
                        </button>
                        <button type="button" data-delete-student="${escapeHtml(s.student_key)}" data-delete-name="${escapeHtml(s.display_name)}" class="ml-1.5 inline-flex items-center gap-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer" title="Eliminar alumne i totes les seves dades">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            <span>Esborrar</span>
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

            tbodyPins.querySelectorAll("[data-delete-student]").forEach(btn => {
                btn.addEventListener("click", async () => {
                    const key = btn.getAttribute("data-delete-student");
                    const name = btn.getAttribute("data-delete-name") || key;
                    const ok = window.confirm(`Segur que vols esborrar completament l'alumne/a "${name}" i TOTES les seves dades (progrés, intents, presència i PIN)? Aquesta acció no es pot desfer.`);
                    if (!ok) return;
                    await deleteStudentCompletely(key);
                    showToast(`Alumne/a "${name}" eliminat/da completament.`, "info");
                    await refreshData();
                });
            });

            if (window.lucide) window.lucide.createIcons();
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
    if (tabDeadlines) tabDeadlines.addEventListener("click", () => setTab("deadlines"));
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
