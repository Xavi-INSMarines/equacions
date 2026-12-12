// ============================================================================
// CAPA DE DADES · SUPABASE (TAULES NOVES) + RESPALD LOCAL (localStorage)
// ============================================================================

import { SUPABASE_CONFIG, STORAGE_KEYS, MODULES, normalizeStudentKey } from "./config.js";

let teacherAccessToken = null;
let cloudAvailable = true;

export function isSupabaseConfigured() {
    return Boolean(
        SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.url.startsWith("http") &&
        SUPABASE_CONFIG.anonKey &&
        SUPABASE_CONFIG.anonKey.length > 20
    );
}

export function isCloudConnected() {
    return isSupabaseConfigured() && cloudAvailable;
}

function getHeaders(extra = {}, useTeacherToken = false) {
    const token = useTeacherToken && teacherAccessToken ? teacherAccessToken : SUPABASE_CONFIG.anonKey;
    return {
        apikey: SUPABASE_CONFIG.anonKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...extra
    };
}

// ----------------------------------------------------------------------------
// Helpers de localStorage
// ----------------------------------------------------------------------------
function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function writeJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Ignorar quota o mode privat estricte
    }
}

export function getRecentProfiles() {
    return readJSON(STORAGE_KEYS.recentProfiles, []);
}

export function addRecentProfile(displayName) {
    const clean = String(displayName || "").trim();
    if (!clean) return;
    const key = normalizeStudentKey(clean);
    const list = getRecentProfiles().filter(p => normalizeStudentKey(p.displayName) !== key);
    list.unshift({ displayName: clean, lastUsedAt: Date.now() });
    writeJSON(STORAGE_KEYS.recentProfiles, list.slice(0, 6));
}

export function getActiveStudentSession() {
    return readJSON(STORAGE_KEYS.activeStudent, null);
}

export function setActiveStudentSession(student) {
    if (!student) {
        try { localStorage.removeItem(STORAGE_KEYS.activeStudent); } catch {}
        return;
    }
    writeJSON(STORAGE_KEYS.activeStudent, {
        studentKey: student.student_key || student.studentKey,
        displayName: student.display_name || student.displayName,
        xp: Number(student.xp) || 0,
        loggedInAt: Date.now()
    });
}

// ----------------------------------------------------------------------------
// ALUMNES I PINS (eq_students)
// ----------------------------------------------------------------------------
function getLocalStudentsMap() {
    return readJSON(STORAGE_KEYS.students, {});
}

function saveLocalStudent(student) {
    const map = getLocalStudentsMap();
    map[student.student_key] = student;
    writeJSON(STORAGE_KEYS.students, map);
}

export async function findStudentByName(rawName) {
    const key = normalizeStudentKey(rawName);
    if (!key) return null;

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?student_key=eq.${encodeURIComponent(key)}&select=*`;
            const res = await fetch(url, { headers: getHeaders() });
            if (res.ok) {
                cloudAvailable = true;
                const rows = await res.json();
                if (Array.isArray(rows) && rows.length > 0) {
                    saveLocalStudent(rows[0]);
                    return rows[0];
                }
                return null;
            }
            if (res.status === 404 || res.status === 400) {
                cloudAvailable = false;
            }
        } catch {
            cloudAvailable = false;
        }
    }

    const localMap = getLocalStudentsMap();
    return localMap[key] || null;
}

export async function createStudentWithPin(rawName, pinCode) {
    const cleanName = String(rawName || "").trim();
    const key = normalizeStudentKey(cleanName);
    const nowIso = new Date().toISOString();

    const studentRecord = {
        student_key: key,
        display_name: cleanName,
        pin_code: String(pinCode),
        xp: 0,
        created_at: nowIso,
        last_seen_at: nowIso
    };

    saveLocalStudent(studentRecord);

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}`;
            const res = await fetch(url, {
                method: "POST",
                headers: getHeaders({ Prefer: "return=representation" }),
                body: JSON.stringify(studentRecord)
            });
            if (res.ok) {
                cloudAvailable = true;
                const rows = await res.json();
                if (Array.isArray(rows) && rows[0]) {
                    saveLocalStudent(rows[0]);
                    return rows[0];
                }
            } else {
                cloudAvailable = false;
            }
        } catch {
            cloudAvailable = false;
        }
    }

    return studentRecord;
}

