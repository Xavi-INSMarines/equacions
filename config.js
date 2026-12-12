// ============================================================================
// CONFIGURACIÓ GLOBAL · APP RESOLUCIÓ D'EQUACIONS (NIVELLS I METES)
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

// Experiència bloquejada fins completar una sèrie de Metes
export const XP_UNLOCK_MILESTONES = 3;

// Metes de nota cada 5 nivells (Nivell 5 = Meta 1 · +0,25 p)
export const MILESTONE_EVERY = 5;
export const TOTAL_VISIBLE_LEVELS = 20;

export const LEVELS = Array.from({ length: TOTAL_VISIBLE_LEVELS }, (_, idx) => {
    const id = idx + 1;
    const isMilestone = id % MILESTONE_EVERY === 0;
    const milestoneIndex = isMilestone ? id / MILESTONE_EVERY : null;

    let type = "numeric-solve";
    let questionsCount = 1;

    if (id === 1) {
        type = "select-equations";
        questionsCount = 3;
    } else if (id === 2) {
        type = "select-single-equals";
        questionsCount = 3;
    } else if (id === 3) {
        type = "classify-type";
        questionsCount = 3;
    } else if (id === 4) {
        type = "unknown-value";
        questionsCount = 3;
    } else if (id === 5) {
        type = "mastery-meta-1";
        questionsCount = 7; // Bloc 1, Bloc 2, Bloc 3 (A, B, C), Bloc 4, Bloc 5
    }

    return {
        id,
        title: `Nivell ${id}`,
        type,
        isMilestone,
        milestoneIndex,
        milestoneRewardValue: isMilestone ? 0.25 : 0,
        milestoneReward: isMilestone ? "+0,25 p" : null,
        milestoneRewardPlain: isMilestone ? "0,25 p" : null,
        milestoneLabel: isMilestone ? `Meta ${milestoneIndex}` : null,
        questionsCount,
        implemented: id <= 5
    };
});

export const MODULES = LEVELS;

/**
 * Rangs d'Eficiència (S, A, B, C, D) segons el percentatge d'encerts/intents.
 */
export function getEfficiencyStats(hits = 0, attempts = 0) {
    const h = Number(hits) || 0;
    const a = Number(attempts) || 0;

    if (a <= 0) {
        return {
            rank: "—",
            percent: null,
            display: "—",
            tier: "Sense rang",
            shortTier: "—",
            badgeClass: "bg-stone-100 text-stone-500 border-stone-200",
            rankBoxClass: "bg-stone-100 text-stone-500 border-stone-200",
            textClass: "text-stone-500"
        };
    }

    const percent = Math.min(100, Math.round((h / a) * 100));

    if (percent >= 95) {
        return {
            rank: "S",
            percent,
            display: `${percent}%`,
            tier: "Rang S",
            shortTier: "S",
            badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
            rankBoxClass: "bg-amber-500 text-white border-amber-500",
            textClass: "text-amber-700"
        };
    }
    if (percent >= 85) {
        return {
            rank: "A",
            percent,
            display: `${percent}%`,
            tier: "Rang A",
            shortTier: "A",
            badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
            rankBoxClass: "bg-teal-700 text-white border-teal-700",
            textClass: "text-teal-700"
        };
    }
    if (percent >= 72) {
        return {
            rank: "B",
            percent,
            display: `${percent}%`,
            tier: "Rang B",
            shortTier: "B",
            badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
            rankBoxClass: "bg-sky-600 text-white border-sky-600",
            textClass: "text-sky-700"
        };
    }
    if (percent >= 55) {
        return {
            rank: "C",
            percent,
            display: `${percent}%`,
            tier: "Rang C",
            shortTier: "C",
            badgeClass: "bg-stone-100 text-stone-700 border-stone-300",
            rankBoxClass: "bg-stone-600 text-white border-stone-600",
            textClass: "text-stone-700"
        };
    }
    return {
        rank: "D",
        percent,
        display: `${percent}%`,
        tier: "Rang D",
        shortTier: "D",
        badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
        rankBoxClass: "bg-rose-600 text-white border-rose-600",
        textClass: "text-rose-700"
    };
}

export function getNextMilestoneInfo(currentLevelId) {
    const nextMilestone = LEVELS.find(l => l.isMilestone && l.id >= currentLevelId);
    if (!nextMilestone) {
        return {
            milestone: null,
            remaining: 0,
            segmentStart: Math.max(1, currentLevelId - MILESTONE_EVERY + 1),
            segmentEnd: currentLevelId
        };
    }
    const segmentStart = nextMilestone.id - MILESTONE_EVERY + 1;
    return {
        milestone: nextMilestone,
        remaining: Math.max(0, nextMilestone.id - currentLevelId),
        segmentStart,
        segmentEnd: nextMilestone.id
    };
}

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
