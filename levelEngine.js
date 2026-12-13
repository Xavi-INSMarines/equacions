// ============================================================================
// MOTOR CONTINU DE NIVELLS · KATEX, NIVELLS 1-5 (META 1), ESCUT (S) I 2a OPORT. (A)
// ============================================================================

import {
    LEVELS,
    XP_UNLOCK_MILESTONES,
    getEfficiencyStats,
    getNextMilestoneInfo,
    getMilestoneBlockIndex
} from "./config.js?v=10";
import { computeStudentSummary, saveLevelCompletion } from "./storage.js?v=14";
import { generateLinearTask, mountLinearUI } from "./linearLevels.js?v=10";
import { generateWrittenTask, mountWrittenUI } from "./writtenLevels.js?v=10";

const PERKS_STORAGE_KEY = "eq_app_rank_perks_v1";

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function renderTex(tex, displayMode = false) {
    if (window.katex && typeof window.katex.renderToString === "function") {
        return window.katex.renderToString(String(tex), {
            throwOnError: false,
            displayMode,
            strict: false
        });
    }
    return `<span class="math-display">${String(tex)}</span>`;
}

// ----------------------------------------------------------------------------
// AVANTATGES PER RANG (1 ÚS ENTRE META I META)
// ----------------------------------------------------------------------------
function getPerkKey(studentKey, levelId, perkType) {
    const metaBlock = getMilestoneBlockIndex(levelId);
    return `${studentKey}::block_${metaBlock}::${perkType}`;
}

function isPerkUsed(studentKey, levelId, perkType) {
    try {
        const map = JSON.parse(localStorage.getItem(PERKS_STORAGE_KEY) || "{}");
        return Boolean(map[getPerkKey(studentKey, levelId, perkType)]);
    } catch {
        return false;
    }
}

function markPerkUsed(studentKey, levelId, perkType) {
    try {
        const map = JSON.parse(localStorage.getItem(PERKS_STORAGE_KEY) || "{}");
        map[getPerkKey(studentKey, levelId, perkType)] = true;
        localStorage.setItem(PERKS_STORAGE_KEY, JSON.stringify(map));
    } catch {}
}

// ----------------------------------------------------------------------------
// GENERADORS D'ACTIVITATS (NIVELLS 1 A 5)
// ----------------------------------------------------------------------------

// Nivell 1 i Bloc 1 de Nivell 5: Identifica les equacions
function generateIdentifyEquationsBlock() {
    const vars = ["x", "y", "a", "n"];
    const v1 = pick(vars);
    const v2 = pick(vars.filter(v => v !== v1));

    const eq1 = `${randInt(2, 7)}${v1} + ${randInt(2, 9)} = ${randInt(10, 25)}`;
    const eq2 = `${v2} - ${randInt(2, 9)} = ${randInt(3, 15)}`;
    const eq3 = pick([
        `x^2 - ${randInt(2, 6)}x = ${randInt(2, 5)}x + ${randInt(1, 9)}`,
        `${randInt(2, 6)}x = ${randInt(8, 24)}`,
        `${randInt(2, 5)}x + ${randInt(1, 7)} = ${randInt(2, 4)}x - ${randInt(1, 8)}`
    ]);

    const non1 = `${randInt(2, 8)}${pick(vars)} ${pick(["+", "-"])} ${randInt(2, 11)}`;
    const nA = randInt(2, 9), nB = randInt(2, 9);
    const non2 = `${nA} + ${nB} = ${nA + nB}`;
    const non3 = `${pick(["x", "y", "2x"])} ${pick([">", "<", "\\ge", "\\le"])} ${randInt(2, 12)}`;

    return {
        mode: "select",
        instruction: "Selecciona totes les expressions que siguin equacions.",
        items: shuffle([
            { tex: eq1, isCorrect: true },
            { tex: eq2, isCorrect: true },
            { tex: eq3, isCorrect: true },
            { tex: non1, isCorrect: false },
            { tex: non2, isCorrect: false },
            { tex: non3, isCorrect: false }
        ]),
        explanation: "Una equació és una igualtat amb signe «=» que conté almenys una incògnita. Sense «=» és una expressió algebraica, amb «>» o «<» és una inequació, i sense lletres és una igualtat numèrica."
    };
}

// Nivell 2: Seleccionar equacions ben escrites (exactament 1 «=» I almenys una incògnita)
function generateLevel2Block() {
    const vars = ["x", "y", "a", "m"];
    const valid1 = `${randInt(2, 7)}${pick(vars)} + ${randInt(2, 9)} = ${randInt(10, 24)}`;
    const valid2 = `${randInt(2, 6)}x = ${randInt(6, 20)}`;
    const valid3 = `${pick(vars)} - ${randInt(2, 8)} = ${randInt(3, 14)}`;

    const bad1 = `x + ${randInt(1, 5)} = ${randInt(4, 9)} = ${randInt(10, 15)}`;
    const bad2 = pick([
        `x = ${randInt(2, 6)} = x + ${randInt(1, 4)}`,
        `${randInt(2, 7)}x + ${randInt(3, 9)}`
    ]);
    const nA = randInt(2, 9), nB = randInt(2, 9);
    const bad3 = `${nA} + ${nB} = ${nA + nB}`;

    return {
        mode: "select",
        instruction: "Selecciona totes les expressions que siguin equacions ben escrites.",
        items: shuffle([
            { tex: valid1, isCorrect: true },
            { tex: valid2, isCorrect: true },
            { tex: valid3, isCorrect: true },
            { tex: bad1, isCorrect: false },
            { tex: bad2, isCorrect: false },
            { tex: bad3, isCorrect: false }
        ]),
        explanation: "Per ser una equació ben escrita ha de tenir exactament un únic signe igual (=) i almenys una incògnita. Si té dos o més «=», no en té cap, o només conté nombres (com 3 + 4 = 7), no és una equació."
    };
}

// Nivell 5 · Bloc 2: Exactament un signe igual (=)
function generateSingleEqualsBlock() {
    const vars = ["x", "y", "a", "m"];
    const valid1 = `${randInt(2, 7)}${pick(vars)} + ${randInt(2, 9)} = ${randInt(10, 24)}`;
    const valid2 = `${randInt(2, 6)}x = ${randInt(6, 20)}`;
    const valid3 = `${pick(vars)} - ${randInt(2, 8)} = ${randInt(3, 14)}`;
    const nA = randInt(2, 8), nB = randInt(2, 8);
    const valid4 = `${nA} + ${nB} = ${nA + nB}`;

    const bad1 = `x + ${randInt(1, 5)} = ${randInt(4, 9)} = ${randInt(10, 15)}`;
    const bad2 = `x = ${randInt(2, 6)} = x + ${randInt(1, 4)}`;

    return {
        mode: "select",
        instruction: "Selecciona totes les expressions que tinguin exactament un signe igual (=).",
        items: shuffle([
            { tex: valid1, isCorrect: true },
            { tex: valid2, isCorrect: true },
            { tex: valid3, isCorrect: true },
            { tex: valid4, isCorrect: true },
            { tex: bad1, isCorrect: false },
            { tex: bad2, isCorrect: false }
        ]),
        explanation: "Una equació ha de contenir exactament un únic signe igual (=) que separa els dos membres de la igualtat; mai no se n'han d'encadenar dos o més."
    };
}

