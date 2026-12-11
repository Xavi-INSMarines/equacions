// ============================================================================
// AUTENTICACIÓ D'ALUMNES · ACCÉS A L'AULA I PIN DE 4 DÍGITS
// ============================================================================

import { getInitials } from "./config.js";
import {
    findStudentByName,
    createStudentWithPin,
    touchStudentLastSeen,
    getRecentProfiles,
    addRecentProfile,
    setActiveStudentSession
} from "./storage.js";

export function initAuth({ onLoginSuccess, showToast }) {
    const loginForm = document.getElementById("login-form");
    const studentNameInput = document.getElementById("student-name");
    const nameError = document.getElementById("name-error");
    const btnLoginSubmit = document.getElementById("btn-login-submit");
    const btnLoginSubmitText = document.getElementById("btn-login-submit-text");

    const recentSection = document.getElementById("saved-profiles-section");
    const recentList = document.getElementById("saved-profiles-list");

    // Modal de PIN
    const pinModal = document.getElementById("modal-student-pin");
    const pinForm = document.getElementById("student-pin-form");
    const pinInput = document.getElementById("student-pin-input");
    const pinTitle = document.getElementById("student-pin-title");
    const pinUsername = document.getElementById("student-pin-username");
    const pinDesc = document.getElementById("student-pin-desc");
    const pinError = document.getElementById("student-pin-error");
    const pinErrorText = document.getElementById("student-pin-error-text");
    const btnClosePin = document.getElementById("btn-close-student-pin");
    const btnCancelPin = document.getElementById("btn-cancel-student-pin");
    const btnSubmitPin = document.getElementById("btn-submit-student-pin");

    let pendingAuthState = null; // { mode: 'create' | 'verify', rawName, existingStudent }

    function renderRecentProfiles() {
        const profiles = getRecentProfiles();
        if (!profiles.length) {
            recentSection.classList.add("hidden");
            return;
        }
        recentSection.classList.remove("hidden");
        recentList.innerHTML = "";

        profiles.forEach(p => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-left transition-all group";
            btn.innerHTML = `
                <div class="w-8 h-8 rounded-lg bg-white border border-slate-200 group-hover:border-indigo-200 group-hover:text-indigo-600 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                    ${escapeHtml(getInitials(p.displayName))}
                </div>
                <span class="text-sm font-semibold text-slate-700 group-hover:text-indigo-700 truncate">${escapeHtml(p.displayName)}</span>
            `;
            btn.addEventListener("click", () => {
                studentNameInput.value = p.displayName;
                nameError.classList.add("hidden");
                startLoginFlow(p.displayName);
            });
            recentList.appendChild(btn);
        });
    }

    function openPinModal(mode, rawName, existingStudent = null) {
        pendingAuthState = { mode, rawName, existingStudent };
        pinInput.value = "";
        pinError.classList.add("hidden");
        pinUsername.textContent = existingStudent ? existingStudent.display_name : rawName;

        if (mode === "create") {
            pinTitle.textContent = "Crea el teu PIN";
            pinDesc.textContent = "És el teu primer accés! Tria un PIN de 4 números que recordis per protegir el teu progrés.";
            btnSubmitPin.textContent = "Crear i entrar";
        } else {
            pinTitle.textContent = "Introdueix el teu PIN";
            pinDesc.textContent = "Aquest usuari ja existeix. Escriu el teu PIN de 4 números per carregar la teva ruta.";
            btnSubmitPin.textContent = "Entrar";
        }

        pinModal.classList.remove("hidden");
        setTimeout(() => pinInput.focus(), 60);
        if (window.lucide) window.lucide.createIcons();
    }

    function closePinModal() {
        pinModal.classList.add("hidden");
        pendingAuthState = null;
        pinInput.value = "";
        pinError.classList.add("hidden");
    }

    async function startLoginFlow(rawName) {
        const cleanName = String(rawName || "").trim();
        if (cleanName.length < 2) {
            nameError.classList.remove("hidden");
            studentNameInput.focus();
            return;
        }
        nameError.classList.add("hidden");

        btnLoginSubmit.disabled = true;
        btnLoginSubmitText.textContent = "Comprovant usuari...";

        try {
            const existing = await findStudentByName(cleanName);
            if (existing) {
                openPinModal("verify", cleanName, existing);
            } else {
                openPinModal("create", cleanName, null);
            }
        } finally {
            btnLoginSubmit.disabled = false;
            btnLoginSubmitText.textContent = "Continuar";
        }
    }

    loginForm.addEventListener("submit", e => {
        e.preventDefault();
        startLoginFlow(studentNameInput.value);
    });

    pinInput.addEventListener("input", () => {
        pinInput.value = pinInput.value.replace(/\D/g, "").slice(0, 4);
        pinError.classList.add("hidden");
    });

    pinForm.addEventListener("submit", async e => {
        e.preventDefault();
        if (!pendingAuthState) return;

        const pin = pinInput.value.trim();
        if (!/^\d{4}$/.test(pin)) {
            pinErrorText.textContent = "El PIN ha de tenir exactament 4 números.";
            pinError.classList.remove("hidden");
            return;
        }

        btnSubmitPin.disabled = true;

        try {
            if (pendingAuthState.mode === "verify") {
                const student = pendingAuthState.existingStudent;
                if (String(student.pin_code) !== pin) {
                    pinErrorText.textContent = "PIN incorrecte. Torna-ho a provar o demana ajuda al docent.";
                    pinError.classList.remove("hidden");
                    pinInput.classList.remove("shake");
                    void pinInput.offsetWidth;
                    pinInput.classList.add("shake");
                    pinInput.select();
                    return;
                }
                await touchStudentLastSeen(student.student_key);
                completeLogin(student);
            } else {
                const newStudent = await createStudentWithPin(pendingAuthState.rawName, pin);
                showToast(`Benvingut/da, ${newStudent.display_name}! PIN creat correctament.`, "success");
                completeLogin(newStudent);
            }
        } finally {
            btnSubmitPin.disabled = false;
        }
    });

    function completeLogin(student) {
        addRecentProfile(student.display_name);
        setActiveStudentSession(student);
        closePinModal();
        renderRecentProfiles();
        onLoginSuccess(student);
    }

    btnClosePin.addEventListener("click", closePinModal);
    btnCancelPin.addEventListener("click", closePinModal);
    pinModal.addEventListener("click", e => {
        if (e.target === pinModal) closePinModal();
    });

    renderRecentProfiles();

    return {
        refreshRecentProfiles: renderRecentProfiles,
        clearInput: () => {
            studentNameInput.value = "";
            nameError.classList.add("hidden");
        }
    };
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}
