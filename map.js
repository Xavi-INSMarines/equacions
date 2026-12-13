// ============================================================================
// PANTALLA PRINCIPAL · INTERFÍCIE 3D REAL EN PERSPECTIVA SOBRE L'EIX Z
// ============================================================================

import {
    LEVELS,
    XP_UNLOCK_MILESTONES,
    getEfficiencyStats,
    getNextMilestoneInfo
} from "./config.js?v=10";
import { computeStudentSummary, getDeadlineForLevel } from "./storage.js?v=14";
import {
    AVATAR_CATALOG,
    getStudentAvatarId,
    setStudentAvatarId,
    renderAvatarHtml
} from "./avatars.js?v=10";

export function initMap({ onEnterLevel, showToast }) {
    const mapStage = document.getElementById("map-stage");
    const timelineRoot = document.getElementById("map-nodes-track");
    const railProgress = document.getElementById("timeline-spine-progress");
    const worldBannerEl = document.getElementById("route-world-banner");
    const worldBannerText = document.getElementById("route-world-banner-text");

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
    const gradeModalBreakdown = document.getElementById("grade-modal-breakdown");
    const btnCloseGrade = document.getElementById("btn-close-grade-detail");

    const rankModal = document.getElementById("modal-rank-detail");
    const rankModalLetter = document.getElementById("rank-modal-letter");
    const rankModalPercent = document.getElementById("rank-modal-percent");
    const rankModalHits = document.getElementById("rank-modal-hits");
    const rankModalErrors = document.getElementById("rank-modal-errors");
    const rankModalAttempts = document.getElementById("rank-modal-attempts");
    const btnCloseRank = document.getElementById("btn-close-rank-detail");

    const welcomeModal = document.getElementById("modal-welcome");
    const welcomeDots = document.getElementById("welcome-dots");
    const welcomeCardBody = document.getElementById("welcome-card-body");
    const welcomeTimerBar = document.getElementById("welcome-timer-bar");
    const btnWelcomeNext = document.getElementById("btn-welcome-next");
    const btnWelcomeNextLabel = document.getElementById("btn-welcome-next-label");

    const WELCOME_SLIDES = [
        {
            iconBg: "bg-zinc-900 text-white",
            iconHtml: `<svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7.5 11 16.5M11 7.5 4.5 16.5"/><path d="M14.5 10h5.5M14.5 14h5.5"/></svg>`,
            title: "Nivells organitzats en Etapes",
            text: "Avançaràs per una ruta de nivells dividits en <strong>Etapes</strong>. Cada etapa treballa un concepte clau, des de reconèixer una equació fins a resoldre-les de manera autònoma."
        },
        {
            iconBg: "bg-teal-700 text-white",
            iconHtml: `<i data-lucide="gem" class="w-7 h-7"></i>`,
            title: "Nota acumulativa que no es perd",
            text: "Cada cert nombre de nivells trobaràs una <strong>Meta amb diamant</strong> (+0,25 p, +0,50 p, +0,75 p...). Un cop superada, aquesta nota <strong>ja no la perds mai</strong>."
        },
        {
            iconBg: "bg-amber-500 text-white",
            iconHtml: `<i data-lucide="calendar-clock" class="w-7 h-7"></i>`,
            title: "Supera els nivells abans de la data límit",
            text: "Les Metes tenen una <strong>data límit</strong> assignada a la teva classe. Si les completes dins del termini reps el <strong>100% dels punts</strong>; si les superes fora de termini podràs continuar avançant, però rebràs el <strong>50%</strong>."
        },
        {
            iconBg: "bg-emerald-600 text-white",
            iconHtml: `<i data-lucide="sparkles" class="w-7 h-7"></i>`,
            title: "Aprèn de cada intent",
            text: "Si t'equivoques en una activitat, rebràs una explicació breu i una nova variant perquè dominis el concepte abans de passar al següent nivell. <strong>Molts ànims!</strong>"
        }
    ];

    let welcomeStep = 0;
    let welcomeCountdownTimer = null;

    function stopWelcomeTimer() {
        if (welcomeCountdownTimer) {
            clearInterval(welcomeCountdownTimer);
            welcomeCountdownTimer = null;
        }
    }

    function renderWelcomeSlide(idx) {
        if (!welcomeModal || !welcomeCardBody || !btnWelcomeNext) return;
        stopWelcomeTimer();
        welcomeStep = idx;
        const slide = WELCOME_SLIDES[idx];
        const isLast = idx === WELCOME_SLIDES.length - 1;
        const baseLabel = isLast ? "Començar la ruta" : "Següent";

        if (welcomeDots) {
            welcomeDots.innerHTML = WELCOME_SLIDES.map((_, i) => `
                <span class="h-1.5 rounded-full transition-all ${
                    i === idx ? "w-6 bg-teal-700" : i < idx ? "w-2 bg-teal-300" : "w-2 bg-stone-200"
                }"></span>
            `).join("");
        }

        welcomeCardBody.innerHTML = `
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl shadow-md mb-4 ${slide.iconBg}">
                ${slide.iconHtml}
            </div>
            <h3 class="text-xl font-extrabold text-zinc-900 tracking-tight mb-2.5">${slide.title}</h3>
            <p class="text-sm text-stone-600 leading-relaxed max-w-sm">${slide.text}</p>
        `;

        // Compte enrere obligatori de 5 segons abans d'activar el botó d'avanç
        let secondsLeft = 5;
        btnWelcomeNext.disabled = true;
        btnWelcomeNext.className = "w-full py-3.5 px-5 bg-stone-200 text-stone-500 font-bold text-sm sm:text-base rounded-2xl flex items-center justify-center gap-2 transition-all cursor-not-allowed";
        btnWelcomeNextLabel.textContent = `${baseLabel} (${secondsLeft} s)`;

        if (welcomeTimerBar) {
            welcomeTimerBar.style.transition = "none";
            welcomeTimerBar.style.width = "0%";
            void welcomeTimerBar.offsetWidth;
            welcomeTimerBar.style.transition = "width 5s linear";
            welcomeTimerBar.style.width = "100%";
        }

        welcomeCountdownTimer = setInterval(() => {
            secondsLeft -= 1;
            if (secondsLeft <= 0) {
                stopWelcomeTimer();
                btnWelcomeNext.disabled = false;
                btnWelcomeNext.className = "w-full py-3.5 px-5 bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] text-white font-bold text-sm sm:text-base rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer";
                btnWelcomeNextLabel.textContent = baseLabel;
            } else {
                btnWelcomeNextLabel.textContent = `${baseLabel} (${secondsLeft} s)`;
            }
        }, 1000);

        if (window.lucide) window.lucide.createIcons();
    }

    let currentStudent = null;
    let currentProgressMap = {};
    let currentDeadlinesMap = { "3A": {}, "3D": {}, "3E": {} };
    let activeLevelId = 1;
    let lastAnimatedLevelId = null;

    function buildDeadlineBadgeHtml(deadlineIso) {
        if (!deadlineIso) return "";
        const dlMs = new Date(deadlineIso).getTime();
        if (Number.isNaN(dlMs)) return "";
        const diffMs = dlMs - Date.now();
        const diffHours = diffMs / (1000 * 60 * 60);

        let text = "";
        let cls = "";

        if (diffHours <= 0) {
            text = "Fora de termini · 50% puntuació";
            cls = "bg-rose-50/95 text-rose-700 border-rose-200";
        } else if (diffHours <= 48) {
            const hrs = Math.ceil(diffHours);
            text = hrs <= 1 ? "Queda < 1 h" : `Queden ${hrs} h`;
            cls = "bg-amber-50/95 text-amber-800 border-amber-300";
        } else {
            const d = new Date(dlMs);
            const months = ["gen", "feb", "mar", "abr", "mai", "jun", "jul", "ago", "set", "oct", "nov", "des"];
            text = `Límit: ${d.getDate()} ${months[d.getMonth()]}`;
            cls = "bg-emerald-50/95 text-emerald-800 border-emerald-200";
        }

        return `<span class="absolute right-[calc(100%+12px)] inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border shadow-xs pointer-events-none whitespace-nowrap ${cls}">${text}</span>`;
    }

    // Estat de càmera 3D sobre l'eix Z (inclinació molt suau perquè es vegi bé el fons)
    const FOREGROUND_DZ = 4.2;
    let cameraZ = 1 - FOREGROUND_DZ;
    let targetCameraZ = 1 - FOREGROUND_DZ;
    let rafId = null;
    let nodeElements = []; // [{ level, el }]
    let worldDividerElements = []; // [{ worldZ, el }]
    let lastShownWorldTitle = "";
    let interactionsBound = false;

    function clampCameraZ(z) {
        const minZ = 1 - FOREGROUND_DZ - 0.15;
        const maxZ = LEVELS.length - FOREGROUND_DZ;
        return Math.max(minZ, Math.min(maxZ, z));
    }

    function projectZ(dz, H) {
        const horizonY = H * 0.04;
        const bottomY = H * 0.85;
        const span = bottomY - horizonY;
        const rel = dz - FOREGROUND_DZ; // 0 al nivell en primer pla, positiu cap a l'horitzó
        const u = rel / 4.2;
        // Corba suau amb separació generosa i reducció clara d'escala cap a l'horitzó
        const p = u >= 0 ? u / (1 + 0.26 * u) : u * 1.15;
        const screenY = bottomY - span * p;
        const scale = Math.max(0.42, Math.min(1.12, 1.04 / (1 + Math.max(-0.2, u) * 0.62)));
        return { screenY, scale, rel };
    }

    function projectAllNodes() {
        if (!mapStage || !nodeElements.length) return;
        const H = mapStage.clientHeight || 460;
        const horizonY = H * 0.04;

        let activeScreenY = H;

        nodeElements.forEach(({ level, el }) => {
            const dz = level.id - cameraZ;
            const { screenY, scale, rel } = projectZ(dz, H);

            if (rel < -0.9 || rel > 7.2) {
                el.style.opacity = "0";
                el.style.pointerEvents = "none";
                return;
            }

            let opacity = 1;
            if (rel > 4.6) {
                opacity = Math.max(0, 1 - (rel - 4.6) / 2.6);
            } else if (rel < -0.25) {
                opacity = Math.max(0, 1 - (-0.25 - rel) / 0.65);
            }

            el.style.transform = `translate3d(-50%, ${screenY.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
            el.style.opacity = opacity.toFixed(3);
            el.style.zIndex = String(Math.round(900 - dz * 50));
            el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";

            if (level.id === activeLevelId) {
                activeScreenY = screenY;
            }
        });

        // Projectem també els separadors discrets entre Etapes sobre el mateix eix Z
        worldDividerElements.forEach(({ worldZ, el }) => {
            const dz = worldZ - cameraZ;
            const { screenY, scale, rel } = projectZ(dz, H);
            if (rel < -0.9 || rel > 7.2) {
                el.style.opacity = "0";
                return;
            }
            let opacity = 0.94;
            if (rel > 4.6) {
                opacity = Math.max(0, (1 - (rel - 4.6) / 2.6) * 0.94);
            } else if (rel < -0.25) {
                opacity = Math.max(0, (1 - (-0.25 - rel) / 0.65) * 0.94);
            }
            el.style.transform = `translate3d(-50%, ${screenY.toFixed(1)}px, 0) translateY(-50%) scale(${scale.toFixed(3)})`;
            el.style.opacity = opacity.toFixed(3);
            el.style.zIndex = String(Math.round(880 - dz * 50));
        });

        // Actualitzem l'etiqueta del Món actiu i el to subtil d'etapa al peu de l'escenari 3D
        if (worldBannerText) {
            const focusLvlId = Math.max(1, Math.min(LEVELS.length, Math.round(cameraZ + FOREGROUND_DZ)));
            const focusLvl = LEVELS[focusLvlId - 1];
            const nextTitle = focusLvl ? focusLvl.worldTitle : "";
            if (nextTitle && nextTitle !== lastShownWorldTitle) {
                lastShownWorldTitle = nextTitle;
                worldBannerText.textContent = nextTitle;
                if (worldBannerEl) {
                    worldBannerEl.classList.remove("hidden");
                    const dot = worldBannerEl.querySelector("[data-world-dot]");
                    const isM1 = focusLvlId <= 5;
                    const isM2 = focusLvlId >= 6 && focusLvlId <= 8;
                    const isM3 = focusLvlId >= 9 && focusLvlId <= 12;
                    if (dot) {
                        dot.className = `w-2 h-2 rounded-full shrink-0 transition-colors duration-300 ${
                            isM1 ? "bg-teal-600" : isM2 ? "bg-indigo-600" : isM3 ? "bg-amber-500" : "bg-emerald-600"
                        }`;
                    }
                    if (mapStage) {
                        mapStage.style.background = isM1
                            ? "radial-gradient(ellipse 80% 45% at 50% 8%, rgba(15,118,110,0.08), transparent 70%), linear-gradient(180deg, #fafaf9 0%, #f5f5f4 100%)"
                            : isM2
                                ? "radial-gradient(ellipse 80% 45% at 50% 8%, rgba(79,70,229,0.08), transparent 70%), linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)"
                                : isM3
                                    ? "radial-gradient(ellipse 80% 45% at 50% 8%, rgba(217,119,6,0.08), transparent 70%), linear-gradient(180deg, #fffbeb 0%, #f5f5f4 100%)"
                                    : "radial-gradient(ellipse 80% 45% at 50% 8%, rgba(5,150,105,0.08), transparent 70%), linear-gradient(180deg, #f0fdf4 0%, #f5f5f4 100%)";
                    }
                }
            }
        }

        // Guia de progrés verda (teal) des de la base fins al nivell actiu, amb degradat suau cap al gris en el punt no superat
        if (railProgress) {
            const activeDz = activeLevelId - cameraZ;
            const { screenY: rawActiveY, rel: activeRel } = projectZ(activeDz, H);
            if (activeRel < -0.9 || rawActiveY >= H) {
                // El nivell actiu queda per darrere de la càmera: tot el tram visible és futur (gris)
                railProgress.style.top = "100%";
            } else if (rawActiveY <= horizonY) {
                // El nivell actiu és més amunt de la pantalla (estem explorant nivells ja superats): tot el tram visible es manté verd!
                railProgress.style.top = "0px";
                railProgress.style.background = "linear-gradient(to bottom, #0f766e 0%, #115e59 100%)";
            } else {
                // El punt on el nivell encara no està superat és visible: degradat suau de gris/transparent cap al verd teal
                const gradStart = Math.max(0, rawActiveY - 42);
                railProgress.style.top = `${gradStart.toFixed(1)}px`;
                railProgress.style.background = "linear-gradient(to bottom, rgba(214,211,209,0) 0%, rgba(15,118,110,0.45) 38px, #0f766e 72px, #115e59 100%)";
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

        // Scroll vertical suau i controlat amb roda / trackpad des de la posició actual en pantalla
        mapStage.addEventListener("wheel", e => {
            e.preventDefault();
            if (!rafId) targetCameraZ = cameraZ;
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
            if (!rafId) targetCameraZ = cameraZ;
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
                if (!rafId) targetCameraZ = cameraZ;
                targetCameraZ = clampCameraZ(targetCameraZ - 1);
                startCameraLoop();
            });
        }
        if (btn3dForward) {
            btn3dForward.addEventListener("click", () => {
                if (!rafId) targetCameraZ = cameraZ;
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
            btnAvatar.className = "group relative w-11 h-11 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 shadow-sm hover:scale-105 transition-transform shrink-0 cursor-pointer";
        } else {
            btnAvatar.className = "group relative w-11 h-11 rounded-full p-0.5 bg-stone-200 hover:bg-teal-600 shadow-sm hover:scale-105 transition-all shrink-0 cursor-pointer";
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

        if (gradeModalBreakdown) {
            if (summary.milestoneDetails && summary.milestoneDetails.length > 0) {
                gradeModalBreakdown.classList.remove("hidden");
                gradeModalBreakdown.innerHTML = summary.milestoneDetails.map(m => {
                    const earnedStr = `+${m.earnedPoints.toFixed(2).replace(".", ",")} p`;
                    const statusBadge = m.isLate
                        ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">Fora de termini (50%)</span>`
                        : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">En termini (100%)</span>`;
                    return `
                        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-stone-50 border border-stone-200/80 text-xs">
                            <span class="font-bold text-zinc-800">Nivell ${m.id} (${m.label})</span>
                            <div class="flex items-center gap-1.5">
                                ${statusBadge}
                                <span class="math-display font-extrabold ${m.isLate ? "text-rose-700" : "text-teal-800"}">${earnedStr}</span>
                            </div>
                        </div>
                    `;
                }).join("");
            } else {
                gradeModalBreakdown.classList.add("hidden");
                gradeModalBreakdown.innerHTML = "";
            }
        }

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
        hudXpBadge.classList.remove("hidden");
        if (xpUnlocked) {
            hudXpBadge.className = "inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-xl border bg-teal-50 text-teal-800 border-teal-200";
            hudXpBadge.innerHTML = `<i data-lucide="zap" class="w-3.5 h-3.5"></i><span>${Number(student?.xp || 0)} XP</span>`;
        } else {
            hudXpBadge.className = "group relative inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border bg-stone-100 text-stone-400 border-stone-200/90 cursor-help select-none";
            hudXpBadge.title = "Bloquejada fins més endavant";
            hudXpBadge.innerHTML = `
                <i data-lucide="lock" class="w-3 h-3"></i>
                <span>XP</span>
                <span class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 top-[calc(100%+8px)] z-50 whitespace-nowrap rounded-lg bg-zinc-900 text-white text-[11px] font-medium px-2.5 py-1.5 shadow-lg">
                    Bloquejada fins més endavant
                </span>
            `;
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

    function renderMap(student, progressMap, deadlinesMap = null) {
        currentStudent = student;
        currentProgressMap = progressMap;
        if (deadlinesMap) currentDeadlinesMap = deadlinesMap;
        renderHud(student, progressMap);

        const summary = computeStudentSummary(progressMap);
        activeLevelId = summary.currentLevelId;

        timelineRoot.innerHTML = "";
        nodeElements = [];
        worldDividerElements = [];
        lastShownWorldTitle = "";

        // Separadors subtils entre Mons (entre 5→6, 8→9 i 12→13)
        LEVELS.forEach((lvl, idx) => {
            if (idx > 0 && lvl.worldTitle !== LEVELS[idx - 1].worldTitle) {
                const divEl = document.createElement("div");
                divEl.className = "route-3d-node-wrap flex items-center justify-center pointer-events-none select-none";
                divEl.innerHTML = `
                    <div class="flex items-center gap-2.5 w-80 sm:w-96">
                        <span class="flex-1 h-px bg-gradient-to-r from-transparent via-stone-300/80 to-stone-300"></span>
                        <span class="text-[10px] font-bold uppercase tracking-wider text-stone-500 bg-white/95 border border-stone-200 px-3 py-0.5 rounded-full shadow-2xs whitespace-nowrap">${lvl.worldTitle}</span>
                        <span class="flex-1 h-px bg-gradient-to-l from-transparent via-stone-300/80 to-stone-300"></span>
                    </div>
                `;
                timelineRoot.appendChild(divEl);
                worldDividerElements.push({ worldZ: lvl.id - 0.5, el: divEl });
            }
        });

        LEVELS.forEach(lvl => {
            const prog = progressMap[lvl.id] || { unlocked: false, completed: false };
            const isCompleted = Boolean(prog.completed);
            const isCurrent = lvl.id === activeLevelId;
            const isUnlocked = Boolean(prog.unlocked);

            const wrap = document.createElement("div");
            wrap.className = "group route-3d-node-wrap flex items-center justify-center";
            wrap.dataset.levelId = String(lvl.id);

            // Visualment, la data límit només es mostra al costat dels nivells Meta encara no completats
            const deadlineIso = (lvl.isMilestone && !isCompleted)
                ? getDeadlineForLevel(currentDeadlinesMap, currentStudent?.class_group, lvl.id)
                : null;
            const deadlineBadgeHtml = deadlineIso ? buildDeadlineBadgeHtml(deadlineIso) : "";

            if (lvl.isMilestone) {
                const pillStyle = isCompleted
                    ? "bg-teal-700 hover:bg-teal-600 border-teal-700 text-white meta-pill-elevated hover:scale-[1.06] hover:shadow-lg hover:ring-4 hover:ring-teal-500/20"
                    : isCurrent
                        ? "bg-zinc-900 hover:bg-zinc-800 border-zinc-900 text-white meta-pill-active cursor-pointer hover:scale-[1.06] hover:shadow-xl hover:ring-4 hover:ring-amber-400/25"
                        : "bg-stone-100/95 hover:bg-white border-stone-300/90 hover:border-stone-400 text-stone-500 shadow-sm hover:scale-[1.04] hover:shadow-md";

                const iconBoxStyle = isCompleted
                    ? "bg-teal-600 group-hover:bg-teal-500 text-white transition-colors"
                    : isCurrent
                        ? "bg-amber-400 group-hover:bg-amber-300 text-zinc-950 transition-colors"
                        : "bg-stone-200/80 group-hover:bg-stone-200 text-stone-400 group-hover:text-stone-600 transition-colors";

                const rewardStyle = isCompleted
                    ? "text-teal-50"
                    : isCurrent
                        ? "text-amber-300"
                        : "text-stone-600";

                const hoverNumCls = deadlineIso
                    ? "absolute -top-6 left-1/2 -translate-x-1/2 math-display text-[11px] font-bold text-teal-800 bg-white/95 border border-stone-200 px-2 py-0.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap"
                    : "absolute right-[calc(100%+10px)] math-display text-[11px] font-bold text-teal-800 bg-white/95 border border-stone-200 px-2 py-0.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap";

                wrap.innerHTML = `
                    ${deadlineBadgeHtml}
                    <span class="${hoverNumCls}">${lvl.id}</span>
                    <button
                        type="button"
                        data-open-lvl="${lvl.id}"
                        class="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full border transition-all duration-200 whitespace-nowrap ${pillStyle} ${isUnlocked ? "cursor-pointer active:scale-[0.98]" : "cursor-not-allowed"}"
                        title="Nivell ${lvl.id} · ${lvl.milestoneReward}"
                        aria-label="Nivell ${lvl.id} (${lvl.milestoneReward})"
                    >
                        <span class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${iconBoxStyle}">
                            <i data-lucide="gem" class="w-4 h-4"></i>
                        </span>
                        <span class="math-display text-xs sm:text-sm font-extrabold tracking-tight ${rewardStyle}">
                            ${lvl.milestoneReward}
                        </span>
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
            } else {
                const circleCls = isCompleted
                    ? "w-11 h-11 rounded-full node-dot-completed text-white font-mono text-sm font-bold flex items-center justify-center cursor-pointer hover:scale-110 transition-transform"
                    : isCurrent
                        ? "w-14 h-14 rounded-full node-dot-current text-teal-800 font-mono text-base font-black flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                        : "w-10 h-10 rounded-full node-dot-locked text-stone-400 font-mono text-xs font-bold flex items-center justify-center cursor-not-allowed";

                wrap.innerHTML = `
                    ${deadlineBadgeHtml}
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

        // Animació de càmera endavant per l'eix Z quan l'alumne puja de nivell (mantenint la posició si només torna al mapa)
        const desiredZ = clampCameraZ(activeLevelId - FOREGROUND_DZ);
        if (lastAnimatedLevelId === null) {
            cameraZ = desiredZ;
            targetCameraZ = desiredZ;
            projectAllNodes();
        } else if (activeLevelId !== lastAnimatedLevelId) {
            targetCameraZ = desiredZ;
            startCameraLoop();
        } else {
            // Mantenim cameraZ on estava l'usuari (sense reiniciar cap al nivell actual)
            projectAllNodes();
        }
        lastAnimatedLevelId = activeLevelId;

        // Finestra de benvinguda en 4 targetes la primera vegada (només es pot avançar amb 5s per targeta)
        if (welcomeModal && student?.student_key && (summary.completedLevels || 0) === 0) {
            const seenKey = `eq_welcome_seen_${student.student_key}`;
            if (!localStorage.getItem(seenKey) && welcomeModal.classList.contains("hidden")) {
                welcomeModal.classList.remove("hidden");
                renderWelcomeSlide(0);
            }
        }
    }

    if (btnWelcomeNext) {
        btnWelcomeNext.addEventListener("click", () => {
            if (btnWelcomeNext.disabled) return;
            if (welcomeStep + 1 < WELCOME_SLIDES.length) {
                renderWelcomeSlide(welcomeStep + 1);
            } else {
                stopWelcomeTimer();
                if (welcomeModal) welcomeModal.classList.add("hidden");
                if (currentStudent?.student_key) {
                    try {
                        localStorage.setItem(`eq_welcome_seen_${currentStudent.student_key}`, "1");
                    } catch {}
                }
            }
        });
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