// Nivell 3: Classificar 1r grau, 2n grau o Racional
function generateLevel3Block() {
    const g1a = `${randInt(2, 7)}x + ${randInt(2, 9)} = ${randInt(10, 25)}`;
    const g1b = `${randInt(2, 6)}x - ${randInt(2, 10)} = ${randInt(7, 14)}x`;
    const g2a = `x^2 - ${randInt(2, 16)} = 0`;
    const g2b = `x^2 + ${randInt(2, 7)}x - ${randInt(3, 12)} = 0`;
    const rat1 = `\\frac{${randInt(2, 8)}}{x} = ${randInt(2, 9)}`;
    const rat2 = `\\frac{${randInt(2, 7)}}{x + ${randInt(1, 5)}} = ${randInt(2, 6)}`;

    return {
        mode: "classify",
        instruction: "Classifica cada equació segons si és de 1r grau, 2n grau o racional.",
        options: [
            { id: "1r", label: "1r grau" },
            { id: "2n", label: "2n grau" },
            { id: "racional", label: "Racional" }
        ],
        items: shuffle([
            { tex: g1a, category: "1r" },
            { tex: g1b, category: "1r" },
            { tex: g2a, category: "2n" },
            { tex: g2b, category: "2n" },
            { tex: rat1, category: "racional" },
            { tex: rat2, category: "racional" }
        ]),
        explanation: "1r grau: l'exponent màxim de la incògnita és 1. 2n grau: l'exponent màxim és 2 (x²). Racional: la incògnita apareix al denominador d'una fracció."
    };
}

// Nivell 4 (i Bloc 3A/3B/3C de Nivell 5): La incògnita i el seu valor
function generateUnknownValueBlock(partIndex) {
    if (partIndex === 0) {
        const alg1 = `${randInt(2, 7)}x + ${randInt(2, 9)}`;
        const alg2 = `${randInt(2, 6)}a^2 - ${randInt(2, 5)}a`;
        const alg3 = `${randInt(2, 6)}x^2 + ${randInt(2, 5)}x - ${randInt(1, 7)}`;
        const eq1 = `${randInt(2, 5)}x + ${randInt(3, 9)} = ${randInt(12, 25)}`;
        const eq2 = `y - ${randInt(2, 8)} = ${randInt(4, 14)}`;
        const eq3 = `${randInt(2, 6)}z = ${randInt(12, 30)}`;

        return {
            mode: "classify",
            instruction: "Observa cada expressió i indica si la lletra pot prendre qualsevol nombre o si necessita un valor específic.",
            options: [
                { id: "any", label: "Qualsevol nombre" },
                { id: "specific", label: "Un valor específic" }
            ],
            items: shuffle([
                { tex: alg1, category: "any" },
                { tex: alg2, category: "any" },
                { tex: alg3, category: "any" },
                { tex: eq1, category: "specific" },
                { tex: eq2, category: "specific" },
                { tex: eq3, category: "specific" }
            ]),
            explanation: "En una expressió algebraica (sense signe «=»), la lletra pot substituir-se per qualsevol nombre. En una equació, la incògnita ha de prendre un valor específic que faci vertadera la igualtat."
        };
    }

    if (partIndex === 1) {
        function makeSubItem(wantTrue, kind) {
            if (kind === 0) {
                const x = randInt(2, 9), a = randInt(2, 8), b = x + a;
                const proposed = wantTrue ? x : x + pick([-2, -1, 1, 2]);
                return { tex: `x + ${a} = ${b}`, suffixTex: `\\text{si } x = ${proposed}`, isCorrect: wantTrue };
            }
            if (kind === 1) {
                const a = randInt(2, 5), x = randInt(2, 8), b = a * x;
                const v = pick(["x", "a"]);
                const proposed = wantTrue ? x : x + pick([-2, -1, 1, 2]);
                return { tex: `${a}${v} = ${b}`, suffixTex: `\\text{si } ${v} = ${proposed}`, isCorrect: wantTrue };
            }
            const y = randInt(5, 13), a = randInt(2, 6), b = y - a;
            const v = pick(["y", "x"]);
            const proposed = wantTrue ? y : y + pick([-2, -1, 1, 2]);
            return { tex: `${v} - ${a} = ${b}`, suffixTex: `\\text{si } ${v} = ${proposed}`, isCorrect: wantTrue };
        }

        return {
            mode: "select",
            instruction: "Observa cada equació i el valor proposat per a la incògnita. Selecciona aquelles en què la igualtat sigui vertadera.",
            items: shuffle([
                makeSubItem(true, 0),
                makeSubItem(true, 1),
                makeSubItem(true, 2),
                makeSubItem(false, 0),
                makeSubItem(false, 1),
                makeSubItem(false, 2)
            ]),
            explanation: "Substitueix la incògnita pel valor proposat i calcula els dos costats de la igualtat. Només és vertadera si tots dos membres donen exactament el mateix resultat."
        };
    }

    function makeChoiceEq(kind) {
        let tex, ans;
        if (kind === 0) {
            ans = randInt(3, 10);
            const a = randInt(2, 8);
            tex = `x + ${a} = ${ans + a}`;
        } else if (kind === 1) {
            ans = randInt(3, 9);
            const a = randInt(2, 5);
            tex = `${a}x = ${a * ans}`;
        } else if (kind === 2) {
            ans = randInt(5, 12);
            const a = randInt(2, 6);
            tex = `y - ${a} = ${ans - a}`;
        } else {
            ans = randInt(2, 7);
            const a = randInt(2, 4), b = randInt(1, 7);
            tex = `${a}a + ${b} = ${a * ans + b}`;
        }
        const offset = randInt(0, 3);
        const start = Math.max(1, ans - offset);
        const choices = [start, start + 1, start + 2, start + 3];
        if (!choices.includes(ans)) choices[3] = ans;
        return {
            tex,
            category: String(ans),
            itemOptions: choices.map(n => ({ id: String(n), label: String(n) }))
        };
    }

    return {
        mode: "classify",
        instruction: "Resol mentalment cada equació i selecciona el valor de la incògnita que fa vertadera la igualtat.",
        items: [makeChoiceEq(0), makeChoiceEq(1), makeChoiceEq(2), makeChoiceEq(3)],
        explanation: "Pensa quin nombre, en substituir la incògnita, fa que el membre esquerre i el membre dret donin el mateix resultat."
    };
}

