// ============================================================================
// PANTALLA PRINCIPAL · RUTA VERTICAL DE MÒDULS (ESTÈTICA UI D'APP)
// ============================================================================

import { MODULES } from "./config.js";

export function initMap({ onEnterModule, showToast }) {
    const mapTrack = document.getElementById("map-nodes-track");

    // Resum superior de progrés
    const hudUnlockedCount = document.getElementById("hud-unlocked-count");
    const hudStarsCount = document.getElementById("hud-stars-count");
    const hudXpCount = document.getElementById("hud-xp-count");
    const hudProgressBar = document.getElementById("hud-progress-bar");
    const btnQuickContinue = document.getElementById("btn-quick-continue");
    const btnQuickContinueLabel = document.getElementById("btn-quick-continue-label");

    // Modal de detall / llançament de mòdul
    const moduleModal = document.getElementById("modal-module-preview");
    const modalModCode = document.getElementById("preview-mod-code");
    const modalModZone = document.getElementById("preview-mod-zone");
    const modalModTitle = document.getElementById("preview-mod-title");
    const modalModDesc = document.getElementById("preview-mod-desc");
    const modalModStars = document.getElementById("preview-mod-stars");
    const modalModBest = document.getElementById("preview-mod-best");
    const modalModAttempts = document.getElementById("preview-mod-attempts");
    const btnLaunchModule = document.getElementById("btn-launch-module");
    const btnClosePreview = document.getElementById("btn-close-module-preview");

    let currentProgressMap = {};
    let selectedModule = null;

    function getActiveModule(progressMap) {
        const unlocked = MODULES.filter(m => progressMap[m.id]?.unlocked);
        const nextUnfinished = unlocked.find(m => !progressMap[m.id]?.completed);
        return nextUnfinished || unlocked[unlocked.length - 1] || MODULES[0];
    }

    function renderStarsHtml(earned = 0, sizeClass = "w-3.5 h-3.5") {
        let html = "";
        for (let i = 1; i <= 3; i++) {
            const filled = i <= earned;
            html += `<i data-lucide="star" class="${sizeClass} ${filled ? "text-amber-400 fill-amber-400" : "text-slate-200"}"></i>`;
        }
        return html;
    }

    function renderHud(student, progressMap) {
        const totalModules = MODULES.length;
        const unlockedCount = MODULES.filter(m => progressMap[m.id]?.unlocked).length;
        const completedCount = MODULES.filter(m => progressMap[m.id]?.completed).length;
        const totalStars = Object.values(progressMap).reduce((sum, p) => sum + (Number(p.stars) || 0), 0);
        const maxStars = totalModules * 3;
        const xp = Number(student?.xp) || 0;

        hudUnlockedCount.textContent = `${unlockedCount} / ${totalModules}`;
        hudStarsCount.textContent = `${totalStars} / ${maxStars}`;
        hudXpCount.textContent = `${xp} XP`;

        const pct = Math.round((completedCount / totalModules) * 100);
        hudProgressBar.style.width = `${Math.max(pct, unlockedCount > 0 ? 6 : 0)}%`;

        const activeMod = getActiveModule(progressMap);
        btnQuickContinueLabel.textContent = `Continuar · ${activeMod.title}`;
        btnQuickContinue.onclick = () => openModulePreview(activeMod);
    }

    function openModulePreview(mod) {
        selectedModule = mod;
        const prog = currentProgressMap[mod.id] || { stars: 0, best_grade: 0, attempts_count: 0 };

        modalModCode.textContent = mod.code;
        modalModZone.textContent = mod.zone;
        modalModTitle.textContent = mod.title;
        modalModDesc.textContent = mod.description;
        modalModStars.innerHTML = renderStarsHtml(prog.stars, "w-5 h-5");
        modalModBest.textContent = prog.attempts_count > 0 ? `${Number(prog.best_grade).toFixed(1)} / 10` : "—";
        modalModAttempts.textContent = String(prog.attempts_count || 0);

        moduleModal.classList.remove("hidden");
        if (window.lucide) window.lucide.createIcons();
    }

    function closeModulePreview() {
        moduleModal.classList.add("hidden");
        selectedModule = null;
    }

    function renderMap(student, progressMap) {
        currentProgressMap = progressMap;
        renderHud(student, progressMap);

        mapTrack.innerHTML = "";
        const activeMod = getActiveModule(progressMap);

        // Línia vertical recta contínua darrere de tots els nodes
        const line = document.createElement("div");
        line.className = "vertical-route-line";
        mapTrack.appendChild(line);

        MODULES.forEach(mod => {
            const prog = progressMap[mod.id] || { unlocked: false, completed: false, stars: 0, best_grade: 0, attempts_count: 0 };
            const isUnlocked = Boolean(prog.unlocked);
            const isCompleted = Boolean(prog.completed);
            const isCurrent = isUnlocked && activeMod && activeMod.id === mod.id;

            const row = document.createElement("div");
            row.className = "relative z-10 flex items-center gap-4 sm:gap-5";

            // 1. Node circular alineat sobre la línia recta contínua
            const nodeBtn = document.createElement("button");
            nodeBtn.type = "button";
            nodeBtn.setAttribute("aria-label", isUnlocked ? `Obrir ${mod.title}` : `${mod.title} bloquejat`);

            if (isCompleted) {
                nodeBtn.className = "w-11 h-11 rounded-full bg-emerald-600 text-white border-4 border-slate-50 shadow-sm flex items-center justify-center shrink-0 cursor-pointer hover:bg-emerald-700 transition-colors";
                nodeBtn.innerHTML = `<i data-lucide="check" class="w-5 h-5 stroke-[2.5]"></i>`;
            } else if (isUnlocked) {
                nodeBtn.className = `w-11 h-11 rounded-full bg-indigo-600 text-white border-4 border-slate-50 ${
                    isCurrent ? "ring-2 ring-indigo-500/40" : ""
                } shadow-sm flex items-center justify-center shrink-0 cursor-pointer hover:bg-indigo-700 transition-colors`;
                nodeBtn.innerHTML = `<span class="math-display text-xs font-bold">${mod.id}</span>`;
            } else {
                nodeBtn.className = "w-11 h-11 rounded-full bg-white text-slate-400 border-2 border-slate-200 flex items-center justify-center shrink-0 cursor-not-allowed";
                nodeBtn.innerHTML = `<i data-lucide="lock" class="w-4 h-4"></i>`;
            }

            // 2. Targeta UI horitzontal neta
            const card = document.createElement("button");
            card.type = "button";

            if (isUnlocked) {
                card.className = `group flex-1 text-left bg-white hover:bg-indigo-50/30 border ${
                    isCurrent ? "border-indigo-300 shadow-md shadow-indigo-100/50" : "border-slate-200 shadow-sm"
                } hover:border-indigo-400 rounded-2xl p-4 sm:p-5 transition-all flex items-center justify-between gap-4 cursor-pointer`;

                card.innerHTML = `
                    <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2 mb-1">
                            <span class="math-display text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">${mod.code}</span>
                            <span class="text-[11px] font-semibold text-slate-400">${mod.zone}</span>
                            <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                isCompleted
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-indigo-50 text-indigo-700"
                            }">
                                ${isCompleted ? "Completat" : "Disponible"}
                            </span>
                        </div>
                        <h3 class="text-base sm:text-lg font-bold text-slate-900 leading-snug truncate">${mod.title}</h3>
                        <p class="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">${mod.subtitle}</p>
                    </div>
                    <div class="flex items-center gap-3 sm:gap-4 shrink-0">
                        <div class="hidden sm:flex items-center gap-0.5 bg-slate-50 border border-slate-200/70 px-2.5 py-1.5 rounded-xl">
                            ${renderStarsHtml(prog.stars, "w-3.5 h-3.5")}
                        </div>
                        <div class="w-9 h-9 rounded-xl bg-indigo-600 group-hover:bg-indigo-700 text-white flex items-center justify-center transition-colors">
                            <i data-lucide="chevron-right" class="w-5 h-5"></i>
                        </div>
                    </div>
                `;

                const handleOpen = () => openModulePreview(mod);
                nodeBtn.addEventListener("click", handleOpen);
                card.addEventListener("click", handleOpen);
            } else {
                card.className = "flex-1 text-left bg-white/75 border border-slate-200/80 rounded-2xl p-4 sm:px-5 sm:py-4 transition-all flex items-center justify-between gap-4 cursor-not-allowed";

                card.innerHTML = `
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2 mb-0.5">
                            <span class="math-display text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">${mod.code}</span>
                            <span class="text-[11px] font-semibold text-slate-400">${mod.zone}</span>
                        </div>
                        <h3 class="text-sm sm:text-base font-bold text-slate-500 leading-snug truncate">${mod.title}</h3>
                    </div>
                    <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 bg-slate-100/90 border border-slate-200/70 px-3 py-1.5 rounded-xl shrink-0">
                        <i data-lucide="lock" class="w-3.5 h-3.5"></i>
                        <span>Bloquejat</span>
                    </span>
                `;

                const handleLocked = () => {
                    row.classList.remove("shake");
                    void row.offsetWidth;
                    row.classList.add("shake");
                    showToast(`${mod.title} encara està bloquejat.`, "info");
                };
                nodeBtn.addEventListener("click", handleLocked);
                card.addEventListener("click", handleLocked);
            }

            row.appendChild(nodeBtn);
            row.appendChild(card);
            mapTrack.appendChild(row);
        });

        if (window.lucide) window.lucide.createIcons();
    }

    btnLaunchModule.addEventListener("click", () => {
        if (!selectedModule) return;
        const mod = selectedModule;
        closeModulePreview();
        onEnterModule(mod);
    });

    btnClosePreview.addEventListener("click", closeModulePreview);
    moduleModal.addEventListener("click", e => {
        if (e.target === moduleModal) closeModulePreview();
    });

    return {
        render: renderMap,
        redrawPaths: () => {}
    };
}
