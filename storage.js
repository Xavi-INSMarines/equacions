// ============================================================================
// CAPA DE DADES · SUPABASE (TAULES NOVES) + RESPALD LOCAL (localStorage)
// ============================================================================

import { SUPABASE_CONFIG, STORAGE_KEYS, MODULES, normalizeStudentKey } from "./config.js?v=10";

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
        classGroup: student.class_group || student.classGroup || null,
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
                    const localExisting = getLocalStudentsMap()[key];
                    const merged = {
                        ...rows[0],
                        class_group: rows[0].class_group || localExisting?.class_group || null
                    };
                    saveLocalStudent(merged);
                    return merged;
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

export async function createStudentWithPin(rawName, pinCode, classGroup = null) {
    const cleanName = String(rawName || "").trim();
    const key = normalizeStudentKey(cleanName);
    const nowIso = new Date().toISOString();

    const studentRecord = {
        student_key: key,
        display_name: cleanName,
        pin_code: String(pinCode),
        class_group: classGroup || null,
        xp: 0,
        created_at: nowIso,
        last_seen_at: nowIso
    };

    saveLocalStudent(studentRecord);

    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}`;
            let res = await fetch(url, {
                method: "POST",
                headers: getHeaders({ Prefer: "return=representation" }),
                body: JSON.stringify(studentRecord)
            });
            // Si la columna class_group encara no s'ha migrat a Supabase, reintentem sense ella
            if (!res.ok && res.status === 400) {
                const { class_group: _omit, ...legacyRecord } = studentRecord;
                res = await fetch(url, {
                    method: "POST",
                    headers: getHeaders({ Prefer: "return=representation" }),
                    body: JSON.stringify(legacyRecord)
                });
            }
            if (res.ok) {
                cloudAvailable = true;
                const rows = await res.json();
                if (Array.isArray(rows) && rows[0]) {
                    const merged = { ...rows[0], class_group: rows[0].class_group || classGroup || null };
                    saveLocalStudent(merged);
                    return merged;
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

export async function updateStudentClassGroup(studentKey, classGroup) {
    const localMap = getLocalStudentsMap();
    if (localMap[studentKey]) {
        localMap[studentKey].class_group = classGroup;
        writeJSON(STORAGE_KEYS.students, localMap);
    }
    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?student_key=eq.${encodeURIComponent(studentKey)}`;
            await fetch(url, {
                method: "PATCH",
                headers: getHeaders({ Prefer: "return=minimal" }),
                body: JSON.stringify({ class_group: classGroup })
            });
        } catch {
            // Silenciós
        }
    }
}

// ----------------------------------------------------------------------------
// DATES LÍMIT PER CLASSE I NIVELL (eq_deadlines + localStorage)
// Format: { "3A": { "5": "2026-12-18T23:59:00.000Z" }, "3D": {}, "3E": {} }
// ----------------------------------------------------------------------------
export function getLocalDeadlines() {
    const raw = readJSON(STORAGE_KEYS.deadlines, {});
    return {
        "3A": raw["3A"] || {},
        "3D": raw["3D"] || {},
        "3E": raw["3E"] || {}
    };
}

export async function fetchDeadlines() {
    const merged = getLocalDeadlines();
    if (isSupabaseConfigured()) {
        try {
            const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.deadlines}?select=*`;
            const res = await fetch(url, { headers: getHeaders() });
            if (res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows)) {
                    const fresh = { "3A": {}, "3D": {}, "3E": {} };
                    rows.forEach(r => {
                        if (!fresh[r.class_group]) fresh[r.class_group] = {};
                        if (r.deadline_at) fresh[r.class_group][String(r.level_id)] = r.deadline_at;
                    });
                    writeJSON(STORAGE_KEYS.deadlines, fresh);
                    return fresh;
                }
            }
        } catch {
            // Respald local
        }
    }
    return merged;
}

export async function saveDeadline(classGroup, levelId, isoDeadlineOrNull) {
    const all = getLocalDeadlines();
    if (!all[classGroup]) all[classGroup] = {};

    if (isoDeadlineOrNull) {
        all[classGroup][String(levelId)] = isoDeadlineOrNull;
    } else {
        delete all[classGroup][String(levelId)];
    }
    writeJSON(STORAGE_KEYS.deadlines, all);

    if (isSupabaseConfigured()) {
        try {
            if (isoDeadlineOrNull) {
                const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.deadlines}?on_conflict=class_group,level_id`;
                await fetch(url, {
                    method: "POST",
                    headers: getHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }, true),
                    body: JSON.stringify({
                        class_group: classGroup,
                        level_id: Number(levelId),
                        deadline_at: isoDeadlineOrNull,
                        updated_at: new Date().toISOString()
                    })
                });
            } else {
                const url = `${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.deadlines}?class_group=eq.${encodeURIComponent(classGroup)}&level_id=eq.${Number(levelId)}`;
                await fetch(url, {
                    method: "DELETE",
                    headers: getHeaders({}, true)
                });
            }
        } catch {
            // Guardat localment
        }
    }

    return all;
}

