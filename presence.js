// ============================================================================
// MONITOR D'ACTIVITAT I PRESÈNCIA EN DIRECTE DE L'ALUMNE
// Optimitzat per Supabase Free: latit cada 25s només en primer pla + pausa en 2n pla
// ============================================================================

import { PRESENCE_CONFIG } from "./config.js?v=10";
import { upsertStudentPresence } from "./storage.js?v=14";

export function createPresenceTracker() {
    let activeStudent = null;
    let currentScreen = "map";
    let currentModuleId = null;
    let lastInteractionAt = Date.now();
    let heartbeatTimer = null;
    let listenersBound = false;

    function recordInteraction() {
        lastInteractionAt = Date.now();
    }

    function sendHeartbeat({ forceOffline = false, keepalive = false } = {}) {
        if (!activeStudent || !activeStudent.student_key) return;

        const visible = forceOffline ? false : document.visibilityState === "visible";
        const focused = forceOffline ? false : (visible && document.hasFocus());

        upsertStudentPresence(
            {
                student_key: activeStudent.student_key,
                display_name: activeStudent.display_name,
                current_screen: forceOffline ? "offline" : currentScreen,
                current_module_id: forceOffline ? null : currentModuleId,
                is_visible: visible,
                is_focused: focused,
                last_interaction_at: new Date(lastInteractionAt).toISOString()
            },
            { keepalive }
        );
    }

    function startInterval() {
        stopInterval();
        if (document.visibilityState !== "visible") return;
        heartbeatTimer = setInterval(() => {
            if (document.visibilityState === "visible") {
                sendHeartbeat();
            } else {
                stopInterval();
            }
        }, PRESENCE_CONFIG.heartbeatIntervalMs);
    }

    function stopInterval() {
        if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            heartbeatTimer = null;
        }
    }

    function onVisibilityChange() {
        if (document.visibilityState === "visible") {
            recordInteraction();
            sendHeartbeat();
            startInterval();
        } else {
            // 1 sol avís immediat de "segon pla" i pausem el latit per estalviar peticions
            stopInterval();
            sendHeartbeat({ keepalive: true });
        }
    }

    function onFocus() {
        if (document.visibilityState === "visible") {
            recordInteraction();
            sendHeartbeat();
        }
    }

    function onPageHide() {
        stopInterval();
        sendHeartbeat({ forceOffline: true, keepalive: true });
    }

    function bindListeners() {
        if (listenersBound) return;
        listenersBound = true;

        ["pointerdown", "keydown", "input", "touchstart", "click"].forEach(evt => {
            window.addEventListener(evt, recordInteraction, { passive: true });
        });
        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("focus", onFocus);
        window.addEventListener("pagehide", onPageHide);
    }

    function start(student) {
        activeStudent = {
            student_key: student.student_key || student.studentKey,
            display_name: student.display_name || student.displayName
        };
        lastInteractionAt = Date.now();
        bindListeners();
        sendHeartbeat();
        startInterval();
    }

    function setContext(screenName, moduleId = null) {
        currentScreen = screenName || "map";
        currentModuleId = moduleId;
        recordInteraction();
        sendHeartbeat();
    }

    function stop() {
        stopInterval();
        if (activeStudent) {
            sendHeartbeat({ forceOffline: true, keepalive: true });
        }
        activeStudent = null;
        currentScreen = "map";
        currentModuleId = null;
    }

    return { start, setContext, stop };
}
