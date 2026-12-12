// ============================================================================
// PANTALLA PRINCIPAL · INTERFÍCIE 3D REAL EN PERSPECTIVA SOBRE L'EIX Z
// ============================================================================

import {
    LEVELS,
    XP_UNLOCK_MILESTONES,
    getEfficiencyStats,
    getNextMilestoneInfo
} from "./config.js";
import { computeStudentSummary } from "./storage.js";
import {
    AVATAR_CATALOG,
    getStudentAvatarId,
    setStudentAvatarId,
    renderAvatarHtml
} from "./avatars.js";

export function initMap({ onEnterLevel, showToast }) {
    const mapStage = document.getElementById("map-stage");
    const timelineRoot = document.getElementById("map-nodes-track");
    const railProgress = document.getElementById("timeline-spine-progress");

    const btn3dBack = document.getElementById("btn-3d-back");
    const btn3dCenter = document.getElementById("btn-3d-center");
    const btn3dForward = document.getElementById("btn-3d-forward");

    // Targeta principal sticky
    const btnAvatar = document.getElementById("btn-hud-avatar");
    const hudAvatarContainer = document.getElementById("hud-student-avatar");
    const hudCurrentLevel = document.getElementById("hud-current-level");
    const btnGrade = document.getElementById("btn-hud-grade");
    const hudEarnedPoints = document.getElementById("hud-earned-points");
    const hudNextMilestone = document.getElementById("hud-next-milestone");
    const btnRankBadge = document.getElementById("hud-efficiency-badge");
    const hudXpBadge = document.getElementById("hud-xp-badge");
    const btnQuickContinue = document.getElementById("btn-quick-continue");
    const btnQuickContinueLabel = document.getElementById("btn-quick-continue-label");

    // Modals de la targeta principal
    const avatarModal = document.getElementById("modal-avatar-picker");
    const avatarGrid = document.getElementById("avatar-picker-grid");
    const btnCloseAvatar = document.getElementById("btn-close-avatar-picker");

    const gradeModal = document.getElementById("modal-grade-detail");
    const gradeModalValue = document.getElementById("grade-modal-value");
    const gradeModalMetes = document.getElementById("grade-modal-metes");
    const btnCloseGrade = document.getElementById("btn-close-grade-detail");

    const rankModal = document.getElementById("modal-rank-detail");
    const rankModalLetter = document.getElementById("rank-modal-letter");
    const rankModalPercent = document.getElementById("rank-modal-percent");
    const rankModalHits = document.getElementById("rank-modal-hits");
    const rankModalErrors = document.getElementById("rank-modal-errors");
    const rankModalAttempts = document.getElementById("rank-modal-attempts");
    const btnCloseRank = document.getElementById("btn-close-rank-detail");

    let currentStudent = null;
    let currentProgressMap = {};
    let activeLevelId = 1;
    let lastAnimatedLevelId = null;

    // Estat de càmera 3D sobre l'eix Z
    const FOREGROUND_DZ = 1.45;
    let cameraZ = 1 - FOREGROUND_DZ;
    let targetCameraZ = 1 - FOREGROUND_DZ;
    let rafId = null;
    let nodeElements = []; // [{ level, el }]
    let interactionsBound = false;

    function clampCameraZ(z) {
        const minZ = 1 - FOREGROUND_DZ - 0.15;
        const maxZ = LEVELS.length - FOREGROUND_DZ;
        return Math.max(minZ, Math.min(maxZ, z));
    }

    function projectAllNodes() {
        if (!mapStage || !nodeElements.length) return;
        const H = mapStage.clientHeight || 460;
        const horizonY = H * 0.11;
        const floorSpan = H * 0.67;

        let activeScreenY = H;

        nodeElements.forEach(({ level, el }) => {
            const dz = level.id - cameraZ;

            if (dz <= 0.42 || dz > 11.5) {
                el.style.opacity = "0";
                el.style.pointerEvents = "none";
                return;
            }

            // Projecció real en perspectiva: y i escala proporcionals a 1 / dz
            const inv = FOREGROUND_DZ / dz;
            const screenY = horizonY + floorSpan * inv;
            const scale = Math.max(0.22, Math.min(1.38, Math.pow(inv, 0.92)));

            // Opacitat: s'esvaeix suaument a l'horitzó llunyà i en passar darrere la càmera
            let opacity = 1;
            if (dz > 5.5) {
                opacity = Math.max(0, 1 - (dz - 5.5) / 5.5);
            } else if (dz < 0.95) {
                opacity = Math.max(0, (dz - 0.42) / 0.53);
            }

            el.style.transform = `translate3d(-50%, ${screenY.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
            el.style.opacity = opacity.toFixed(3);
            el.style.zIndex = String(Math.round(900 - dz * 60));
            el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";

            if (level.id === activeLevelId) {
                activeScreenY = screenY;
            }
        });

        // Guia de progrés teal des de la base fins al nivell actiu
        if (railProgress) {
            const activeDz = activeLevelId - cameraZ;
            if (activeDz <= 0.42) {
                railProgress.style.top = "100%";
            } else {
                const clampedTop = Math.max(horizonY, Math.min(H, activeScreenY));
                railProgress.style.top = `${clampedTop.toFixed(1)}px`;
            }
        }
    }

    function startCameraLoop() {
        if (rafId) return;
        const tick = () => {
            const diff = targetCameraZ - cameraZ;
            if (Math.abs(diff) > 0.002) {
                cameraZ += diff * 0.11;
                projectAllNodes();
                rafId = requestAnimationFrame(tick);
            } else {
                cameraZ = targetCameraZ;
                projectAllNodes();
                rafId = null;
            }
        };
        rafId = requestAnimationFrame(tick);
    }

    function bind3DControls() {
        if (interactionsBound || !mapStage) return;
        interactionsBound = true;

        // Scroll vertical suau i controlat amb roda / trackpad per moure la càmera en Z
        mapStage.addEventListener("wheel", e => {
            e.preventDefault();
            const delta = e.deltaY * 0.0014;
            targetCameraZ = clampCameraZ(targetCameraZ + delta);
            startCameraLoop();
        }, { passive: false });

        // Arrossegament tàctil en mòbils / tauletes
        let touchStartY = null;
        mapStage.addEventListener("touchstart", e => {
            if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
        }, { passive: true });

        mapStage.addEventListener("touchmove", e => {
            if (touchStartY === null || e.touches.length !== 1) return;
            const dy = touchStartY - e.touches[0].clientY;
            touchStartY = e.touches[0].clientY;
            targetCameraZ = clampCameraZ(targetCameraZ + dy * 0.005);
            startCameraLoop();
        }, { passive: true });

        mapStage.addEventListener("touchend", () => {
            touchStartY = null;
        }, { passive: true });

        if (btn3dBack) {
            btn3dBack.addEventListener("click", () => {
                targetCameraZ = clampCameraZ(targetCameraZ - 1);
                startCameraLoop();
            });
        }
        if (btn3dForward) {
            btn3dForward.addEventListener("click", () => {
                targetCameraZ = clampCameraZ(targetCameraZ + 1);
                startCameraLoop();
            });
        }
        if (btn3dCenter) {
            btn3dCenter.addEventListener("click", () => {
                targetCameraZ = clampCameraZ(activeLevelId - FOREGROUND_DZ);
                startCameraLoop();
            });
        }

        window.addEventListener("resize", () => projectAllNodes());
    }

    function renderAvatarInCard(studentKey, eff, rankUnlocked) {
        const avatarId = getStudentAvatarId(studentKey);
        hudAvatarContainer.innerHTML = renderAvatarHtml(avatarId);

        if (rankUnlocked && eff.rank === "S") {
            btnAvatar.className = "group relative w-13 h-13 sm:w-14 sm:h-14 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 shadow-md hover:scale-105 transition-transform shrink-0 cursor-pointer";
        } else {
            btnAvatar.className = "group relative w-13 h-13 sm:w-14 sm:h-14 rounded-full p-0.5 bg-stone-200 hover:bg-teal-600 shadow-sm hover:scale-105 transition-all shrink-0 cursor-pointer";
        }
    }

    function openAvatarPicker() {
        if (!currentStudent) return;
        const selectedId = getStudentAvatarId(currentStudent.student_key);
        avatarGrid.innerHTML = "";

        AVATAR_CATALOG.forEach(item => {
            const isSelected = item.id === selectedId;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `flex items-center justify-center p-1.5 rounded-full border-2 transition-all cursor-pointer ${
                isSelected
                    ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/30 shadow-sm scale-105"
                    : "border-transparent hover:border-stone-300 hover:scale-105"
            }`;
            btn.title = item.label;
            btn.setAttribute("aria-label", item.label);
            btn.innerHTML = `<div class="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden shadow-sm">${renderAvatarHtml(item.id)}</div>`;
            btn.addEventListener("click", () => {
                setStudentAvatarId(currentStudent.student_key, item.id);
                const summary = computeStudentSummary(currentProgressMap);
                const eff = getEfficiencyStats(summary.totalHits, summary.totalAttempts);
                renderAvatarInCard(currentStudent.student_key, eff, summary.milestonesReached >= 1);
                avatarModal.classList.add("hidden");
                showToast("Avatar actualitzat.", "success");
            });
            avatarGrid.appendChild(btn);
        });

        avatarModal.classList.remove("hidden");
        if (window.lucide) window.lucide.createIcons();
    }

    function openGradeModal() {
        const summary = computeStudentSummary(currentProgressMap);
        const totalMilestones = LEVELS.filter(l => l.isMilestone).length;
        gradeModalValue.textContent = `${summary.earnedPoints.toFixed(2).replace(".", ",")} p`;
        gradeModalMetes.textContent = `${summary.milestonesReached} de ${totalMilestones} metes assolides`;
        gradeModal.classList.remove("hidden");
        if (window.lucide) window.lucide.createIcons();
    }

    function openRankModal() {
        const summary = computeStudentSummary(currentProgressMap);
        const eff = getEfficiencyStats(summary.totalHits, summary.totalAttempts);
        const errors = Math.max(0, summary.totalAttempts - summary.totalHits);

        rankModalLetter.textContent = eff.rank;
        rankModalLetter.className = `w-14 h-14 rounded-2xl border flex items-center justify-center math-display text-2xl font-black shadow-sm ${eff.rankBoxClass}`;
        rankModalPercent.textContent = eff.percent !== null ? `${eff.display} d'encerts` : "Sense intents encara";
        rankModalHits.textContent = String(summary.totalHits);
        rankModalErrors.textContent = String(errors);
        rankModalAttempts.textContent = String(summary.totalAttempts);

        rankModal.classList.remove("hidden");
        if (window.lucide) window.lucide.createIcons();
    }

    function renderHud(student, progressMap) {
        const summary = computeStudentSummary(progressMap);
        const eff = getEfficiencyStats(summary.totalHits, summary.totalAttempts);
        const nextMs = getNextMilestoneInfo(summary.currentLevelId);
        const rankUnlocked = summary.milestonesReached >= 1;

        renderAvatarInCard(student.student_key, eff, rankUnlocked);

        hudCurrentLevel.textContent = `Nivell ${summary.currentLevelId}`;
        hudEarnedPoints.textContent = `${summary.earnedPoints.toFixed(2).replace(".", ",")}`;

        if (nextMs.milestone) {
            if (nextMs.remaining === 0) {
                hudNextMilestone.textContent = `Aquest nivell desbloqueja ${nextMs.milestone.milestoneReward} (${nextMs.milestone.milestoneLabel})`;
            } else {
                const noun = nextMs.remaining === 1 ? "nivell" : "nivells";
                hudNextMilestone.textContent = `Falten ${nextMs.remaining} ${noun} per a ${nextMs.milestone.milestoneReward}`;
            }
        } else {
            hudNextMilestone.textContent = "Totes les metes disponibles completades";
        }

        if (rankUnlocked) {
            btnRankBadge.classList.remove("hidden");
            btnRankBadge.className = `group inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-2 hover:ring-teal-500/25 active:translate-y-0 ${eff.badgeClass}`;
            btnRankBadge.innerHTML = `
                <span class="text-[10px] uppercase tracking-wider opacity-75">Rang</span>
                <span class="math-display text-xs font-black">${eff.rank}</span>
                <i data-lucide="chevron-right" class="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform"></i>
            `;
        } else {
            btnRankBadge.classList.add("hidden");
        }

        const xpUnlocked = summary.milestonesReached >= XP_UNLOCK_MILESTONES;
        if (xpUnlocked) {
            hudXpBadge.classList.remove("hidden");
            hudXpBadge.className = "inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-xl border bg-teal-50 text-teal-800 border-teal-200";
            hudXpBadge.innerHTML = `<i data-lucide="zap" class="w-3.5 h-3.5"></i><span>${Number(student?.xp || 0)} XP</span>`;
        } else {
            hudXpBadge.classList.add("hidden");
        }

        const activeLvl = LEVELS.find(l => l.id === summary.currentLevelId) || LEVELS[0];
        btnQuickContinueLabel.textContent = "Continuar";
        btnQuickContinue.onclick = () => handleOpenLevel(activeLvl);
    }

    function handleOpenLevel(lvl) {
        const prog = currentProgressMap[lvl.id];
        if (!prog || !prog.unlocked) {
            const summary = computeStudentSummary(currentProgressMap);
            showToast(`Completa el Nivell ${summary.currentLevelId} abans d'avançar.`, "info");
            return;
        }
        if (!lvl.implemented) {
            showToast(`${lvl.title} estarà disponible properament.`, "info");
            return;
        }
        onEnterLevel(lvl);
    }

    function renderMap(student, progressMap) {
        currentStudent = student;
        currentProgressMap = progressMap;
        renderHud(student, progressMap);

        const summary = computeStudentSummary(progressMap);
        activeLevelId = summary.currentLevelId;

        timelineRoot.innerHTML = "";
        nodeElements = [];

        LEVELS.forEach(lvl => {
            const prog = progressMap[lvl.id] || { unlocked: false, completed: false };
            const isCompleted = Boolean(prog.completed);
            const isCurrent = lvl.id === activeLevelId;
            const isUnlocked = Boolean(prog.unlocked);

            const wrap = document.createElement("div");
            wrap.className = "group route-3d-node-wrap flex items-center justify-center";
            wrap.dataset.levelId = String(lvl.id);

            if (lvl.isMilestone) {
                const pillStyle = isCompleted
                    ? "bg-teal-700 border-teal-700 text-white meta-pill-elevated"
                    : isCurrent
                        ? "bg-zinc-900 border-zinc-900 text-white meta-pill-active cursor-pointer hover:scale-[1.03]"
                        : "bg-stone-100/95 border-stone-300/90 text-stone-500 shadow-sm";

                const iconBoxStyle = isCompleted
                    ? "bg-teal-600 text-white"
                    : isCurrent
                        ? "bg-amber-400 text-zinc-950"
                        : "bg-stone-200/80 text-stone-400";

                const rewardStyle = isCompleted
                    ? "bg-teal-800/70 text-teal-50"
                    : isCurrent
                        ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                        : "bg-white/90 text-stone-500 border border-stone-200";

                wrap.innerHTML = `
                    <button
                        type="button"
                        data-open-lvl="${lvl.id}"
                        class="inline-flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-full border transition-transform whitespace-nowrap ${pillStyle} ${isUnlocked ? "cursor-pointer" : "cursor-not-allowed"}"
                        title="${lvl.milestoneLabel} · ${lvl.milestoneRewardPlain}"
                    >
                        <span class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconBoxStyle}">
                            <i data-lucide="${isCompleted ? "check" : "gem"}" class="w-4 h-4"></i>
                        </span>
                        <span class="text-xs sm:text-sm font-bold tracking-tight">${lvl.milestoneLabel}</span>
                        <span class="math-display text-xs font-extrabold px-2.5 py-0.5 rounded-full ${rewardStyle}">
                            ${lvl.milestoneRewardPlain}
                        </span>
                    </button>
                `;
            } else {
                const circleCls = isCompleted
                    ? "w-11 h-11 rounded-full node-dot-completed text-white font-mono text-sm font-bold flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                    : isCurrent
                        ? "w-14 h-14 rounded-full node-dot-current text-teal-800 font-mono text-base font-black flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                        : "w-10 h-10 rounded-full node-dot-locked text-stone-400 font-mono text-xs font-bold flex items-center justify-center cursor-not-allowed";

                wrap.innerHTML = `
                    ${
                        isCompleted
                            ? `<span class="absolute right-[calc(100%+10px)] math-display text-[11px] font-bold text-teal-800 bg-white/95 border border-stone-200 px-2 py-0.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">${lvl.id}</span>`
                            : ""
                    }
                    <button
                        type="button"
                        data-open-lvl="${lvl.id}"
                        class="${circleCls}"
                        aria-label="Nivell ${lvl.id}"
                    >
                        ${isCompleted ? `<i data-lucide="check" class="w-4 h-4 stroke-[3]"></i>` : lvl.id}
                    </button>
                    ${
                        isCurrent
                            ? `
                            <button
                                type="button"
                                data-open-lvl="${lvl.id}"
                                class="absolute left-[calc(100%+14px)] inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-full px-3.5 py-1.5 shadow-md text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                            >
                                <span>Entrar</span>
                                <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                            </button>
                            `
                            : ""
                    }
                `;
            }

            wrap.querySelectorAll("[data-open-lvl]").forEach(btn => {
                btn.addEventListener("click", () => handleOpenLevel(lvl));
            });

            timelineRoot.appendChild(wrap);
            nodeElements.push({ level: lvl, el: wrap });
        });

        if (window.lucide) window.lucide.createIcons();
        bind3DControls();

        // Animació de càmera endavant per l'eix Z quan l'alumne puja de nivell
        const desiredZ = clampCameraZ(activeLevelId - FOREGROUND_DZ);
        if (lastAnimatedLevelId === null) {
            cameraZ = desiredZ;
            targetCameraZ = desiredZ;
            projectAllNodes();
        } else if (activeLevelId !== lastAnimatedLevelId) {
            targetCameraZ = desiredZ;
            startCameraLoop();
        } else {
            targetCameraZ = desiredZ;
            projectAllNodes();
        }
        lastAnimatedLevelId = activeLevelId;
    }

    // Listeners dels 3 modals de la targeta principal
    btnAvatar.addEventListener("click", openAvatarPicker);
    btnCloseAvatar.addEventListener("click", () => avatarModal.classList.add("hidden"));
    avatarModal.addEventListener("click", e => {
        if (e.target === avatarModal) avatarModal.classList.add("hidden");
    });

    btnGrade.addEventListener("click", openGradeModal);
    btnCloseGrade.addEventListener("click", () => gradeModal.classList.add("hidden"));
    gradeModal.addEventListener("click", e => {
        if (e.target === gradeModal) gradeModal.classList.add("hidden");
    });

    btnRankBadge.addEventListener("click", openRankModal);
    btnCloseRank.addEventListener("click", () => rankModal.classList.add("hidden"));
    rankModal.addEventListener("click", e => {
        if (e.target === rankModal) rankModal.classList.add("hidden");
    });

    return {
        render: renderMap,
        project: projectAllNodes
    };
}
