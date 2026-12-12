// ============================================================================
// COL·LECCIÓ DE 32 AVATARS 3D ESTIL VIDEOJOC (2 FULLS 4x4)
// ============================================================================

const AVATAR_STORAGE_KEY = "eq_app_student_avatars_v2";

export const AVATAR_CATALOG = [
    // FULL 1 (avatars_sheet.jpg)
    { id: "fox",        label: "Guineu",       sheet: 1, col: 0, row: 0 },
    { id: "owl",        label: "Mussol",       sheet: 1, col: 1, row: 0 },
    { id: "shark",      label: "Tauró",        sheet: 1, col: 2, row: 0 },
    { id: "panda",      label: "Panda",        sheet: 1, col: 3, row: 0 },
    { id: "robot",      label: "Cyberbot",     sheet: 1, col: 0, row: 1 },
    { id: "trex",       label: "T-Rex",        sheet: 1, col: 1, row: 1 },
    { id: "raptor",     label: "Raptor",       sheet: 1, col: 2, row: 1 },
    { id: "astro",      label: "Astronauta",   sheet: 1, col: 3, row: 1 },
    { id: "monster",    label: "Monstre",      sheet: 1, col: 0, row: 2 },
    { id: "alien",      label: "Alienígena",   sheet: 1, col: 1, row: 2 },
    { id: "dragon",     label: "Drac",         sheet: 1, col: 2, row: 2 },
    { id: "cube",       label: "Prisma",       sheet: 1, col: 3, row: 2 },
    { id: "soccer",     label: "Futbol",       sheet: 1, col: 0, row: 3 },
    { id: "basket",     label: "Bàsquet",      sheet: 1, col: 1, row: 3 },
    { id: "cat",        label: "Gat",          sheet: 1, col: 2, row: 3 },
    { id: "pyramid",    label: "Piràmide",     sheet: 1, col: 3, row: 3 },

    // FULL 2 (avatars_sheet_2.jpg)
    { id: "athlete_f",  label: "Esportista",   sheet: 2, col: 0, row: 0 },
    { id: "gamer_f",    label: "Gamer",        sheet: 2, col: 1, row: 0 },
    { id: "cyber_f",    label: "Ciberheroïna", sheet: 2, col: 2, row: 0 },
    { id: "mage_f",     label: "Maga",         sheet: 2, col: 3, row: 0 },
    { id: "phoenix",    label: "Fènix",        sheet: 2, col: 0, row: 1 },
    { id: "unicorn",    label: "Unicorn",      sheet: 2, col: 1, row: 1 },
    { id: "wolf",       label: "Llop Àrtic",   sheet: 2, col: 2, row: 1 },
    { id: "redpanda",   label: "Panda Roig",   sheet: 2, col: 3, row: 1 },
    { id: "rabbit",     label: "Conill",       sheet: 2, col: 0, row: 2 },
    { id: "frog",       label: "Granota",      sheet: 2, col: 1, row: 2 },
    { id: "dolphin",    label: "Dofí",         sheet: 2, col: 2, row: 2 },
    { id: "butterfly",  label: "Papallona",    sheet: 2, col: 3, row: 2 },
    { id: "android_f",  label: "Androide",     sheet: 2, col: 0, row: 3 },
    { id: "saturn",     label: "Planeta",      sheet: 2, col: 1, row: 3 },
    { id: "nova",       label: "Estrella",     sheet: 2, col: 2, row: 3 },
    { id: "bball_bot",  label: "Bàsquet-Bot",  sheet: 2, col: 3, row: 3 }
];

function readAvatarMap() {
    try {
        return JSON.parse(localStorage.getItem(AVATAR_STORAGE_KEY) || "{}");
    } catch {
        return {};
    }
}

function writeAvatarMap(map) {
    try {
        localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(map));
    } catch {}
}

export function getStudentAvatarId(studentKey) {
    const map = readAvatarMap();
    if (studentKey && map[studentKey] && AVATAR_CATALOG.some(a => a.id === map[studentKey])) {
        return map[studentKey];
    }
    let hash = 0;
    const str = String(studentKey || "default");
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return AVATAR_CATALOG[hash % AVATAR_CATALOG.length].id;
}

export function setStudentAvatarId(studentKey, avatarId) {
    if (!studentKey) return;
    const map = readAvatarMap();
    map[studentKey] = avatarId;
    writeAvatarMap(map);
}

export function getAvatarById(avatarId) {
    return AVATAR_CATALOG.find(a => a.id === avatarId) || AVATAR_CATALOG[0];
}

export function renderAvatarHtml(avatarId) {
    const av = getAvatarById(avatarId);
    const posX = (av.col * 100 / 3).toFixed(4);
    const posY = (av.row * 100 / 3).toFixed(4);
    const sheetCls = av.sheet === 2 ? "avatar-sprite avatar-sprite-2" : "avatar-sprite";
    return `<div class="${sheetCls}" style="background-position: ${posX}% ${posY}%;" role="img" aria-label="${av.label}"></div>`;
}