/**
 * Retorna la data límit efectiva per a un nivell i classe:
 * Si el nivell no té data pròpia, hereta automàticament la del nivell superior més proper amb data fixada.
 */
export function getDeadlineForLevel(deadlinesMap, classGroup, levelId) {
    const info = getDeadlineInfoForLevel(deadlinesMap, classGroup, levelId);
    return info ? info.deadlineAt : null;
}

export function getDeadlineInfoForLevel(deadlinesMap, classGroup, levelId) {
    if (!deadlinesMap || !classGroup) return null;
    const clsMap = deadlinesMap[classGroup];
    if (!clsMap) return null;

    const targetId = Number(levelId);
    if (clsMap[String(targetId)]) {
        return { deadlineAt: clsMap[String(targetId)], sourceLevelId: targetId, inherited: false };
    }

    // Cerca el nivell superior més proper (k > targetId) amb data límit assignada
    const higherIds = Object.keys(clsMap)
        .map(Number)
        .filter(k => !Number.isNaN(k) && k > targetId && clsMap[String(k)])
        .sort((a, b) => a - b);

    if (higherIds.length > 0) {
        const srcId = higherIds[0];
        return { deadlineAt: clsMap[String(srcId)], sourceLevelId: srcId, inherited: true };
    }

    return null;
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
    let onTimeMilestones = 0;
    let lateMilestones = 0;
    let totalHits = 0;
    let totalAttempts = 0;
    let earnedPoints = 0;
    const milestoneDetails = [];

    for (const lvl of MODULES) {
        const p = progressMap[lvl.id];
        if (!p) continue;
        if (p.completed) {
            completedLevels++;
            if (lvl.isMilestone) {
                milestonesReached++;
                const maxPts = Number(lvl.milestoneRewardValue) || 0;
                const isLate = Boolean(p.is_late);
                const pts = (p.points_earned !== null && p.points_earned !== undefined && p.points_earned !== "")
                    ? Number(p.points_earned)
                    : (isLate ? maxPts * 0.5 : maxPts);
                earnedPoints += pts;
                if (isLate) lateMilestones++;
                else onTimeMilestones++;
                milestoneDetails.push({
                    id: lvl.id,
                    label: lvl.milestoneLabel,
                    maxPoints: maxPts,
                    earnedPoints: pts,
                    isLate,
                    completedAt: p.completed_at || p.updated_at || null
                });
            }
        }
        totalHits += Number(p.total_hits) || 0;
        totalAttempts += Number(p.total_questions) || 0;
    }

    const firstUnfinished = MODULES.find(l => !progressMap[l.id]?.completed);
    const currentLevelId = firstUnfinished ? firstUnfinished.id : MODULES[MODULES.length - 1].id;

    return {
        currentLevelId,
        completedLevels,
        milestonesReached,
        onTimeMilestones,
        lateMilestones,
        milestoneDetails,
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
                            const prevLocal = progressMap[row.module_id];
                            progressMap[row.module_id] = {
                                ...prevLocal,
                                ...row,
                                best_grade: Number(row.best_grade) || 0,
                                stars: Number(row.stars) || 0,
                                total_hits: Number(row.total_hits) || 0,
                                total_questions: Number(row.total_questions) || 0,
                                completed_at: row.completed_at || prevLocal.completed_at || null,
                                is_late: row.is_late !== undefined && row.is_late !== null ? Boolean(row.is_late) : Boolean(prevLocal.is_late),
                                points_earned: (row.points_earned !== undefined && row.points_earned !== null) ? Number(row.points_earned) : prevLocal.points_earned,
                                unlocked: Boolean(row.unlocked || prevLocal.unlocked)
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
export async function saveLevelCompletion(studentKey, displayName, level, { hits, attempts, classGroup = null }) {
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
    const nowIso = new Date().toISOString();

    // Comprovació de data límit per a la classe de l'alumne (només la primera vegada que supera el nivell)
    let completedAt = prev.completed_at || nowIso;
    let isLate = Boolean(prev.is_late);
    let pointsEarned = prev.points_earned;

    if (!wasAlreadyCompleted) {
        completedAt = nowIso;
        const deadlines = getLocalDeadlines();
        const effectiveClass = classGroup || getLocalStudentsMap()[studentKey]?.class_group || null;
        const deadlineIso = getDeadlineForLevel(deadlines, effectiveClass, level.id);
        isLate = Boolean(deadlineIso && new Date(nowIso).getTime() > new Date(deadlineIso).getTime());
        const baseReward = level.isMilestone ? (Number(level.milestoneRewardValue) || 0) : 0;
        pointsEarned = isLate ? Number((baseReward * 0.5).toFixed(3)) : baseReward;
    }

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
        completed_at: completedAt,
        is_late: isLate,
        points_earned: pointsEarned,
        updated_at: nowIso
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

            const progRes = await fetch(upsertUrl, {
                method: "POST",
                headers: getHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
                body: JSON.stringify(rowsToUpsert)
            });
            // Si les columnes noves (completed_at, is_late, points_earned) encara no existeixen a Supabase, reintentem sense elles
            if (!progRes.ok && progRes.status === 400) {
                const legacyRows = rowsToUpsert.map(({ completed_at, is_late, points_earned, ...rest }) => rest);
                await fetch(upsertUrl, {
                    method: "POST",
                    headers: getHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
                    body: JSON.stringify(legacyRows)
                });
            }
            await fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.attempts}`, {
                method: "POST",
                headers: getHeaders({ Prefer: "return=minimal" }),
                body: JSON.stringify(attemptRecord)
            });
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
                const localStudentsMap = getLocalStudentsMap();
                const remoteStudents = await resStudents.json();
                students = remoteStudents.map(s => ({
                    ...s,
                    class_group: s.class_group || localStudentsMap[s.student_key]?.class_group || null
                }));
                attempts = await resAttempts.json();
                const remoteProgress = await resProgress.json();
                progressRows = remoteProgress.map(p => {
                    const loc = allLocalProg[p.student_key]?.[p.module_id];
                    return {
                        ...p,
                        completed_at: p.completed_at || loc?.completed_at || null,
                        is_late: p.is_late !== undefined && p.is_late !== null ? Boolean(p.is_late) : Boolean(loc?.is_late),
                        points_earned: (p.points_earned !== undefined && p.points_earned !== null) ? Number(p.points_earned) : loc?.points_earned
                    };
                });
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

/**
 * Elimina completament un alumne i TOTES les seves dades (perfil, progrés, intents, presència i sessió local).
 */
export async function deleteStudentCompletely(studentKey) {
    if (!studentKey) return false;

    // 1. Neteja completa a localStorage
    const localStudents = getLocalStudentsMap();
    delete localStudents[studentKey];
    writeJSON(STORAGE_KEYS.students, localStudents);

    const localProg = readJSON(STORAGE_KEYS.progress, {});
    delete localProg[studentKey];
    writeJSON(STORAGE_KEYS.progress, localProg);

    const localAttempts = readJSON(STORAGE_KEYS.attempts, []);
    writeJSON(STORAGE_KEYS.attempts, localAttempts.filter(a => a.student_key !== studentKey));

    const localPresence = getLocalPresenceMap();
    delete localPresence[studentKey];
    writeJSON(STORAGE_KEYS.presence, localPresence);

    const recent = getRecentProfiles().filter(p => normalizeStudentKey(p.displayName) !== studentKey);
    writeJSON(STORAGE_KEYS.recentProfiles, recent);

    const active = getActiveStudentSession();
    if (active && (active.studentKey === studentKey || normalizeStudentKey(active.displayName) === studentKey)) {
        setActiveStudentSession(null);
    }
    try {
        localStorage.removeItem(`eq_welcome_seen_${studentKey}`);
    } catch {}

    // 2. Eliminació completa a Supabase (ON DELETE CASCADE + neteja explícita)
    if (isSupabaseConfigured() && teacherAccessToken) {
        try {
            const enc = encodeURIComponent(studentKey);
            const headers = getHeaders({ Prefer: "return=minimal" }, true);
            await Promise.all([
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.presence}?student_key=eq.${enc}`, { method: "DELETE", headers }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.attempts}?student_key=eq.${enc}`, { method: "DELETE", headers }),
                fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.progress}?student_key=eq.${enc}`, { method: "DELETE", headers })
            ]);
            await fetch(`${SUPABASE_CONFIG.url}/rest/v1/${SUPABASE_CONFIG.tables.students}?student_key=eq.${enc}`, {
                method: "DELETE",
                headers
            });
            return true;
        } catch {
            return false;
        }
    }
    return true;
}
