// ============================================================================
// CONFIGURACIÓ GLOBAL · APP RESOLUCIÓ D'EQUACIONS
// ============================================================================

export const SUPABASE_CONFIG = {
    url: "https://plgdcuwkhvtsawnudcdp.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsZ2RjdXdraHZ0c2F3bnVkY2RwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzMjcxNjMsImV4cCI6MjExMTkwMzE2M30.l8hLvu1Vx8ltpY6DpwKRu_OkvZSoIDADRSTzqW2DKwQ",
    tables: {
        students: "eq_students",
        progress: "eq_module_progress",
        attempts: "eq_attempts",
        presence: "eq_presence"
    }
};

export const STORAGE_KEYS = {
    students: "eq_app_students_v1",
    progress: "eq_app_progress_v1",
    attempts: "eq_app_attempts_v1",
    presence: "eq_app_presence_v1",
    recentProfiles: "eq_app_recent_profiles_v1",
    activeStudent: "eq_app_active_student_v1"
};

export const PRESENCE_CONFIG = {
    heartbeatIntervalMs: 25000,      // Latit cada 25s mentre la pestanya està visible
    offlineThresholdMs: 70000,       // > 70s sense latit visible = Desconnectat
    backgroundMaxMs: 300000,         // Fins a 5 min en 2n pla abans de marcar Desconnectat
    inactiveThresholdMs: 60000       // > 60s sense clic/teclat = Obert però inactiu
};

/**
 * Definició de la ruta de mòduls del mapa.
 * Ara mateix només el Mòdul 1 està desbloquejat (`defaultUnlocked: true`).
 * El contingut i el temari específic de cada mòdul s'afegirà més endavant.
 */
export const MODULES = [
    {
        id: 1,
        code: "M1",
        zone: "Zona 1",
        title: "Mòdul 1",
        subtitle: "Primer repte · Disponible ara",
        description: "Aquest és el punt de partida de la teva ruta d'equacions. Completa aquest mòdul per començar a acumular estrelles i experiència.",
        icon: "compass",
        accent: "indigo",
        defaultUnlocked: true,
        // Posició relativa al camí sinuós (left | center-left | center | center-right | right)
        lane: "center-left"
    },
    {
        id: 2,
        code: "M2",
        zone: "Zona 1",
        title: "Mòdul 2",
        subtitle: "Bloquejat",
        description: "Aquest mòdul es desbloquejarà properament.",
        icon: "lock",
        accent: "slate",
        defaultUnlocked: false,
        lane: "center-right"
    },
    {
        id: 3,
        code: "M3",
        zone: "Zona 2",
        title: "Mòdul 3",
        subtitle: "Bloquejat",
        description: "Aquest mòdul es desbloquejarà properament.",
        icon: "lock",
        accent: "slate",
        defaultUnlocked: false,
        lane: "left"
    },
    {
        id: 4,
        code: "M4",
        zone: "Zona 2",
        title: "Mòdul 4",
        subtitle: "Bloquejat",
        description: "Aquest mòdul es desbloquejarà properament.",
        icon: "lock",
        accent: "slate",
        defaultUnlocked: false,
        lane: "center-right"
    },
    {
        id: 5,
        code: "M5",
        zone: "Zona 3",
        title: "Mòdul 5",
        subtitle: "Bloquejat",
        description: "Aquest mòdul es desbloquejarà properament.",
        icon: "lock",
        accent: "slate",
        defaultUnlocked: false,
        lane: "center-left"
    },
    {
        id: 6,
        code: "M6",
        zone: "Zona Final",
        title: "Mòdul 6",
        subtitle: "Bloquejat",
        description: "Repte final de la ruta d'equacions.",
        icon: "trophy",
        accent: "slate",
        defaultUnlocked: false,
        lane: "center"
    }
];

export function normalizeStudentKey(name) {
    return String(name || "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ");
}

export function getInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
}