// Nivell 5 · Blocs 4 i 5: Analitza els dos membres per colors (dificultat progressiva i variants estructurals)
function generateAnalyzerBlock(isAdvanced, lastTemplateId = "") {
    const basicTemplates = [
        () => {
            const a = randInt(2, 6), b = randInt(2, 9), c = randInt(10, 22);
            return {
                templateId: "b_1var_lin",
                leftTex: `${a}x + ${b}`,
                rightTex: `${c}`,
                leftPoly: "yes", leftDeg: "1",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "1r",
                explanation: `El membre esquerre (${a}x + ${b}) és un polinomi de grau 1 i el dret (${c}) és un nombre constant (polinomi de grau 0). L'equació és de 1r grau.`
            };
        },
        () => {
            const a = randInt(2, 5), c = randInt(6, 18);
            return {
                templateId: "b_1var_quad",
                leftTex: `x^2 + ${a}x`,
                rightTex: `${c}`,
                leftPoly: "yes", leftDeg: "2",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "2n",
                explanation: `El membre esquerre (x² + ${a}x) és un polinomi de grau 2 i el dret (${c}) és un polinomi de grau 0. En simplificar, l'exponent màxim continua sent 2 (equació de 2n grau).`
            };
        },
        () => {
            const a = randInt(2, 5), b = randInt(2, 6), c = randInt(8, 20);
            return {
                templateId: "b_2var_lin",
                leftTex: `${a}x + ${b}y`,
                rightTex: `${c}`,
                leftPoly: "yes", leftDeg: "1",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "1r",
                explanation: `Tot i tenir dues incògnites (x i y), cap no té exponent superior a 1. El membre esquerre és un polinomi de grau 1, el dret de grau 0, i l'equació és de 1r grau.`
            };
        },
        () => {
            const n = randInt(2, 6), b = randInt(2, 7), c = randInt(4, 12);
            return {
                templateId: "b_rat_simple",
                leftTex: `\\frac{${n}}{x} + ${b}`,
                rightTex: `${c}`,
                leftPoly: "no", leftDeg: "no",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "racional",
                explanation: `Com que la x apareix al denominador d'una fracció, el membre esquerre NO és un polinomi. Per tant, l'equació completa és racional.`
            };
        },
        () => {
            const c = pick([9, 16, 25, 36]);
            return {
                templateId: "b_2var_quad",
                leftTex: `x^2 + y^2`,
                rightTex: `${c}`,
                leftPoly: "yes", leftDeg: "2",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "2n",
                explanation: `El membre esquerre (x² + y²) és un polinomi de grau 2 i el dret (${c}) és un polinomi de grau 0. L'equació és de 2n grau.`
            };
        },
        () => {
            const a = randInt(2, 5), b = randInt(2, 7), c = randInt(5, 14);
            return {
                templateId: "b_frac_num_poly",
                leftTex: `\\frac{1}{${a}}x + ${b}`,
                rightTex: `${c}`,
                leftPoly: "yes", leftDeg: "1",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "1r",
                explanation: `Atenció: encara que hi hagi una fracció numèrica (1/${a}), la incògnita NO és al denominador. Per tant, el membre esquerre SÍ que és un polinomi de grau 1 i l'equació és de 1r grau.`
            };
        }
    ];

    const advancedTemplates = [
        () => {
            const a = randInt(2, 5), b = randInt(2, 6), c = randInt(2, 9);
            return {
                templateId: "a_2sides_quad_2var",
                leftTex: `x^2 + ${a}x`,
                rightTex: `${b}y + ${c}`,
                leftPoly: "yes", leftDeg: "2",
                rightPoly: "yes", rightDeg: "1",
                globalClass: "2n",
                explanation: `El membre esquerre és un polinomi de grau 2 i el dret de grau 1. En passar-ho tot a un costat, el terme x² no es cancel·la, així que l'equació és de 2n grau.`
            };
        },
        () => {
            const a = randInt(2, 6), b = randInt(1, 5), c = randInt(2, 8);
            return {
                templateId: "a_rat_binom",
                leftTex: `\\frac{${a}}{x - ${b}}`,
                rightTex: `${c}`,
                leftPoly: "no", leftDeg: "no",
                rightPoly: "yes", rightDeg: "0",
                globalClass: "racional",
                explanation: `El membre esquerre té la incògnita al denominador (x − ${b}), per tant NO és un polinomi i l'equació és racional.`
            };
        },
        () => {
            // Simplificació: x^2 es cancel·la als dos costats! (grau 2 i grau 2 -> equació de 1r grau)
            const a = randInt(2, 6), c = randInt(3, 12);
            return {
                templateId: "a_cancel_quad",
                leftTex: `x^2 + ${a}x`,
                rightTex: `x^2 + ${c}`,
                leftPoly: "yes", leftDeg: "2",
                rightPoly: "yes", rightDeg: "2",
                globalClass: "1r",
                explanation: `Tots dos membres són polinomis de grau 2, però atenció: en passar x² a un costat es cancel·la (x² − x² = 0) i queda ${a}x = ${c}. Per tant, l'equació és de 1r grau!`
            };
        },
        () => {
            const a = randInt(2, 5), b = randInt(2, 8), c = randInt(2, 4), d = randInt(3, 10);
            return {
                templateId: "a_2sides_lin",
                leftTex: `${a}x + ${b}`,
                rightTex: `${c}y + ${d}`,
                leftPoly: "yes", leftDeg: "1",
                rightPoly: "yes", rightDeg: "1",
                globalClass: "1r",
                explanation: `Tots dos membres són polinomis de grau 1 (amb x i y). L'equació completa és de 1r grau.`
            };
        },
        () => {
            const a = randInt(2, 4), b = randInt(2, 8), c = randInt(2, 6);
            return {
                templateId: "a_quad_2var_right",
                leftTex: `${a}x^2 - ${b}`,
                rightTex: `${c}x + y`,
                leftPoly: "yes", leftDeg: "2",
                rightPoly: "yes", rightDeg: "1",
                globalClass: "2n",
                explanation: `El membre esquerre té grau 2 i el dret té grau 1. L'exponent màxim en simplificar és 2, així que és una equació de 2n grau.`
            };
        },
        () => {
            const a = randInt(2, 5), b = randInt(1, 5), c = randInt(2, 6);
            return {
                templateId: "a_rat_right",
                leftTex: `${a}x + ${b}`,
                rightTex: `\\frac{${c}}{x}`,
                leftPoly: "yes", leftDeg: "1",
                rightPoly: "no", rightDeg: "no",
                globalClass: "racional",
                explanation: `El membre esquerre és un polinomi de grau 1, però el membre dret té la x al denominador (no és un polinomi). Per tant, l'equació és racional.`
            };
        }
    ];

    const pool = isAdvanced ? advancedTemplates : basicTemplates;
    const candidates = pool.filter(fn => fn().templateId !== lastTemplateId);
    const chosen = pick(candidates.length ? candidates : pool)();

    return {
        mode: "analyzer",
        instruction: isAdvanced
            ? "Analitza els dos membres de l'equació, indica si són polinomis i el seu grau, i classifica l'equació completa."
            : "Observa l'equació i analitza cada costat per separat. Després classifica l'equació completa.",
        ...chosen
    };
}