export async function touchStudentLastSeen(studentKey) {
    const nowIso = new Date().toISOString();
    const localMap = getLocalStudentsMap();
    if (localMap[studentKey]) {
        localMap[studentKey].last_seen_at = nowIso;
        writeJSON(STORAGE_KEYS.students, localMap);
    }

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?student_key=eq.${encodeURIComponent(studentKey)}`;
            await fetch(url, {
                method: "PATCH",
                headers: getHeaders({ Prefer: "return=minimal" }),
                body: JSON.stringify({ last_seen_at: nowIso })
            });
        } catch {
            // Silenciós
        }
    }
}

// ----------------------------------------------------------------------------
// PROGRÉS DE NIVELLS (eq_module_progress, on module_id = level_id)
// ----------------------------------------------------------------------------
export function buildDefaultProgressMap() {
    const progress = {};
    for (const lvl of MODULES) {
        progress[lvl.id] = {
            module_id: lvl.id,
            unlocked: lvl.id === 1,
            completed: false,
            best_grade: 0,
            stars: 0,
            attempts_count: 0,
            total_hits: 0,
            total_questions: 0
        };
    }
    return progress;
}

function normalizeSequentialUnlocks(progressMap) {
    if (progressMap[1]) progressMap[1].unlocked = true;
    for (let i = 1; i < MODULES.length; i++) {
        const prev = progressMap[i];
        const curr = progressMap[i + 1];
        if (prev && prev.completed && curr) {
            curr.unlocked = true;
        }
    }
    return progressMap;
}

export function computeStudentSummary(progressMap) {
    let completedLevels = 0;
    let milestonesReached = 0;
    let totalHits = 0;
    let totalAttempts = 0;

    for (const lvl of MODULES) {
        const p = progressMap[lvl.id];
        if (!p) continue;
        if (p.completed) {
            completedLevels++;
            if (lvl.isMilestone) milestonesReached++;
        }
        totalHits += Number(p.total_hits) || 0;
        totalAttempts += Number(p.total_questions) || 0;
    }

    const firstUnfinished = MODULES.find(l => !progressMap[l.id]?.completed);
    const currentLevelId = firstUnfinished ? firstUnfinished.id : MODULES[MODULES.length - 1].id;
    const earnedPoints = milestonesReached * 0.25;

    return {
        currentLevelId,
        completedLevels,
        milestonesReached,
        totalHits,
        totalAttempts,
        earnedPoints
    };
}

export async function fetchStudentProgress(studentKey) {
    const progressMap = buildDefaultProgressMap();
    const allLocal = readJSON(STORAGE_KEYS.progress, {});
    const localStudentProg = allLocal[studentKey] || {};

    // Aplicar dades locals com a base
    Object.values(localStudentProg).forEach(row => {
        if (progressMap[row.module_id]) {
            progressMap[row.module_id] = {
                ...progressMap[row.module_id],
                ...row,
                total_hits: Number(row.total_hits) || 0,
                total_questions: Number(row.total_questions) || 0,
                unlocked: Boolean(row.unlocked || progressMap[row.module_id].unlocked)
            };
        }
    });

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.progress}?student_key=eq.${encodeURIComponent(studentKey)}&select=*`;
            const res = await fetch(url, { headers: getHeaders() });
            if (res.ok) {
                cloudAvailable = true;
                const rows = await res.json();
                if (Array.isArray(rows)) {
                    rows.forEach(row => {
                        if (progressMap[row.module_id]) {
                            progressMap[row.module_id] = {
                                ...progressMap[row.module_id],
                                ...row,
                                best_grade: Number(row.best_grade) || 0,
                                stars: Number(row.stars) || 0,
                                total_hits: Number(row.total_hits) || 0,
                                total_questions: Number(row.total_questions) || 0,
                                unlocked: Boolean(row.unlocked || progressMap[row.module_id].unlocked)
                            };
                        }
                    });
                }
            }
        } catch {
            cloudAvailable = false;
        }
    }

    normalizeSequentialUnlocks(progressMap);
    allLocal[studentKey] = progressMap;
    writeJSON(STORAGE_KEYS.progress, allLocal);
    return progressMap;
}

