// ============================================================================
// CONTROLADOR PRINCIPAL · APP RESOLUCIÓ D'EQUACIONS
// ============================================================================

import {
    getActiveStudentSession,
    setActiveStudentSession,
    findStudentByName,
    fetchStudentProgress,
    fetchDeadlines
} from "./storage.js?v=14";
import { initAuth } from "./auth.js?v=14";
import { initMap } from "./map.js?v=15";
import { initLevelEngine } from "./levelEngine.js?v=14";
import { initTeacherView } from "./teacher.js?v=14";
import { createPresenceTracker } from "./presence.js?v=14";

// Pantalles principals
const appHeader = document.getElementById("app-header");
const stickyHudWrap = document.getElementById("sticky-hud-wrap");
const screenLogin = document.getElementById("screen-login");
const screenMap = document.getElementById("screen-map");
const screenModule = document.getElementById("screen-module");

// Header controls
const headerLogo = document.getElementById("header-logo");
const btnSwitchStudent = document.getElementById("btn-switch-student");

// Botó per tornar a la ruta des del nivell
const btnBackToMap = document.getElementById("btn-back-to-map");

// Toast container
const toastContainer = document.getElementById("toast-container");

let activeStudent = null;
let activeProgressMap = {};
let activeDeadlinesMap = { "3A": {}, "3D": {}, "3E": {} };
let currentScreenName = "login";
const presenceTracker = createPresenceTracker();

export function showToast(message, type = "info") {
    const toast = document.createElement("div");
    const styles = {
        success: "bg-teal-700 text-white shadow-teal-900/15",
        error: "bg-rose-600 text-white shadow-rose-900/15",
        info: "bg-zinc-900 text-white shadow-zinc-900/20"
    };
    const icons = {
        success: "check-circle-2",
        error: "alert-circle",
        info: "lock"
    };

    toast.className = `toast-item flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg text-xs sm:text-sm font-semibold ${styles[type] || styles.info}`;
    toast.innerHTML = `
        <i data-lucide="${icons[type] || "info"}" class="w-4 h-4 shrink-0"></i>
        <span>${message}</span>
    `;
    toastContainer.appendChild(toast);
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(6px)";
        toast.style.transition = "all 0.25s ease";
        setTimeout(() => toast.remove(), 260);
    }, 2800);
}

function setHeaderCollapsed(collapsed) {
    if (!appHeader) return;
    appHeader.classList.toggle("app-header-hidden", collapsed);
    if (stickyHudWrap) {
        stickyHudWrap.classList.toggle("header-collapsed", collapsed);
    }
}

function showScreen(name) {
    currentScreenName = name;
    screenLogin.classList.toggle("hidden", name !== "login");
    screenMap.classList.toggle("hidden", name !== "map");
    screenModule.classList.toggle("hidden", name !== "module");

    // Dins d'un nivell, ocultem la barra superior per donar màxim espai
    if (appHeader) {
        appHeader.classList.toggle("hidden", name === "module");
    }
    setHeaderCollapsed(false);

    const isLoggedIn = name !== "login" && Boolean(activeStudent);
    btnSwitchStudent.classList.toggle("hidden", !isLoggedIn);

    if (name === "map" && mapController && mapController.project) {
        requestAnimationFrame(() => mapController.project());
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Ocultació suau del header en fer scroll avall / reaparició en pujar
function initHeaderScrollBehavior() {
    let lastScrollY = window.scrollY || 0;
    let ticking = false;

    window.addEventListener("scroll", () => {
        if (currentScreenName !== "map" || ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const currentY = Math.max(0, window.scrollY || 0);
            const delta = currentY - lastScrollY;

            if (currentY <= 24) {
                setHeaderCollapsed(false);
            } else if (delta > 6 && currentY > 56) {
                setHeaderCollapsed(true);
            } else if (delta < -6) {
                setHeaderCollapsed(false);
            }

            lastScrollY = currentY;
            ticking = false;
        });
    }, { passive: true });
}

async function enterMapForStudent(student) {
    activeStudent = {
        student_key: student.student_key || student.studentKey,
        display_name: student.display_name || student.displayName,
        class_group: student.class_group || student.classGroup || null,
        xp: Number(student.xp) || 0
    };

    const [progMap, deadlinesMap] = await Promise.all([
        fetchStudentProgress(activeStudent.student_key),
        fetchDeadlines()
    ]);
    activeProgressMap = progMap;
    activeDeadlinesMap = deadlinesMap;
    mapController.render(activeStudent, activeProgressMap, activeDeadlinesMap);
    presenceTracker.start(activeStudent);
    presenceTracker.setContext("map", null);
    showScreen("map");
}

function openLevelScreen(level) {
    if (!activeStudent) return;
    levelEngine.startLevel(activeStudent, activeProgressMap, level);
    showScreen("module");
}

async function returnToMap() {
    if (!activeStudent) return;
    activeDeadlinesMap = await fetchDeadlines();
    mapController.render(activeStudent, activeProgressMap, activeDeadlinesMap);
    presenceTracker.setContext("map", null);
    showScreen("map");
}

const mapController = initMap({
    onEnterLevel: openLevelScreen,
    showToast
});

const levelEngine = initLevelEngine({
    onReturnToMap: returnToMap,
    onProgressUpdated: updatedMap => {
        activeProgressMap = updatedMap;
    },
    onGoalCompleted: ({ levelId, milestoneLabel, failedAttempts }) => {
        // Esdeveniment de qualificació de Meta (Nivells 5, 8, 11, 14 i 15)
        window.dispatchEvent(new CustomEvent("eq:goalCompleted", {
            detail: { levelId, milestoneLabel, failedAttempts }
        }));
    },
    onLevelContextChange: levelId => {
        presenceTracker.setContext("module", levelId);
    },
    showToast
});

const authController = initAuth({
    onLoginSuccess: enterMapForStudent,
    showToast
});

initTeacherView({
    showToast,
    onDeadlinesChanged: freshDeadlines => {
        activeDeadlinesMap = freshDeadlines;
        if (activeStudent && currentScreenName === "map") {
            mapController.render(activeStudent, activeProgressMap, activeDeadlinesMap);
        }
    }
});
initHeaderScrollBehavior();

// Navegació del Header i botons
btnSwitchStudent.addEventListener("click", () => {
    presenceTracker.stop();
    activeStudent = null;
    activeProgressMap = {};
    setActiveStudentSession(null);
    authController.clearInput();
    authController.refreshRecentProfiles();
    showScreen("login");
});

headerLogo.addEventListener("click", () => {
    if (activeStudent) returnToMap();
});

btnBackToMap.addEventListener("click", () => {
    if (activeStudent) returnToMap();
});

// Restaurar sessió activa si ja estava iniciada en aquest navegador
async function bootstrap() {
    if (window.lucide) window.lucide.createIcons();

    const saved = getActiveStudentSession();
    if (saved && saved.displayName) {
        const fresh = await findStudentByName(saved.displayName);
        await enterMapForStudent(fresh || saved);
    } else {
        showScreen("login");
    }
}

bootstrap();