function generateQuestionForLevel(level, stepIndex, lastTemplateId = "") {
    if (level.type === "select-equations") return generateIdentifyEquationsBlock();
    if (level.type === "select-single-equals") return generateLevel2Block();
    if (level.type === "classify-type") return generateLevel3Block();
    if (level.type === "unknown-value") return generateUnknownValueBlock(stepIndex);

    // Nivell 5 (Meta 1 · Domini de les Equacions): 5 blocs (3 dividit en A, B i C)
    if (level.type === "mastery-meta-1") {
        if (stepIndex === 0) return generateIdentifyEquationsBlock();
        if (stepIndex === 1) return generateLevel2Block();
        if (stepIndex === 2) return generateUnknownValueBlock(0);
        if (stepIndex === 3) return generateUnknownValueBlock(1);
        if (stepIndex === 4) return generateUnknownValueBlock(2);
        if (stepIndex === 5) return generateAnalyzerBlock(false, lastTemplateId);
        return generateAnalyzerBlock(true, lastTemplateId);
    }

    return generateIdentifyEquationsBlock();
}

function getBlockLabel(level, stepIndex, totalCount = null) {
    const total = totalCount || level.questionsCount;
    if (total > 1) {
        return `${stepIndex + 1}/${total}`;
    }
    return "";
}