/**
 * Desa l'avenç d'un nivell (encerts, intents i desbloqueig del nivell següent)
 * tant en localStorage com a Supabase (eq_module_progress + eq_attempts).
 */
export async function saveLevelCompletion(studentKey, displayName, level, { hits, attempts }) {
    const allLocal = readJSON(STORAGE_KEYS.progress, {});
    const studentProg = allLocal[studentKey] || buildDefaultProgressMap();

    const prev = studentProg[level.id] || {
        module_id: level.id,
        unlocked: true,
        completed: false,
        best_grade: 0,
        stars: 0,
        attempts_count: 0,
        total_hits: 0,
        total_questions: 0
    };

    const wasAlreadyCompleted = Boolean(prev.completed);
    const runGrade = attempts > 0 ? Number(((hits / attempts) * 10).toFixed(2)) : 10;

    // Els nivells ja completats NO compten per al Rang (ni positivament ni negativament)
    const updatedRow = {
        student_key: studentKey,
        module_id: level.id,
        unlocked: true,
        completed: true,
        best_grade: wasAlreadyCompleted ? Number(prev.best_grade) || 0 : Math.max(Number(prev.best_grade) || 0, runGrade),
        stars: 0,
        attempts_count: (Number(prev.attempts_count) || 0) + 1,
        total_hits: wasAlreadyCompleted ? (Number(prev.total_hits) || 0) : (Number(prev.total_hits) || 0) + hits,
        total_questions: wasAlreadyCompleted ? (Number(prev.total_questions) || 0) : (Number(prev.total_questions) || 0) + attempts,
        updated_at: new Date().toISOString()
    };

    studentProg[level.id] = updatedRow;

    // Desbloquejar automàticament el següent nivell
    const nextId = level.id + 1;
    let nextRowToSync = null;
    if (studentProg[nextId] && !studentProg[nextId].unlocked) {
        studentProg[nextId] = {
            ...studentProg[nextId],
            student_key: studentKey,
            unlocked: true,
            updated_at: new Date().toISOString()
        };
        nextRowToSync = studentProg[nextId];
    }

    allLocal[studentKey] = studentProg;
    writeJSON(STORAGE_KEYS.progress, allLocal);

    // Registrar intent localment
    const attemptRecord = {
        student_key: studentKey,
        display_name: displayName,
        module_id: level.id,
        module_name: level.isMilestone ? `${level.title} · ${level.milestoneLabel}` : level.title,
        hits,
        total_questions: attempts,
        grade: runGrade,
        stars: 0,
        xp_earned: 0,
        created_at: new Date().toISOString()
    };

    const localAttempts = readJSON(STORAGE_KEYS.attempts, []);
    localAttempts.unshift(attemptRecord);
    writeJSON(STORAGE_KEYS.attempts, localAttempts.slice(0, 200));

    // Sincronitzar amb Supabase en segon pla
    if (isSupabaseConfigured()) {
        try {
            const upsertUrl = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.progress}?on_conflict=student_key,module_id`;
            const rowsToUpsert = [updatedRow];
            if (nextRowToSync) rowsToUpsert.push(nextRowToSync);

            await Promise.all([
                fetch(upsertUrl, {
                    method: "POST",
                    headers: getHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
                    body: JSON.stringify(rowsToUpsert)
                }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.attempts}`, {
                    method: "POST",
                    headers: getHeaders({ Prefer: "return=minimal" }),
                    body: JSON.stringify(attemptRecord)
                })
            ]);
        } catch {
            // El localStorage ja té les dades segures
        }
    }

    return normalizeSequentialUnlocks(studentProg);
}

// ----------------------------------------------------------------------------
// PRESÈNCIA I ACTIVITAT EN DIRECTE (eq_presence)
// ----------------------------------------------------------------------------
function getLocalPresenceMap() {
    return readJSON(STORAGE_KEYS.presence, {});
}

