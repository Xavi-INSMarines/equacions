// ============================================================================
// CONTROLADOR PRINCIPAL · APP RESOLUCIÓ D'EQUACIONS
// ============================================================================

import { getInitials } from "./config.js";
import {
    getActiveStudentSession,
    setActiveStudentSession,
    findStudentByName,
    fetchStudentProgress
} from "./storage.js";
import { initAuth } from "./auth.js";
import { initMap } from "./map.js";
import { initTeacherView } from "./teacher.js";
import { createPresenceTracker } from "./presence.js";

// Pantalles principals
const screenLogin = document.getElementById("screen-login");
const screenMap = document.getElementById("screen-map");
const screenModule = document.getElementById("screen-module");

// Header HUD
const headerLogo = document.getElementById("header-logo");
const headerStudentPill = document.getElementById("header-student-pill");
const headerAvatar = document.getElementById("header-student-avatar");
const headerStudentName = document.getElementById("header-student-name");
const headerStarsBadge = document.getElementById("header-stars-badge");
const btnSwitchStudent = document.getElementById("btn-switch-student");

// Pantalla del Mòdul (esquelet llest per afegir exercicis)
const moduleWorkspaceCode = document.getElementById("module-workspace-code");
const moduleWorkspaceTitle = document.getElementById("module-workspace-title");
const moduleWorkspaceZone = document.getElementById("module-workspace-zone");
const btnBackToMap = document.getElementById("btn-back-to-map");

// Toast container
const toastContainer = document.getElementById("toast-container");

let activeStudent = null;
let activeProgressMap = {};
const presenceTracker = createPresenceTracker();

export function showToast(message, type = "info") {
    const toast = document.createElement("div");
    const styles = {
        success: "bg-emerald-600 text-white shadow-emerald-200/70",
        error: "bg-rose-600 text-white shadow-rose-200/70",
        info: "bg-slate-900 text-white shadow-slate-300/60"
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

function showScreen(name) {
    screenLogin.classList.toggle("hidden", name !== "login");
    screenMap.classList.toggle("hidden", name !== "map");
    screenModule.classList.toggle("hidden", name !== "module");

    const isLoggedIn = name !== "login" && Boolean(activeStudent);
    headerStudentPill.classList.toggle("hidden", !isLoggedIn);
    btnSwitchStudent.classList.toggle("hidden", !isLoggedIn);

    if (name === "map") {
        setTimeout(() => mapController.redrawPaths(), 50);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateHeaderHud() {
    if (!activeStudent) return;
    const name = activeStudent.display_name || activeStudent.displayName || "Alumne/a";
    headerAvatar.textContent = getInitials(name);
    headerStudentName.textContent = name;

    const totalStars = Object.values(activeProgressMap).reduce((sum, p) => sum + (Number(p.stars) || 0), 0);
    headerStarsBadge.textContent = `${totalStars} ★`;
}

async function enterMapForStudent(student) {
    activeStudent = {
        student_key: student.student_key || student.studentKey,
        display_name: student.display_name || student.displayName,
        xp: Number(student.xp) || 0
    };

    activeProgressMap = await fetchStudentProgress(activeStudent.student_key);
    updateHeaderHud();
    mapController.render(activeStudent, activeProgressMap);
    presenceTracker.start(activeStudent);
    presenceTracker.setContext("map", null);
    showScreen("map");
}

function openModuleWorkspace(mod) {
    moduleWorkspaceCode.textContent = mod.code;
    moduleWorkspaceTitle.textContent = mod.title;
    moduleWorkspaceZone.textContent = mod.zone;
    presenceTracker.setContext("module", mod.id);
    showScreen("module");
    if (window.lucide) window.lucide.createIcons();
}

const mapController = initMap({
    onEnterModule: openModuleWorkspace,
    showToast
});

const authController = initAuth({
    onLoginSuccess: enterMapForStudent,
    showToast
});

initTeacherView({ showToast });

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
    if (activeStudent) {
        presenceTracker.setContext("map", null);
        showScreen("map");
    }
});

btnBackToMap.addEventListener("click", () => {
    if (activeStudent) {
        presenceTracker.setContext("map", null);
        showScreen("map");
    }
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