// ----------------------------------------------------------------------------
// MOTOR PRINCIPAL DEL NIVELL
// ----------------------------------------------------------------------------
export function initLevelEngine({ onReturnToMap, onProgressUpdated, onGoalCompleted, onLevelContextChange, showToast }) {
    const elLevelBadge = document.getElementById("level-current-badge");
    const elQuestionCounter = document.getElementById("level-question-counter");
    const elHorizontalTrack = document.getElementById("level-horizontal-timeline");
    const elLevelEfficiency = document.getElementById("level-efficiency-pill");
    const elLevelXp = document.getElementById("level-xp-pill");

    const elInstruction = document.getElementById("level-question-instruction");
    const btnSecondChance = document.getElementById("btn-level-second-chance");
    const badgeShield = document.getElementById("level-shield-badge");

    // Contenidor A: Targetes
    const cardsContainer = document.getElementById("level-cards-container");
    const cardsGrid = document.getElementById("level-cards-grid");
    const btnCardsCheck = document.getElementById("btn-cards-check");

    // Contenidor B: Numèric
    const numericContainer = document.getElementById("level-numeric-container");

    // Contenidor C: Analitzador de dos membres (Nivell 5 · Blocs 4 i 5)
    const analyzerContainer = document.getElementById("level-analyzer-container");
    const analyzerEqDisplay = document.getElementById("analyzer-equation-display");
    const analyzerLeftPoly = document.getElementById("analyzer-left-poly");
    const analyzerLeftDeg = document.getElementById("analyzer-left-deg");
    const analyzerRightPoly = document.getElementById("analyzer-right-poly");
    const analyzerRightDeg = document.getElementById("analyzer-right-deg");
    const analyzerGlobalClass = document.getElementById("analyzer-global-class");
    const btnAnalyzerCheck = document.getElementById("btn-analyzer-check");

    // Contenidor D: Components interactius (Nivells 6 al 15)
    const interactiveContainer = document.getElementById("level-interactive-container");

    // Feedback
    const feedbackBox = document.getElementById("level-feedback-box");
    const feedbackTitle = document.getElementById("level-feedback-title");
    const feedbackBody = document.getElementById("level-feedback-body");
    const btnFeedbackAction = document.getElementById("btn-level-feedback-action");
    const btnFeedbackActionLabel = document.getElementById("btn-level-feedback-action-label");

    // Modal Meta assolida
    const milestoneModal = document.getElementById("modal-milestone-reached");
    const milestoneModalTitle = document.getElementById("milestone-modal-title");
    const milestoneModalReward = document.getElementById("milestone-modal-reward");
    const milestoneModalEff = document.getElementById("milestone-modal-eff");
    const btnMilestoneMap = document.getElementById("btn-milestone-to-map");
    const btnMilestoneContinue = document.getElementById("btn-milestone-continue");

    let student = null;
    let progressMap = {};
    let currentLevel = null;
    let currentQuestion = null;
    let questionIndex = 0;
    let requiredQuestionsCount = 1;
    let levelHits = 0;
    let levelAttempts = 0;
    let isReplayMode = false;
    let awaitingAction = null;

    let selectedIndices = new Set();
    let classifiedMap = {};
    let analyzerState = { leftPoly: null, leftDeg: null, rightPoly: null, rightDeg: null, globalClass: null };

    function getCurrentRankInfo() {
        const summary = computeStudentSummary(progressMap);
        const liveHits = summary.totalHits + (isReplayMode ? 0 : levelHits);
        const liveAttempts = summary.totalAttempts + (isReplayMode ? 0 : levelAttempts);
        const eff = getEfficiencyStats(liveHits, liveAttempts);
        return { summary, eff, rankUnlocked: summary.milestonesReached >= 1 };
    }

    function renderHorizontalTimeline(levelId) {
        const { segmentStart, segmentEnd } = getNextMilestoneInfo(levelId);
        elHorizontalTrack.innerHTML = `<div class="h-timeline-line"></div>`;

        for (let id = segmentStart; id <= segmentEnd; id++) {
            const lvl = LEVELS.find(l => l.id === id);
            if (!lvl) continue;
            const isDone = Boolean(progressMap[id]?.completed);
            const isCurr = id === levelId;

            const node = document.createElement("div");
            node.className = "relative z-10 flex flex-col items-center";

            if (lvl.isMilestone) {
                const circleCls = isDone
                    ? "w-7 h-7 bg-teal-700 border-teal-700 text-white"
                    : isCurr
                        ? "w-7 h-7 bg-zinc-900 border-zinc-900 text-amber-300 ring-4 ring-stone-200"
                        : "w-7 h-7 bg-white border-stone-300 text-stone-400";
                node.innerHTML = `
                    <div class="rounded-full border-2 flex items-center justify-center ${circleCls}" title="${lvl.milestoneLabel} (${lvl.milestoneRewardPlain})">
                        <i data-lucide="${isDone ? "check" : "gem"}" class="w-3.5 h-3.5"></i>
                    </div>
                `;
            } else {
                const dotCls = isDone
                    ? "w-3 h-3 bg-teal-700 border-teal-700"
                    : isCurr
                        ? "w-3.5 h-3.5 bg-white border-[3px] border-teal-700 ring-4 ring-teal-50"
                        : "w-2.5 h-2.5 bg-white border-2 border-stone-300";
                node.innerHTML = `<div class="rounded-full border ${dotCls}" title="Nivell ${id}"></div>`;
            }

            elHorizontalTrack.appendChild(node);
        }
    }

    function renderHeaderStats() {
        const { summary, eff, rankUnlocked } = getCurrentRankInfo();

        if (rankUnlocked) {
            elLevelEfficiency.classList.remove("hidden");
            elLevelEfficiency.className = `inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border ${eff.badgeClass}`;
            elLevelEfficiency.innerHTML = `
                <span class="text-[10px] uppercase tracking-wider opacity-70">Rang</span>
                <span class="math-display font-extrabold">${eff.rank}</span>
            `;
        } else {
            elLevelEfficiency.classList.add("hidden");
        }

        const xpUnlocked = summary.milestonesReached >= XP_UNLOCK_MILESTONES;
        if (xpUnlocked) {
            elLevelXp.classList.remove("hidden");
            elLevelXp.className = "inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border bg-teal-50 text-teal-800 border-teal-200";
            elLevelXp.innerHTML = `<i data-lucide="zap" class="w-3 h-3"></i><span>${Number(student?.xp || 0)} XP</span>`;
        } else {
            elLevelXp.classList.add("hidden");
        }

        // Avantatges per Rang S (Escut) i Rang A (Segona oportunitat): sempre visibles dins dels nivells (en gris si ja s'han usat)
        const isRankS = rankUnlocked && eff.rank === "S";
        const isRankA = rankUnlocked && eff.rank === "A";
        const shieldUsed = isPerkUsed(student.student_key, currentLevel.id, "shield");
        const secondChanceUsed = isPerkUsed(student.student_key, currentLevel.id, "second_chance");

        if (badgeShield) {
            const shieldTip = document.getElementById("level-shield-tooltip");
            if (isRankS) {
                badgeShield.classList.remove("hidden");
                if (shieldUsed) {
                    badgeShield.className = "group relative inline-flex items-center gap-1 text-[11px] font-bold text-stone-400 bg-stone-100 border border-stone-200 px-2.5 py-1 rounded-full cursor-help";
                    badgeShield.title = "Escut utilitzat en aquest bloc. Es recarregarà a la següent Meta.";
                    if (shieldTip) shieldTip.textContent = "Escut utilitzat en aquest bloc. Es recarregarà a la següent Meta.";
                } else {
                    badgeShield.className = "group relative inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full cursor-help";
                    badgeShield.title = "Escut (Rang S): et protegeix automàticament d'un error entre Meta i Meta.";
                    if (shieldTip) shieldTip.textContent = "Escut (Rang S): et protegeix automàticament d'un error entre Meta i Meta.";
                }
            } else {
                badgeShield.classList.add("hidden");
            }
        }

        if (btnSecondChance) {
            const scTip = document.getElementById("level-second-chance-tooltip");
            if (isRankA) {
                btnSecondChance.classList.remove("hidden");
                const disabled = secondChanceUsed || Boolean(awaitingAction) || isReplayMode;
                btnSecondChance.disabled = disabled;
                if (secondChanceUsed) {
                    btnSecondChance.className = "group relative inline-flex items-center gap-1 text-[11px] font-bold text-stone-400 bg-stone-100 border border-stone-200 px-2.5 py-1 rounded-full cursor-not-allowed";
                    btnSecondChance.title = "Segona oportunitat utilitzada en aquest bloc. Es recarregarà a la següent Meta.";
                    if (scTip) scTip.textContent = "Segona oportunitat utilitzada en aquest bloc. Es recarregarà a la següent Meta.";
                } else {
                    btnSecondChance.className = "group relative inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-full transition-colors cursor-pointer disabled:opacity-60";
                    btnSecondChance.title = "Segona oportunitat (Rang A): clica per canviar aquesta pregunta per una altra variant (1 cop entre Meta i Meta).";
                    if (scTip) scTip.textContent = "Segona oportunitat (Rang A): clica per canviar aquesta pregunta per una altra variant (1 cop entre Meta i Meta).";
                }
            } else {
                btnSecondChance.classList.add("hidden");
            }
        }
    }

    function renderSelectCards(locked = false) {
        cardsGrid.className = "grid grid-cols-1 sm:grid-cols-2 gap-3";
        cardsGrid.innerHTML = "";

        currentQuestion.items.forEach((item, idx) => {
            const isSelected = selectedIndices.has(idx);
            const card = document.createElement("button");
            card.type = "button";
            card.disabled = locked;

            let stateClass = isSelected
                ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20 text-zinc-900 shadow-sm"
                : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70 text-zinc-800";

            let statusIcon = isSelected
                ? `<span class="w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3 h-3 stroke-[3]"></i></span>`
                : `<span class="w-5 h-5 rounded-full border-2 border-stone-300 shrink-0"></span>`;

            if (locked) {
                const userWasRight = isSelected === item.isCorrect;
                if (userWasRight && item.isCorrect) {
                    stateClass = "border-teal-600 bg-teal-50 text-teal-950";
                    statusIcon = `<span class="w-5 h-5 rounded-full bg-teal-700 text-white flex items-center justify-center shrink-0"><i data-lucide="check" class="w-3 h-3 stroke-[3]"></i></span>`;
                } else if (!userWasRight) {
                    stateClass = "border-rose-400 bg-rose-50 text-rose-950";
                    statusIcon = `<span class="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0"><i data-lucide="x" class="w-3 h-3 stroke-[3]"></i></span>`;
                } else {
                    stateClass = "border-stone-200 bg-stone-50/60 text-stone-400";
                    statusIcon = `<span class="w-5 h-5 rounded-full border border-stone-200 shrink-0"></span>`;
                }
            }

            const renderedMath = item.suffixTex
                ? `<div class="flex flex-col gap-0.5">
                        <span class="text-base sm:text-lg">${renderTex(item.tex)}</span>
                        <span class="text-xs text-stone-500">${renderTex(item.suffixTex)}</span>
                   </div>`
                : `<span class="text-base sm:text-lg">${renderTex(item.tex)}</span>`;

            card.className = `flex items-center justify-between gap-3 px-4 py-4 rounded-2xl border-2 transition-all text-left ${locked ? "cursor-default" : "cursor-pointer active:scale-[0.99]"} ${stateClass}`;
            card.innerHTML = `${renderedMath}${statusIcon}`;

            if (!locked) {
                card.addEventListener("click", () => {
                    if (selectedIndices.has(idx)) selectedIndices.delete(idx);
                    else selectedIndices.add(idx);
                    renderSelectCards(false);
                    if (window.lucide) window.lucide.createIcons();
                });
            }

            cardsGrid.appendChild(card);
        });
    }

    function renderClassifyCards(locked = false) {
        cardsGrid.className = "grid grid-cols-1 gap-2.5";
        cardsGrid.innerHTML = "";

        currentQuestion.items.forEach((item, idx) => {
            const options = item.itemOptions || currentQuestion.options || [];
            const chosen = classifiedMap[idx] || null;
            let rowBorder = "border-stone-200 bg-white";
            if (locked) {
                rowBorder = chosen === item.category
                    ? "border-teal-500 bg-teal-50/40"
                    : "border-rose-400 bg-rose-50/50";
            }

            const card = document.createElement("div");
            card.className = `flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border-2 transition-all ${rowBorder}`;

            const exprEl = document.createElement("div");
            exprEl.className = "text-base sm:text-lg text-zinc-900 py-0.5";
            exprEl.innerHTML = renderTex(item.tex);

            const gridColsClass = options.length === 4 ? "grid-cols-4" : options.length === 2 ? "grid-cols-2" : "grid-cols-3";
            const pillsWrap = document.createElement("div");
            pillsWrap.className = `grid ${gridColsClass} gap-1.5 sm:w-auto shrink-0`;

            options.forEach(opt => {
                const isSelected = chosen === opt.id;
                const btn = document.createElement("button");
                btn.type = "button";
                btn.disabled = locked;

                let pillClass = isSelected
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-sm"
                    : "bg-stone-50 hover:bg-stone-100 text-stone-600 border-stone-200";

                if (locked) {
                    if (opt.id === item.category && isSelected) pillClass = "bg-teal-700 text-white border-teal-700";
                    else if (isSelected && opt.id !== item.category) pillClass = "bg-rose-600 text-white border-rose-600";
                    else if (opt.id === item.category) pillClass = "bg-teal-50 text-teal-800 border-teal-300";
                    else pillClass = "bg-stone-50 text-stone-300 border-stone-200/60";
                }

                btn.className = `px-3 py-1.5 rounded-xl border text-xs font-bold transition-all whitespace-nowrap ${locked ? "cursor-default" : "cursor-pointer"} ${pillClass}`;
                btn.textContent = opt.label;

                if (!locked) {
                    btn.addEventListener("click", () => {
                        classifiedMap[idx] = opt.id;
                        renderClassifyCards(false);
                    });
                }
                pillsWrap.appendChild(btn);
            });

            card.appendChild(exprEl);
            card.appendChild(pillsWrap);
            cardsGrid.appendChild(card);
        });
    }

    function renderOptionGroup(container, options, currentVal, correctVal, locked, onSelect, activeStyle = "bg-zinc-900 text-white border-zinc-900", disabledAll = false) {
        container.innerHTML = "";
        options.forEach(opt => {
            const isSel = !disabledAll && currentVal === opt.id;
            const isDisabled = locked || disabledAll;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.disabled = isDisabled;

            let cls = disabledAll
                ? "bg-stone-100/70 text-stone-300 border-stone-200/70 opacity-60"
                : isSel
                    ? `${activeStyle} shadow-sm`
                    : "bg-white hover:bg-stone-50 text-stone-700 border-stone-200";

            if (locked && !disabledAll) {
                if (opt.id === correctVal && isSel) cls = "bg-teal-700 text-white border-teal-700";
                else if (isSel && opt.id !== correctVal) cls = "bg-rose-600 text-white border-rose-600";
                else if (opt.id === correctVal) cls = "bg-teal-50 text-teal-800 border-teal-300";
                else cls = "bg-white/60 text-stone-300 border-stone-200/60";
            }

            btn.className = `px-2 py-2 rounded-xl border text-xs font-bold transition-all whitespace-nowrap ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"} ${cls}`;
            btn.textContent = opt.label;
            if (!isDisabled) {
                btn.addEventListener("click", () => onSelect(opt.id));
            }
            container.appendChild(btn);
        });
    }

    function renderAnalyzerUI(locked = false) {
        const q = currentQuestion;
        analyzerEqDisplay.innerHTML = `
            <span class="text-blue-700 px-2.5 py-1 rounded-xl bg-blue-50/90 border border-blue-200/80">${renderTex(q.leftTex)}</span>
            <span class="text-zinc-700 font-black">=</span>
            <span class="text-orange-700 px-2.5 py-1 rounded-xl bg-orange-50/90 border border-orange-200/80">${renderTex(q.rightTex)}</span>
        `;

        const polyOpts = [
            { id: "yes", label: "Sí" },
            { id: "no", label: "No" }
        ];
        const degOpts = [
            { id: "0", label: "Grau 0" },
            { id: "1", label: "Grau 1" },
            { id: "2", label: "Grau 2" }
        ];
        const globalOpts = [
            { id: "1r", label: "1r grau" },
            { id: "2n", label: "2n grau" },
            { id: "racional", label: "Racional" }
        ];

        const leftDisabledDeg = analyzerState.leftPoly === "no";
        const rightDisabledDeg = analyzerState.rightPoly === "no";

        renderOptionGroup(analyzerLeftPoly, polyOpts, analyzerState.leftPoly, q.leftPoly, locked, val => {
            analyzerState.leftPoly = val;
            if (val === "no") analyzerState.leftDeg = null;
            renderAnalyzerUI(false);
        }, "bg-blue-700 text-white border-blue-700");

        renderOptionGroup(analyzerLeftDeg, degOpts, analyzerState.leftDeg, q.leftDeg, locked, val => {
            analyzerState.leftDeg = val;
            analyzerState.leftPoly = "yes";
            renderAnalyzerUI(false);
        }, "bg-blue-700 text-white border-blue-700", leftDisabledDeg);

        renderOptionGroup(analyzerRightPoly, polyOpts, analyzerState.rightPoly, q.rightPoly, locked, val => {
            analyzerState.rightPoly = val;
            if (val === "no") analyzerState.rightDeg = null;
            renderAnalyzerUI(false);
        }, "bg-orange-600 text-white border-orange-600");

        renderOptionGroup(analyzerRightDeg, degOpts, analyzerState.rightDeg, q.rightDeg, locked, val => {
            analyzerState.rightDeg = val;
            analyzerState.rightPoly = "yes";
            renderAnalyzerUI(false);
        }, "bg-orange-600 text-white border-orange-600", rightDisabledDeg);

        renderOptionGroup(analyzerGlobalClass, globalOpts, analyzerState.globalClass, q.globalClass, locked, val => {
            analyzerState.globalClass = val;
            renderAnalyzerUI(false);
        }, "bg-zinc-900 text-white border-zinc-900");
    }

    function loadQuestion(isVariant = false) {
        const lastTpl = isVariant && currentQuestion?.templateId ? currentQuestion.templateId : "";
        const lastLinearKey = isVariant && currentQuestion?.variantKey ? currentQuestion.variantKey : "";

        if (currentLevel.id >= 13 && currentLevel.id <= 16) {
            currentQuestion = generateWrittenTask(currentLevel, lastLinearKey, questionIndex);
        } else if (currentLevel.id >= 6 && currentLevel.id <= 12) {
            currentQuestion = generateLinearTask(currentLevel, lastLinearKey, questionIndex);
        } else {
            currentQuestion = generateQuestionForLevel(currentLevel, questionIndex, lastTpl);
        }

        awaitingAction = null;
        selectedIndices = new Set();
        classifiedMap = {};
        analyzerState = { leftPoly: null, leftDeg: null, rightPoly: null, rightDeg: null, globalClass: null };

        elLevelBadge.textContent = currentLevel.isMilestone
            ? `${currentLevel.title} · ${currentLevel.milestoneLabel}`
            : currentLevel.title;

        const blocText = getBlockLabel(currentLevel, questionIndex, requiredQuestionsCount);
        if (blocText) {
            elQuestionCounter.textContent = blocText;
            elQuestionCounter.classList.remove("hidden");
        } else {
            elQuestionCounter.classList.add("hidden");
        }

        elInstruction.textContent = currentQuestion.instruction;
        feedbackBox.classList.add("hidden");

        cardsContainer.classList.add("hidden");
        numericContainer.classList.add("hidden");
        analyzerContainer.classList.add("hidden");
        if (interactiveContainer) {
            interactiveContainer.classList.add("hidden");
            interactiveContainer.innerHTML = "";
        }

        if (currentLevel.id >= 13 && currentLevel.id <= 16 && interactiveContainer) {
            interactiveContainer.classList.remove("hidden");
            mountWrittenUI(interactiveContainer, currentQuestion, {
                onSuccess: msg => handleCorrectAnswer(msg),
                onFail: (title, specificExplanation, opts) => handleWrongAnswer(title, specificExplanation, opts)
            });
        } else if (currentLevel.id >= 6 && currentLevel.id <= 12 && interactiveContainer) {
            interactiveContainer.classList.remove("hidden");
            mountLinearUI(interactiveContainer, currentQuestion, {
                onSuccess: msg => handleCorrectAnswer(msg),
                onFail: (title, specificExplanation, opts) => handleWrongAnswer(title, specificExplanation, opts)
            });
        } else if (currentQuestion.mode === "select" || currentQuestion.mode === "classify") {
            cardsContainer.classList.remove("hidden");
            btnCardsCheck.classList.remove("hidden");
            btnCardsCheck.disabled = false;
            if (currentQuestion.mode === "select") renderSelectCards(false);
            else renderClassifyCards(false);
        } else if (currentQuestion.mode === "analyzer") {
            analyzerContainer.classList.remove("hidden");
            btnAnalyzerCheck.classList.remove("hidden");
            btnAnalyzerCheck.disabled = false;
            renderAnalyzerUI(false);
        }

        renderHorizontalTimeline(currentLevel.id);
        renderHeaderStats();
        if (window.lucide) window.lucide.createIcons();
    }

    function startLevel(activeStudent, activeProgressMap, level) {
        student = activeStudent;
        progressMap = activeProgressMap;
        currentLevel = level;
        questionIndex = 0;
        requiredQuestionsCount = level.questionsCount;
        levelHits = 0;
        levelAttempts = 0;
        isReplayMode = Boolean(progressMap[level.id]?.completed);

        onLevelContextChange(level.id);
        loadQuestion(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showFeedback({ type, title, body, actionLabel, actionMode }) {
        awaitingAction = actionMode;
        btnCardsCheck.classList.add("hidden");
        btnAnalyzerCheck.classList.add("hidden");
        if (btnSecondChance) btnSecondChance.disabled = true;
        feedbackBox.classList.remove("hidden");

        if (type === "shield") {
            feedbackBox.className = "mt-5 p-4 sm:p-5 rounded-2xl border border-amber-300 bg-amber-50/90 fade-in";
            feedbackTitle.className = "font-bold text-sm sm:text-base text-amber-900 mb-1 flex items-center gap-2";
            feedbackTitle.innerHTML = `<i data-lucide="shield" class="w-4 h-4 shrink-0 text-amber-600"></i><span>${title}</span>`;
            feedbackBody.className = "text-xs sm:text-sm text-amber-950/85 leading-relaxed";
            btnFeedbackAction.className = "mt-4 w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all";
        } else if (type === "warning") {
            feedbackBox.className = "mt-5 p-4 sm:p-5 rounded-2xl border border-amber-300 bg-amber-50/85 fade-in";
            feedbackTitle.className = "font-bold text-sm sm:text-base text-amber-900 mb-1 flex items-center gap-2";
            feedbackTitle.innerHTML = `<i data-lucide="scale" class="w-4 h-4 shrink-0 text-amber-600"></i><span>${title}</span>`;
            feedbackBody.className = "text-xs sm:text-sm text-amber-950/85 leading-relaxed";
            btnFeedbackAction.className = "mt-4 w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all";
        } else if (type === "error") {
            feedbackBox.className = "mt-5 p-4 sm:p-5 rounded-2xl border border-rose-200 bg-rose-50/80 fade-in";
            feedbackTitle.className = "font-bold text-sm sm:text-base text-rose-800 mb-1 flex items-center gap-2";
            feedbackTitle.innerHTML = `<i data-lucide="x-circle" class="w-4 h-4 shrink-0"></i><span>${title}</span>`;
            feedbackBody.className = "text-xs sm:text-sm text-rose-900/85 leading-relaxed";
            btnFeedbackAction.className = "mt-4 w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all";
        } else {
            feedbackBox.className = "mt-5 p-4 sm:p-5 rounded-2xl border border-teal-200 bg-teal-50/70 fade-in";
            feedbackTitle.className = "font-bold text-sm sm:text-base text-teal-900 mb-1 flex items-center gap-2";
            feedbackTitle.innerHTML = `<i data-lucide="check-circle-2" class="w-4 h-4 shrink-0 text-teal-700"></i><span>${title}</span>`;
            feedbackBody.className = "text-xs sm:text-sm text-teal-950/80 leading-relaxed";
            btnFeedbackAction.className = "mt-4 w-full py-3 px-4 bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all";
        }

        feedbackBody.textContent = body;
        btnFeedbackActionLabel.textContent = actionLabel;
        if (window.lucide) window.lucide.createIcons();
        btnFeedbackAction.focus();
    }

    function openMilestoneModal(level, updatedProgressMap) {
        const summary = computeStudentSummary(updatedProgressMap);
        const eff = getEfficiencyStats(summary.totalHits, summary.totalAttempts);
        const row = updatedProgressMap[level.id];
        const isLate = Boolean(row?.is_late);
        const pts = (row?.points_earned !== null && row?.points_earned !== undefined)
            ? Number(row.points_earned)
            : (isLate ? level.milestoneRewardValue * 0.5 : level.milestoneRewardValue);
        const ptsStr = `+${pts.toFixed(2).replace(".", ",")} p`;

        milestoneModalTitle.textContent = `${level.milestoneLabel} assolida!`;
        milestoneModalReward.textContent = isLate
            ? `${ptsStr} (50% · fora de termini)`
            : `${ptsStr} de nota`;
        milestoneModalEff.textContent = `Rang actual: ${eff.rank} (${eff.display})`;
        milestoneModal.classList.remove("hidden");
        if (window.lucide) window.lucide.createIcons();
    }

    async function handleCorrectAnswer(detailMsg = "") {
        if (!isReplayMode) {
            levelHits++;
            levelAttempts++;
        }
        renderHeaderStats();

        if (questionIndex + 1 < requiredQuestionsCount) {
            const nextLabel = getBlockLabel(currentLevel, questionIndex + 1, requiredQuestionsCount);
            showFeedback({
                type: "success",
                title: `${getBlockLabel(currentLevel, questionIndex, requiredQuestionsCount)} superat!`,
                body: detailMsg || "Totes les respostes són correctes. Passa al següent exercici.",
                actionLabel: `Continuar (${nextLabel})`,
                actionMode: "next-question"
            });
            return;
        }

        const updatedProgress = await saveLevelCompletion(
            student.student_key,
            student.display_name,
            currentLevel,
            { hits: levelHits, attempts: levelAttempts, classGroup: student.class_group || null }
        );
        progressMap = updatedProgress;
        onProgressUpdated(updatedProgress);

        if (currentLevel.isGoal && !isReplayMode) {
            const failedAttempts = Math.max(0, levelAttempts - levelHits);
            if (typeof onGoalCompleted === "function") {
                onGoalCompleted({
                    studentKey: student.student_key,
                    levelId: currentLevel.id,
                    milestoneLabel: currentLevel.milestoneLabel,
                    failedAttempts
                });
            }
            openMilestoneModal(currentLevel, updatedProgress);
            return;
        }

        const nextLvl = LEVELS.find(l => l.id === currentLevel.id + 1);
        if (nextLvl && nextLvl.implemented) {
            showFeedback({
                type: "success",
                title: `${currentLevel.title} superat!`,
                body: detailMsg || "Excel·lent feina! Continues directament al següent nivell.",
                actionLabel: `Avançar al ${nextLvl.title}`,
                actionMode: "next-level"
            });
        } else {
            showFeedback({
                type: "success",
                title: `${currentLevel.title} superat!`,
                body: "Has completat tots els nivells disponibles ara mateix.",
                actionLabel: "Tornar a la ruta",
                actionMode: "to-map"
            });
        }
    }

    function handleWrongAnswer(errorTitle, customExplanation = "", { severity = "error", noPenalty = false } = {}) {
        const explanation = customExplanation || currentQuestion.explanation || "";

        // Avís pedagògic sense penalització (ex: escriure la solució directament sense passos intermedis)
        if (noPenalty) {
            showFeedback({
                type: "warning",
                title: errorTitle || "Has de fer el procediment pas a pas",
                body: `${explanation} Prova-ho ara amb una altra variant.`,
                actionLabel: "Tornar-ho a provar",
                actionMode: "variant"
            });
            return;
        }

        const { eff, rankUnlocked } = getCurrentRankInfo();
        const canUseShield = !isReplayMode && rankUnlocked && eff.rank === "S" && !isPerkUsed(student.student_key, currentLevel.id, "shield");

        if (canUseShield) {
            markPerkUsed(student.student_key, currentLevel.id, "shield");
            renderHeaderStats();
            showFeedback({
                type: "shield",
                title: "Escut activat! (Rang S)",
                body: `El teu escut t'ha protegit: aquest intent no penalitza el teu rang. ${explanation}`,
                actionLabel: "Tornar-ho a provar",
                actionMode: "variant"
            });
            return;
        }

        if (!isReplayMode) {
            levelAttempts++;
        }

        // Regla global de penalització (Nivells 6, 7, 8 i 9): manté la pregunta actual amb variant i suma +1 al total (de 4 a 5)
        let penaltyNote = "";
        if (currentLevel.penaltyOnFail) {
            if (requiredQuestionsCount < currentLevel.questionsCount + 1) {
                requiredQuestionsCount = currentLevel.questionsCount + 1;
                penaltyNote = ` S'afegeix 1 activitat extra (${questionIndex + 1}/${requiredQuestionsCount}).`;
            }
        }

        renderHeaderStats();

        showFeedback({
            type: severity === "warning" ? "warning" : "error",
            title: errorTitle || "Hi ha algun error",
            body: `${explanation}${penaltyNote} Prova-ho ara amb una altra variant.`,
            actionLabel: "Tornar-ho a provar",
            actionMode: "variant"
        });
    }

    btnCardsCheck.addEventListener("click", () => {
        if (awaitingAction || !currentQuestion) return;

        if (currentQuestion.mode === "select") {
            const allCorrect = currentQuestion.items.every((item, idx) => selectedIndices.has(idx) === item.isCorrect);
            renderSelectCards(true);
            if (window.lucide) window.lucide.createIcons();

            if (allCorrect) handleCorrectAnswer("Has seleccionat exactament les respostes correctes.");
            else handleWrongAnswer("Revisa les targetes marcades");
            return;
        }

        if (currentQuestion.mode === "classify") {
            const total = currentQuestion.items.length;
            if (Object.keys(classifiedMap).length < total) {
                showToast(`Completa totes les ${total} targetes abans de comprovar.`, "info");
                return;
            }
            const allCorrect = currentQuestion.items.every((item, idx) => classifiedMap[idx] === item.category);
            renderClassifyCards(true);

            if (allCorrect) handleCorrectAnswer("Totes les respostes són correctes!");
            else handleWrongAnswer("Algunes respostes no són correctes");
        }
    });

    btnAnalyzerCheck.addEventListener("click", () => {
        if (awaitingAction || !currentQuestion || currentQuestion.mode !== "analyzer") return;

        const s = analyzerState;
        const leftDegEffective = s.leftPoly === "no" ? "no" : s.leftDeg;
        const rightDegEffective = s.rightPoly === "no" ? "no" : s.rightDeg;

        if (!s.leftPoly || !leftDegEffective || !s.rightPoly || !rightDegEffective || !s.globalClass) {
            showToast("Completa l'anàlisi dels dos membres i la classificació final.", "info");
            return;
        }

        const q = currentQuestion;
        const ok =
            s.leftPoly === q.leftPoly &&
            leftDegEffective === q.leftDeg &&
            s.rightPoly === q.rightPoly &&
            rightDegEffective === q.rightDeg &&
            s.globalClass === q.globalClass;

        renderAnalyzerUI(true);

        if (ok) {
            handleCorrectAnswer("Anàlisi impecable dels dos membres i de la classificació global!");
        } else {
            handleWrongAnswer("Revisa l'anàlisi dels membres o la classificació");
        }
    });

    if (btnSecondChance) {
        btnSecondChance.addEventListener("click", () => {
            if (!student || !currentLevel || awaitingAction || isReplayMode) return;
            markPerkUsed(student.student_key, currentLevel.id, "second_chance");
            showToast("Segona oportunitat usada! S'ha canviat l'exercici.", "success");
            loadQuestion(true);
        });
    }

    btnFeedbackAction.addEventListener("click", () => {
        if (awaitingAction === "variant") {
            loadQuestion(true);
        } else if (awaitingAction === "next-question") {
            questionIndex++;
            loadQuestion(false);
        } else if (awaitingAction === "next-level") {
            const nextLvl = LEVELS.find(l => l.id === currentLevel.id + 1);
            if (nextLvl && nextLvl.implemented) {
                startLevel(student, progressMap, nextLvl);
            } else {
                onReturnToMap();
            }
        } else if (awaitingAction === "to-map") {
            onReturnToMap();
        }
    });

    btnMilestoneMap.addEventListener("click", () => {
        milestoneModal.classList.add("hidden");
        onReturnToMap();
    });

    btnMilestoneContinue.addEventListener("click", () => {
        milestoneModal.classList.add("hidden");
        const nextLvl = LEVELS.find(l => l.id === currentLevel.id + 1);
        if (nextLvl && nextLvl.implemented) {
            startLevel(student, progressMap, nextLvl);
        } else {
            showToast("Properament s'afegiran nous nivells!", "info");
            onReturnToMap();
        }
    });

    return { startLevel };
}