export async function upsertStudentPresence(payload, { keepalive = false } = {}) {
    if (!payload || !payload.student_key) return;

    const record = {
        student_key: payload.student_key,
        display_name: payload.display_name,
        current_screen: payload.current_screen || "map",
        current_module_id: payload.current_module_id ?? null,
        is_visible: Boolean(payload.is_visible),
        is_focused: Boolean(payload.is_focused),
        last_interaction_at: payload.last_interaction_at || new Date().toISOString(),
        last_heartbeat_at: new Date().toISOString()
    };

    const localMap = getLocalPresenceMap();
    localMap[record.student_key] = record;
    writeJSON(STORAGE_KEYS.presence, localMap);

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.presence}?on_conflict=student_key`;
            const res = await fetch(url, {
                method: "POST",
                keepalive,
                headers: getHeaders({
                    Prefer: "resolution=merge-duplicates,return=minimal"
                }),
                body: JSON.stringify(record)
            });
            if (res.ok) {
                cloudAvailable = true;
            }
        } catch {
            // Silenciós: el localStorage ja té el registre
        }
    }
}

export async function fetchLivePresenceRows() {
    let presenceRows = Object.values(getLocalPresenceMap());

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.presence}?select=*&order=last_heartbeat_at.desc`;
            const res = await fetch(url, { headers: getHeaders({}, true) });
            if (res.ok) {
                cloudAvailable = true;
                presenceRows = await res.json();
            }
        } catch {
            // Mantenim fallback local
        }
    }

    return presenceRows;
}

// ----------------------------------------------------------------------------
// VISTA DOCENT (AUTENTICACIÓ I CONSULTA GLOBAL)
// ----------------------------------------------------------------------------
export function hasTeacherSession() {
    return Boolean(teacherAccessToken);
}

export async function signInTeacherSupabase(email, password) {
    if (!isSupabaseConfigured()) return false;
    try {
        const res = await fetch(`${SUPABASE_CONFIG.url}/auth/v1/token?grant_type=password`, {
            method: "POST",
            headers: {
                apikey: SUPABASE_CONFIG.anonKey,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: email.trim(), password })
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data && data.access_token) {
            teacherAccessToken = data.access_token;
            return true;
        }
        return false;
    } catch {
        return false;
    }
}

export async function fetchTeacherDashboardData() {
    let students = Object.values(getLocalStudentsMap());
    let attempts = readJSON(STORAGE_KEYS.attempts, []);
    let progressRows = [];
    let presenceRows = Object.values(getLocalPresenceMap());

    const allLocalProg = readJSON(STORAGE_KEYS.progress, {});
    Object.entries(allLocalProg).forEach(([studentKey, modMap]) => {
        Object.values(modMap).forEach(p => {
            progressRows.push({ student_key: studentKey, ...p });
        });
    });

    if (isSupabaseConfigured()) {
        try {
            const [resStudents, resAttempts, resProgress, resPresence] = await Promise.all([
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?select=*&order=last_seen_at.desc`, {
                    headers: getHeaders({}, true)
                }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.attempts}?select=*&order=created_at.desc`, {
                    headers: getHeaders({}, true)
                }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.progress}?select=*`, {
                    headers: getHeaders({}, true)
                }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.presence}?select=*&order=last_heartbeat_at.desc`, {
                    headers: getHeaders({}, true)
                })
            ]);

            if (resStudents.ok && resAttempts.ok && resProgress.ok) {
                cloudAvailable = true;
                students = await resStudents.json();
                attempts = await resAttempts.json();
                progressRows = await resProgress.json();
                if (resPresence.ok) {
                    presenceRows = await resPresence.json();
                }
            } else {
                cloudAvailable = false;
            }
        } catch {
            cloudAvailable = false;
        }
    }

    return { students, attempts, progressRows, presenceRows, cloudAvailable };
}

export async function resetStudentPin(studentKey) {
    const localMap = getLocalStudentsMap();
    delete localMap[studentKey];
    writeJSON(STORAGE_KEYS.students, localMap);

    if (isSupabaseConfigured() && teacherAccessToken) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?student_key=eq.${encodeURIComponent(studentKey)}`;
            await fetch(url, {
                method: "DELETE",
                headers: getHeaders({ Prefer: "return=minimal" }, true)
            });
            return true;
        } catch {
            return false;
        }
    }
    return true;
}
