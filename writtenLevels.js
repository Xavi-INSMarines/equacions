// ============================================================================
// NIVELLS ESCRITS AMB TECLAT ALGEBRAIC UNIFICAT (NIVELLS 13, 14, 15 I 16 · META 4)
// Analitzador lineal, diagnòstic específic d'errors en KaTeX i teclat 4x4.
// ============================================================================

function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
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

function formatAx(a) {
    if (a === 1) return "x";
    if (a === -1) return "-x";
    return `${a}x`;
}

// ----------------------------------------------------------------------------
// PARSER ALGEBRAIC LINEAL I CONVERSIÓ A KATEX EN TEMPS REAL
// ----------------------------------------------------------------------------
function normalizeInput(raw) {
    return String(raw || "")
        .replace(/−|–|—/g, "-")
        .replace(/·|×|\*/g, "")
        .replace(/:/g, "/")
        .replace(/X/g, "x")
        .replace(/\s+/g, "");
}

/**
 * Analitza una expressió lineal (ex: "4x-2x+3-5", "-3x", "12/-3", "0", "-x").
 */
export function parseLinearExpr(raw) {
    const s = normalizeInput(raw);
    if (!s) return { valid: false };

    // Cas fracció numèrica simple: ex "12/-3", "-12/3", "8/2"
    const fracMatch = s.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (fracMatch) {
        const num = parseInt(fracMatch[1], 10);
        const den = parseInt(fracMatch[2], 10);
        if (den === 0) return { valid: false };
        return {
            valid: true,
            xCoeff: 0,
            constVal: num / den,
            terms: [{ kind: "const", coeff: num / den, raw: s }],
            hasDivision: true,
            divNum: num,
            divDen: den,
            termCount: 1
        };
    }

    // Tokenització de termes separats per + o -
    const tokenRegex = /[+-]?(?:\d+x|x|\d+)/g;
    const matches = s.match(tokenRegex);
    if (!matches || matches.join("") !== s) {
        return { valid: false };
    }

    let xCoeff = 0;
    let constVal = 0;
    const terms = [];

    for (const tok of matches) {
        if (tok.endsWith("x")) {
            const prefix = tok.slice(0, -1);
            let coeff = 1;
            if (prefix === "" || prefix === "+") coeff = 1;
            else if (prefix === "-") coeff = -1;
            else coeff = parseInt(prefix, 10);
            if (Number.isNaN(coeff)) return { valid: false };
            xCoeff += coeff;
            terms.push({ kind: "x", coeff, raw: tok });
        } else {
            const val = parseInt(tok, 10);
            if (Number.isNaN(val)) return { valid: false };
            constVal += val;
            terms.push({ kind: "const", coeff: val, raw: tok });
        }
    }

    return {
        valid: true,
        xCoeff,
        constVal,
        terms,
        hasDivision: false,
        termCount: terms.length
    };
}

export function parseLinearSides(leftRaw, rightRaw) {
    const lNorm = normalizeInput(leftRaw);
    const rNorm = normalizeInput(rightRaw);
    if (!lNorm || !rNorm) {
        return { valid: false, reason: "Has d'escriure tant el membre esquerre com el membre dret." };
    }
    const left = parseLinearExpr(lNorm);
    const right = parseLinearExpr(rNorm);
    if (!left.valid || !right.valid) {
        return { valid: false, reason: "Revisa la notació: utilitza nombres, la incògnita x, signes (+, −) i fraccions." };
    }
    const netX = left.xCoeff - right.xCoeff;
    const netC = right.constVal - left.constVal;
    const isSolvedLeft = left.xCoeff === 1 && left.constVal === 0 && right.xCoeff === 0 && !right.hasDivision && right.termCount === 1;
    const isSolvedRight = right.xCoeff === 1 && right.constVal === 0 && left.xCoeff === 0 && !left.hasDivision && left.termCount === 1;
    const isSolved = isSolvedLeft || isSolvedRight;
    const solvedVal = isSolvedLeft ? right.constVal : (isSolvedRight ? left.constVal : null);

    return {
        valid: true,
        left,
        right,
        netX,
        netC,
        isSolved,
        solvedVal,
        leftRaw: lNorm,
        rightRaw: rNorm,
        raw: `${lNorm}=${rNorm}`
    };
}

export function isEquivalentToSolution(eq, trueX) {
    if (!eq || !eq.valid) return false;
    if (Math.abs(eq.netX) < 1e-9) return false;
    const sol = eq.netC / eq.netX;
    return Math.abs(sol - trueX) < 1e-6;
}

export function sideToTex(raw, placeholder = "") {
    const s = normalizeInput(raw);
    if (!s) {
        return placeholder
            ? `\\color{#a8a29e}{\\text{${placeholder}}}`
            : "\\color{#a8a29e}{\\square}";
    }
    // Fracció completa a/b o en curs a/
    if (/^[+-]?\d+\/[+-]?\d+$/.test(s)) {
        const [n, d] = s.split("/");
        return `\\dfrac{${n}}{${d}}`;
    }
    if (/^[+-]?\d+\/$/.test(s)) {
        const n = s.slice(0, -1);
        return `\\dfrac{${n}}{\\square}`;
    }
    if (s === "/") {
        return `\\dfrac{\\square}{\\square}`;
    }
    return s.replace(/(?<=[\dx])([+-])/g, " $1 ");
}

/**
 * Diagnòstic específic d'error entre dues línies consecutives.
 * Retorna { message, leftTex, rightTex }
 */
function diagnoseTransitionError(prevEq, curEq, trueX) {
    const prevLeftTerms = prevEq.left.terms;
    const prevRightTerms = prevEq.right.terms;
    const curLeftTerms = curEq.left.terms;
    const curRightTerms = curEq.right.terms;

    // Terme que passa de dreta a esquerra sense canviar de signe
    for (const rt of prevRightTerms) {
        const badIdx = curLeftTerms.findIndex(
            (lt, idx) => lt.kind === rt.kind && lt.coeff === rt.coeff && (idx > 0 || !prevLeftTerms.some(p => p.kind === rt.kind && p.coeff === rt.coeff))
        );
        if (badIdx !== -1 && !curRightTerms.some(t => t.kind === rt.kind && t.coeff === rt.coeff)) {
            const badTerm = curLeftTerms[badIdx];
            const termStr = badTerm.kind === "x" ? formatAx(badTerm.coeff) : String(badTerm.coeff);
            const expectedStr = badTerm.kind === "x" ? formatAx(-badTerm.coeff) : String(-badTerm.coeff);
            const hlLeft = curLeftTerms.map((t, i) => (i === badIdx ? `\\textcolor{#e11d48}{${t.raw}}` : t.raw)).join(" ");
            return {
                message: `Has passat ${termStr} del membre dret a l'esquerre sense canviar-li el signe (havia de ser ${expectedStr}).`,
                leftTex: hlLeft,
                rightTex: sideToTex(curEq.rightRaw)
            };
        }
    }

    // Terme que passa d'esquerra a dreta sense canviar de signe
    for (const lt of prevLeftTerms) {
        const badIdx = curRightTerms.findIndex(
            (rt, idx) => rt.kind === lt.kind && rt.coeff === lt.coeff && (idx > 0 || !prevRightTerms.some(p => p.kind === lt.kind && p.coeff === lt.coeff))
        );
        if (badIdx !== -1 && !curLeftTerms.some(t => t.kind === lt.kind && t.coeff === lt.coeff)) {
            const badTerm = curRightTerms[badIdx];
            const termStr = badTerm.kind === "x" ? formatAx(badTerm.coeff) : String(badTerm.coeff);
            const expectedStr = badTerm.kind === "x" ? formatAx(-badTerm.coeff) : String(-badTerm.coeff);
            const hlRight = curRightTerms.map((t, i) => (i === badIdx ? `\\textcolor{#e11d48}{${t.raw}}` : t.raw)).join(" ");
            return {
                message: `Has passat ${termStr} del membre esquerre al dret sense canviar-li el signe (havia de ser ${expectedStr}).`,
                leftTex: sideToTex(curEq.leftRaw),
                rightTex: hlRight
            };
        }
    }

    if (curEq.isSolved && curEq.solvedVal === -trueX && trueX !== 0) {
        return {
            message: `Revisa el signe del resultat! Has obtingut ${curEq.solvedVal}, però la solució correcta té el signe contrari.`,
            leftTex: `\\textcolor{#e11d48}{${sideToTex(curEq.leftRaw)}}`,
            rightTex: `\\textcolor{#e11d48}{${sideToTex(curEq.rightRaw)}}`
        };
    }

    if (curEq.isSolved && Math.abs(prevEq.netX) > 1 && prevEq.left.constVal === 0 && prevEq.right.xCoeff === 0) {
        const a = prevEq.left.xCoeff;
        const b = prevEq.right.constVal;
        if (curEq.solvedVal === b - a || curEq.solvedVal === b + a) {
            return {
                message: `El coeficient ${a} multiplica la x, no suma ni resta! Ha de passar dividint (${b} ÷ ${a}).`,
                leftTex: `\\textcolor{#e11d48}{${sideToTex(curEq.leftRaw)}}`,
                rightTex: `\\textcolor{#e11d48}{${sideToTex(curEq.rightRaw)}}`
            };
        }
    }

    return {
        message: "Aquest pas no és algebraïcament equivalent a l'anterior. Revisa els signes, les operacions o la reducció de termes semblants.",
        leftTex: `\\textcolor{#e11d48}{${sideToTex(curEq.leftRaw)}}`,
        rightTex: `\\textcolor{#e11d48}{${sideToTex(curEq.rightRaw)}}`
    };
}

// ----------------------------------------------------------------------------
// TECLAT ALGEBRAIC UNIFICAT 4x4 (NIVELLS 13, 14, 15 I 16)
// - Nombres (0-9): botons blancs d'idèntica mida
// - Operacions (+, −, fracció □/□): mateix color teal
// - Incògnita x: color diferent (indigo)
// - Esborrar (⌫) i Netejar (C): gris neutre
// ----------------------------------------------------------------------------
const FRAC_ICON_SVG = `
    <svg class="w-5 h-6" viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="6" y="2" width="8" height="6.5" rx="1.5"/>
        <line x1="3" y1="12" x2="17" y2="12" stroke-width="2"/>
        <rect x="6" y="15.5" width="8" height="6.5" rx="1.5"/>
    </svg>
`;

function mountAlgebraKeyboard(container, { disableX = false, disableFrac = false, onKey, onBackspace, onClear }) {
    const layout = [
        ["7", "8", "9", "+"],
        ["4", "5", "6", "-"],
        ["1", "2", "3", "FRAC"],
        ["x", "0", "BACK", "CLEAR"]
    ];

    const kbd = document.createElement("div");
    kbd.className = "max-w-xs mx-auto rounded-2xl border border-stone-200 bg-stone-100/90 p-2.5 select-none shadow-inner";

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-4 gap-2";

    layout.flat().forEach(k => {
        const btn = document.createElement("button");
        btn.type = "button";

        const isDigit = /^[0-9]$/.test(k);
        const isOp = k === "+" || k === "-" || k === "FRAC";
        const isX = k === "x";
        const isAction = k === "BACK" || k === "CLEAR";
        const isDisabled = (isX && disableX) || (k === "FRAC" && disableFrac);

        let colorCls = "";
        if (isDigit) {
            colorCls = "bg-white hover:bg-stone-50 text-zinc-900 border-stone-200/90 shadow-xs";
        } else if (isOp) {
            colorCls = "bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-200/90 shadow-xs";
        } else if (isX) {
            colorCls = "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-xs";
        } else {
            colorCls = "bg-stone-200/85 hover:bg-stone-300/80 text-stone-700 border-stone-300/80";
        }

        btn.disabled = isDisabled;
        btn.className = `h-11 rounded-xl border font-bold text-base math-display transition-all flex items-center justify-center ${colorCls} ${
            isDisabled ? "opacity-30 cursor-not-allowed" : "cursor-pointer active:scale-95"
        }`;

        if (k === "FRAC") {
            btn.innerHTML = FRAC_ICON_SVG;
            btn.title = "Fracció / Divisió";
            btn.setAttribute("aria-label", "Fracció");
            if (!isDisabled) btn.addEventListener("click", () => onKey("/"));
        } else if (k === "BACK") {
            btn.innerHTML = `<i data-lucide="delete" class="w-4 h-4"></i>`;
            btn.title = "Esborrar";
            btn.setAttribute("aria-label", "Esborrar");
            btn.addEventListener("click", () => onBackspace());
        } else if (k === "CLEAR") {
            btn.textContent = "C";
            btn.title = "Netejar caixa";
            btn.addEventListener("click", () => onClear());
        } else if (k === "-") {
            btn.textContent = "−";
            btn.addEventListener("click", () => onKey("-"));
        } else if (k === "x") {
            btn.textContent = "x";
            if (!isDisabled) btn.addEventListener("click", () => onKey("x"));
        } else {
            btn.textContent = k;
            btn.addEventListener("click", () => onKey(k));
        }

        grid.appendChild(btn);
    });

    kbd.appendChild(grid);
    container.appendChild(kbd);
    if (window.lucide) window.lucide.createIcons();
}

// ----------------------------------------------------------------------------
// GENERADOR DE TASQUES (NIVELLS 13, 14, 15 I 16)
// ----------------------------------------------------------------------------
export function generateWrittenTask(level, lastKey = "", stepIndex = 0) {
    for (let i = 0; i < 12; i++) {
        const task = buildWrittenTask(level, stepIndex);
        if (task && task.variantKey !== lastKey) return task;
    }
    return buildWrittenTask(level, stepIndex);
}

function buildWrittenTask(level, stepIndex = 0) {
    const id = level.id;

    // NIVELL 13 (4 activitats): Resolució guiada amb 3 buits crítics
    if (id === 13) {
        const a = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5]);
        const x = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const b = pick([-12, -9, -7, -5, -4, 4, 5, 7, 9, 11]);
        const c = a * x + b;
        const rhs = c - b;
        const aStr = formatAx(a);
        const bTex = b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`;
        const expectedTransposed = -b > 0 ? `+${Math.abs(b)}` : `-${Math.abs(b)}`;

        return {
            ui: "WrittenGapsUI",
            variantKey: `13_${a}_${b}_${c}`,
            instruction: "Toca cada caixa buida i completa els passos de la resolució amb el teclat algebraic:",
            line1Left: `${aStr} ${bTex}`,
            line1Right: `${c}`,
            line2Left: aStr,
            line2RightBase: `${c}`,
            expectedGap1: expectedTransposed,
            expectedGap1Val: -b,
            line3Left: aStr,
            expectedGap2: String(rhs),
            expectedGap2Val: rhs,
            line4Num: String(rhs),
            expectedGap3: String(a),
            expectedGap3Val: a,
            solutionX: x,
            a, b, c, rhs
        };
    }

    // NIVELL 14 (3 activitats): Escriptura pas a pas amb costat esquerre i dret separats + comprovació final
    if (id === 14) {
        const patterns = ["standard", "disordered", "right_unknown"];
        const kind = patterns[stepIndex % 3];
        const a = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const x = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
        const b = pick([-11, -9, -7, -5, -3, 3, 5, 7, 9, 11]);
        const c = a * x + b;

        if (kind === "disordered") {
            const bPos = Math.abs(b);
            const aPos = Math.abs(a);
            const c2 = bPos + aPos * x;
            return {
                ui: "WrittenStepUI",
                variantKey: `14_dis_${aPos}_${bPos}_${c2}`,
                instruction: "Resol l'equació pas a pas escrivint el membre esquerre i el dret per separat:",
                initLeftRaw: `${bPos}+${aPos}x`,
                initRightRaw: `${c2}`,
                initLeftTex: `${bPos} + ${aPos}x`,
                initRightTex: `${c2}`,
                solutionX: x,
                needCheck: true,
                checkPrefixTex: `${bPos} + ${aPos} \\cdot (`,
                checkSuffixTex: `) = ${c2}`
            };
        }

        if (kind === "right_unknown") {
            return {
                ui: "WrittenStepUI",
                variantKey: `14_r_${a}_${b}_${c}`,
                instruction: "Resol l'equació pas a pas escrivint el membre esquerre i el dret per separat:",
                initLeftRaw: `${c}`,
                initRightRaw: `${a}x${b >= 0 ? `+${b}` : b}`,
                initLeftTex: `${c}`,
                initRightTex: `${formatAx(a)} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`,
                solutionX: x,
                needCheck: true,
                checkPrefixTex: `${c} = ${a} \\cdot (`,
                checkSuffixTex: `) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`
            };
        }

        return {
            ui: "WrittenStepUI",
            variantKey: `14_std_${a}_${b}_${c}`,
            instruction: "Resol l'equació pas a pas escrivint el membre esquerre i el dret per separat:",
            initLeftRaw: `${a}x${b >= 0 ? `+${b}` : b}`,
            initRightRaw: `${c}`,
            initLeftTex: `${formatAx(a)} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`,
            initRightTex: `${c}`,
            solutionX: x,
            needCheck: true,
            checkPrefixTex: `${a} \\cdot (`,
            checkSuffixTex: `) ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${c}`
        };
    }

    // NIVELL 15 (4 activitats): Mateixa interfície unificada que el Nivell 14 per equacions llargues amb reducció
    if (id === 15) {
        const variantKind = pick(["left_long", "right_long"]);
        const hintInstruction = stepIndex < 2
            ? "Redueix els termes semblants a cada membre i continua resolent l'equació pas a pas:"
            : "Resol l'equació pas a pas escrivint el membre esquerre i el dret per separat:";

        if (variantKind === "left_long") {
            const a1 = randInt(3, 7);
            const a2 = pick([-4, -3, -2, 2, 3]);
            const netA = a1 + a2;
            const x = pick([-4, -3, -2, 2, 3, 4, 5]);
            const b1 = pick([-6, -4, -3, 3, 4, 6]);
            const b2 = pick([-5, -2, 2, 5, 7]);
            const netB = b1 + b2;
            const c = netA * x + netB;

            const leftRaw = `${a1}x${b1 >= 0 ? `+${b1}` : b1}${a2 >= 0 ? `+${a2}x` : `${a2}x`}${b2 >= 0 ? `+${b2}` : b2}`;
            const leftTex = `${a1}x ${b1 >= 0 ? `+ ${b1}` : `- ${Math.abs(b1)}`} ${a2 >= 0 ? `+ ${a2}x` : `- ${Math.abs(a2)}x`} ${b2 >= 0 ? `+ ${b2}` : `- ${Math.abs(b2)}`}`;

            return {
                ui: "WrittenStepUI",
                variantKey: `15_l_${a1}_${a2}_${b1}_${b2}_${c}`,
                instruction: hintInstruction,
                initLeftRaw: leftRaw,
                initRightRaw: `${c}`,
                initLeftTex: leftTex,
                initRightTex: `${c}`,
                solutionX: x,
                needCheck: false
            };
        }

        const c1 = randInt(2, 6);
        const c2 = pick([-2, 1, 2, 3]);
        const netC = c1 + c2;
        const diff = pick([-4, -3, -2, 2, 3, 4]);
        const a = netC + diff === 0 ? netC + 2 : netC + diff;
        const actualDiff = a - netC;
        const x = pick([-4, -3, -2, 2, 3, 4, 5]);
        const b = pick([-7, -5, -3, 2, 4, 6]);
        const d = actualDiff * x + b;

        const leftRaw = `${a}x${b >= 0 ? `+${b}` : b}`;
        const leftTex = `${formatAx(a)} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;
        const c2Str = c2 === 1 ? "+x" : (c2 === -1 ? "-x" : (c2 > 0 ? `+${c2}x` : `${c2}x`));
        const c2Tex = c2 === 1 ? "+ x" : (c2 === -1 ? "- x" : (c2 > 0 ? `+ ${c2}x` : `- ${Math.abs(c2)}x`));
        const rightRaw = `${c1}x${d >= 0 ? `+${d}` : d}${c2Str}`;
        const rightTex = `${c1}x ${d >= 0 ? `+ ${d}` : `- ${Math.abs(d)}`} ${c2Tex}`;

        return {
            ui: "WrittenStepUI",
            variantKey: `15_r_${a}_${b}_${c1}_${c2}_${d}`,
            instruction: hintInstruction,
            initLeftRaw: leftRaw,
            initRightRaw: rightRaw,
            initLeftTex: leftTex,
            initRightTex: rightTex,
            solutionX: x,
            needCheck: false
        };
    }

    // NIVELL 16 (META 4 · +0,75 p · 3 activitats): Escriptura 100% lliure (sense validació línia a línia)
    const x = pick([-6, -5, -4, -3, -2, 0, 2, 3, 4, 5, 6]);
    const c = pick([-5, -3, -2, -1, 1, 2, 3, 4, 5]);
    const diff = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
    const a = c + diff === 0 ? c + 3 : c + diff;
    const realDiff = a - c;
    const b = pick([-12, -9, -7, -5, -3, 3, 5, 7, 9, 11]);
    const d = realDiff * x + b;

    const extraTerm = stepIndex === 2 ? pick([-3, -2, 2, 3]) : 0;
    const a1 = a - extraTerm;

    let leftRaw = `${a}x${b >= 0 ? `+${b}` : b}`;
    let leftTex = `${formatAx(a)} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`;
    if (extraTerm !== 0 && a1 !== 0) {
        leftRaw = `${a1}x${b >= 0 ? `+${b}` : b}${extraTerm > 0 ? `+${extraTerm}x` : `${extraTerm}x`}`;
        leftTex = `${formatAx(a1)} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} ${extraTerm > 0 ? `+ ${extraTerm}x` : `- ${Math.abs(extraTerm)}x`}`;
    }

    const rightRaw = d === 0 ? `${c}x` : `${c}x${d >= 0 ? `+${d}` : d}`;
    const rightTex = d === 0 ? formatAx(c) : `${formatAx(c)} ${d >= 0 ? `+ ${d}` : `- ${Math.abs(d)}`}`;

    return {
        ui: "WrittenFreeUI",
        variantKey: `16_${a}_${b}_${c}_${d}_${extraTerm}`,
        instruction: "Resol l'equació escrivint tots els passos necessaris. Quan acabis, prem Comprovar:",
        initLeftRaw: leftRaw,
        initRightRaw: rightRaw,
        initLeftTex: leftTex,
        initRightTex: rightTex,
        solutionX: x
    };
}

// ----------------------------------------------------------------------------
// MUNTADOR DELS COMPONENTS ESCRITS
// ----------------------------------------------------------------------------
export function mountWrittenUI(container, task, { onSuccess, onFail }) {
    container.innerHTML = "";
    if (task.ui === "WrittenGapsUI") {
        renderWrittenGapsUI(container, task, { onSuccess, onFail });
    } else if (task.ui === "WrittenStepUI") {
        renderWrittenStepUI(container, task, { onSuccess, onFail });
    } else if (task.ui === "WrittenFreeUI") {
        renderWrittenFreeUI(container, task, { onSuccess, onFail });
    }
    if (window.lucide) window.lucide.createIcons();
}

// ============================================================================
// NIVELL 13: WrittenGapsUI (Plantilla guiada en 4 línies amb 3 buits crítics)
// ============================================================================
function renderWrittenGapsUI(container, task, { onSuccess, onFail }) {
    const values = ["", "", ""];
    let activeIdx = 0;
    let locked = false;

    container.innerHTML = `
        <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5 space-y-2.5">
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div class="flex justify-end"><span class="text-base sm:text-lg px-3 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex(task.line1Left)}</span></div>
                <span class="text-lg font-black text-teal-700">${renderTex("=")}</span>
                <div class="flex justify-start"><span class="text-base sm:text-lg px-3 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex(task.line1Right)}</span></div>
            </div>

            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div class="flex justify-end"><span class="text-base sm:text-lg px-3 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex(task.line2Left)}</span></div>
                <span class="text-lg font-black text-teal-700">${renderTex("=")}</span>
                <div class="flex items-center justify-start gap-1.5 flex-wrap">
                    <span class="text-base sm:text-lg px-2.5 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex(task.line2RightBase)}</span>
                    <button type="button" data-gap="0" class="min-w-[64px] h-10 px-3 rounded-xl border-2 math-display text-base font-extrabold transition-all cursor-pointer"></button>
                </div>
            </div>

            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div class="flex justify-end"><span class="text-base sm:text-lg px-3 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex(task.line3Left)}</span></div>
                <span class="text-lg font-black text-teal-700">${renderTex("=")}</span>
                <div class="flex justify-start">
                    <button type="button" data-gap="1" class="min-w-[68px] h-10 px-3 rounded-xl border-2 math-display text-base font-extrabold transition-all cursor-pointer"></button>
                </div>
            </div>

            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                <div class="flex justify-end"><span class="text-base sm:text-lg px-3 py-1.5 rounded-xl bg-white border border-stone-200">${renderTex("x")}</span></div>
                <span class="text-lg font-black text-teal-700">${renderTex("=")}</span>
                <div class="flex items-center justify-start gap-2.5">
                    <div class="inline-flex flex-col items-center gap-1">
                        <span class="text-sm sm:text-base font-bold text-zinc-900">${renderTex(task.line4Num)}</span>
                        <span class="w-16 h-0.5 bg-zinc-800 rounded-full"></span>
                        <button type="button" data-gap="2" class="min-w-[58px] h-9 px-2.5 rounded-xl border-2 math-display text-sm sm:text-base font-extrabold transition-all cursor-pointer"></button>
                    </div>
                    <span class="text-base sm:text-lg text-zinc-700">${renderTex(`= ${task.solutionX}`)}</span>
                </div>
            </div>
        </div>

        <div id="w13-kbd-host"></div>

        <button type="button" id="btn-w13-check" class="w-full py-3.5 px-6 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-base rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer">
            <i data-lucide="check-circle-2" class="w-5 h-5 text-teal-400"></i>
            <span>Validar pas</span>
        </button>
    `;

    const gapBtns = [0, 1, 2].map(i => container.querySelector(`[data-gap="${i}"]`));
    const btnCheck = container.querySelector("#btn-w13-check");

    function paintGaps() {
        gapBtns.forEach((btn, i) => {
            const val = values[i];
            const isAct = i === activeIdx && !locked;
            btn.textContent = val ? val.replace(/-/g, "−") : "?";
            btn.className = `min-w-[64px] ${i === 2 ? "h-9 text-sm sm:text-base" : "h-10 text-base"} px-3 rounded-xl border-2 math-display font-extrabold transition-all cursor-pointer ${
                isAct
                    ? "border-teal-600 bg-teal-50 text-teal-950 ring-2 ring-teal-500/25"
                    : val
                        ? "border-stone-300 bg-white text-zinc-900 hover:border-teal-400"
                        : "border-dashed border-stone-300 bg-white/80 text-stone-400 hover:border-teal-400"
            }`;
        });
    }

    gapBtns.forEach((btn, i) => {
        btn.addEventListener("click", () => {
            if (locked) return;
            activeIdx = i;
            paintGaps();
        });
    });

    function appendChar(ch) {
        if (locked) return;
        if (values[activeIdx].length >= 6) return;
        values[activeIdx] += ch;
        paintGaps();
    }

    mountAlgebraKeyboard(container.querySelector("#w13-kbd-host"), {
        disableX: true,
        disableFrac: true,
        onKey: appendChar,
        onBackspace: () => {
            if (locked) return;
            values[activeIdx] = values[activeIdx].slice(0, -1);
            paintGaps();
        },
        onClear: () => {
            if (locked) return;
            values[activeIdx] = "";
            paintGaps();
        }
    });

    function onKeyDown(e) {
        if (!document.body.contains(container) || locked) {
            window.removeEventListener("keydown", onKeyDown);
            return;
        }
        if (/^[0-9+-]$/.test(e.key)) {
            e.preventDefault();
            appendChar(e.key);
        } else if (e.key === "Backspace") {
            e.preventDefault();
            values[activeIdx] = values[activeIdx].slice(0, -1);
            paintGaps();
        } else if (e.key === "Tab") {
            e.preventDefault();
            activeIdx = (activeIdx + 1) % 3;
            paintGaps();
        } else if (e.key === "Enter") {
            e.preventDefault();
            btnCheck.click();
        }
    }
    window.addEventListener("keydown", onKeyDown);

    btnCheck.addEventListener("click", () => {
        if (locked) return;
        if (values.some(v => !v.trim())) {
            gapBtns.forEach((b, i) => {
                if (!values[i].trim()) b.classList.add("border-amber-400", "bg-amber-50");
            });
            return;
        }
        locked = true;
        window.removeEventListener("keydown", onKeyDown);
        btnCheck.classList.add("hidden");

        const v0Raw = normalizeInput(values[0]);
        const v0HasSign = /^[+-]\d+$/.test(v0Raw);
        const v0Ok = v0HasSign && parseInt(v0Raw, 10) === task.expectedGap1Val;

        const v1Raw = normalizeInput(values[1]);
        const v1Ok = /^[+-]?\d+$/.test(v1Raw) && parseInt(v1Raw, 10) === task.expectedGap2Val;

        const v2Raw = normalizeInput(values[2]);
        const v2Ok = /^[+-]?\d+$/.test(v2Raw) && parseInt(v2Raw, 10) === task.expectedGap3Val;

        [v0Ok, v1Ok, v2Ok].forEach((ok, i) => {
            gapBtns[i].className = `min-w-[64px] ${i === 2 ? "h-9" : "h-10"} px-3 rounded-xl border-2 math-display font-extrabold ${
                ok ? "border-teal-600 bg-teal-50 text-teal-900" : "border-rose-500 bg-rose-50 text-rose-900"
            }`;
        });

        if (v0Ok && v1Ok && v2Ok) {
            onSuccess(`Excel·lent! Has completat tots els signes i el divisor (${task.a}) correctament.`);
            return;
        }

        const errors = [];
        if (!v0Ok) {
            errors.push(`A la línia 2, en passar ${task.b > 0 ? `+${task.b}` : `−${Math.abs(task.b)}`} a la dreta cal canviar-li el signe (${task.expectedGap1.replace("-", "−")}).`);
        }
        if (!v1Ok) {
            errors.push(`A la línia 3, el resultat reduït del membre dret és ${task.expectedGap2Val}.`);
        }
        if (!v2Ok) {
            errors.push(`A la línia 4, el coeficient que multiplica la x passa dividint amb el seu mateix signe (${task.a}).`);
        }
        onFail("Revisa les caixes marcades en vermell", errors.join(" "));
    });

    paintGaps();
}

// ============================================================================
// NIVELLS 14 i 15 UNIFICATS: WrittenStepUI (Esquerra = Dreta per separat)
// ============================================================================
function renderWrittenStepUI(container, task, { onSuccess, onFail }) {
    const lockedLines = [
        {
            leftRaw: task.initLeftRaw,
            rightRaw: task.initRightRaw,
            leftTex: task.initLeftTex,
            rightTex: task.initRightTex,
            eq: parseLinearSides(task.initLeftRaw, task.initRightRaw)
        }
    ];
    const draft = ["", ""]; // [esquerra, dreta]
    let activeSide = 0; // 0 = esquerra, 1 = dreta
    let phase = "solve"; // "solve" | "check"
    let checkDraft = "";
    let finished = false;

    container.innerHTML = `
        <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5 space-y-2.5">
            <div id="ws-history" class="space-y-2"></div>

            <!-- Línia activa amb membre esquerre i dret separats -->
            <div id="ws-active-row" class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <button type="button" id="ws-box-0" class="min-h-[48px] px-3 py-2 rounded-xl border-2 text-base sm:text-lg transition-all cursor-pointer flex items-center justify-center overflow-x-auto"></button>
                <span class="text-xl font-black text-teal-700">${renderTex("=")}</span>
                <button type="button" id="ws-box-1" class="min-h-[48px] px-3 py-2 rounded-xl border-2 text-base sm:text-lg transition-all cursor-pointer flex items-center justify-center overflow-x-auto"></button>
            </div>

            <p id="ws-inline-msg" class="hidden text-xs font-bold text-center text-amber-700"></p>

            <!-- Micro-comprovació final (només Nivell 14) -->
            <div id="ws-check-box" class="hidden rounded-2xl border-2 border-teal-300 bg-teal-50/70 p-4 text-center space-y-2 fade-in">
                <p class="text-xs font-bold uppercase tracking-wider text-teal-800">Comprovació ràpida</p>
                <div id="ws-check-eq" class="text-lg sm:text-xl flex items-center justify-center flex-wrap gap-1.5"></div>
            </div>
        </div>

        <div id="ws-kbd-host"></div>

        <button type="button" id="btn-ws-validate" class="w-full py-3.5 px-6 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-base rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer">
            <i data-lucide="check" class="w-5 h-5 text-teal-400"></i>
            <span id="btn-ws-label">Validar pas</span>
        </button>
    `;

    const historyEl = container.querySelector("#ws-history");
    const activeRow = container.querySelector("#ws-active-row");
    const boxEls = [container.querySelector("#ws-box-0"), container.querySelector("#ws-box-1")];
    const inlineMsg = container.querySelector("#ws-inline-msg");
    const checkBox = container.querySelector("#ws-check-box");
    const checkEqEl = container.querySelector("#ws-check-eq");
    const btnValidate = container.querySelector("#btn-ws-validate");
    const btnLabel = container.querySelector("#btn-ws-label");

    function showInlineNote(msg) {
        inlineMsg.textContent = msg;
        inlineMsg.classList.remove("hidden");
        setTimeout(() => inlineMsg.classList.add("hidden"), 2000);
    }

    function renderHistory() {
        historyEl.innerHTML = lockedLines.map((ln, idx) => `
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 rounded-xl ${
                idx === 0
                    ? "bg-zinc-900 text-white shadow-sm text-base sm:text-lg"
                    : "bg-white border border-stone-200 text-zinc-900 text-base sm:text-lg fade-in"
            }">
                <div class="flex justify-end overflow-x-auto">${renderTex(ln.leftTex)}</div>
                <span class="font-black ${idx === 0 ? "text-teal-400" : "text-teal-700"} px-1">${renderTex("=")}</span>
                <div class="flex justify-start overflow-x-auto">${renderTex(ln.rightTex)}</div>
            </div>
        `).join("");
    }

    function renderActive(errorHighlight = null) {
        if (phase === "solve") {
            boxEls.forEach((el, i) => {
                const isAct = i === activeSide && !finished;
                if (errorHighlight) {
                    el.innerHTML = renderTex(i === 0 ? errorHighlight.leftTex : errorHighlight.rightTex);
                    el.className = "min-h-[48px] px-3 py-2 rounded-xl border-2 border-rose-500 bg-rose-50 text-base sm:text-lg flex items-center justify-center overflow-x-auto";
                } else {
                    el.innerHTML = draft[i]
                        ? renderTex(sideToTex(draft[i]))
                        : `<span class="text-xs font-semibold text-stone-400">${i === 0 ? "Membre esquerre" : "Membre dret"}</span>`;
                    el.className = `min-h-[48px] px-3 py-2 rounded-xl border-2 text-base sm:text-lg transition-all cursor-pointer flex items-center justify-center overflow-x-auto ${
                        isAct
                            ? "border-teal-600 bg-white ring-2 ring-teal-500/25 shadow-sm"
                            : "border-dashed border-stone-300 bg-white/80 hover:border-teal-400"
                    }`;
                }
            });
        } else {
            const boxHtml = `<span class="inline-flex items-center justify-center min-w-[44px] h-9 px-2.5 rounded-lg border-2 border-teal-600 bg-white math-display text-base font-black text-teal-950">${checkDraft ? checkDraft.replace(/-/g, "−") : "?"}</span>`;
            checkEqEl.innerHTML = `${renderTex(task.checkPrefixTex)} ${boxHtml} ${renderTex(task.checkSuffixTex)}`;
        }
    }

    boxEls.forEach((el, i) => {
        el.addEventListener("click", () => {
            if (finished || phase !== "solve") return;
            activeSide = i;
            renderActive();
        });
    });

    function handleKey(ch) {
        if (finished) return;
        if (phase === "solve") {
            if (draft[activeSide].length < 18) draft[activeSide] += ch;
        } else {
            if (/^[0-9-]$/.test(ch) && checkDraft.length < 5) checkDraft += ch;
        }
        renderActive();
    }

    mountAlgebraKeyboard(container.querySelector("#ws-kbd-host"), {
        disableX: false,
        disableFrac: false,
        onKey: handleKey,
        onBackspace: () => {
            if (finished) return;
            if (phase === "solve") draft[activeSide] = draft[activeSide].slice(0, -1);
            else checkDraft = checkDraft.slice(0, -1);
            renderActive();
        },
        onClear: () => {
            if (finished) return;
            if (phase === "solve") draft[activeSide] = "";
            else checkDraft = "";
            renderActive();
        }
    });

    function onKeyDown(e) {
        if (!document.body.contains(container) || finished) {
            window.removeEventListener("keydown", onKeyDown);
            return;
        }
        if (e.key === "=" || e.key === "Tab") {
            if (phase === "solve") {
                e.preventDefault();
                activeSide = activeSide === 0 ? 1 : 0;
                renderActive();
            }
        } else if (/^[0-9xX+\-/]$/.test(e.key)) {
            e.preventDefault();
            handleKey(e.key.toLowerCase());
        } else if (e.key === "Backspace") {
            e.preventDefault();
            if (phase === "solve") draft[activeSide] = draft[activeSide].slice(0, -1);
            else checkDraft = checkDraft.slice(0, -1);
            renderActive();
        } else if (e.key === "Enter") {
            e.preventDefault();
            btnValidate.click();
        }
    }
    window.addEventListener("keydown", onKeyDown);

    btnValidate.addEventListener("click", () => {
        if (finished) return;

        if (phase === "check") {
            const num = parseInt(normalizeInput(checkDraft), 10);
            finished = true;
            window.removeEventListener("keydown", onKeyDown);
            btnValidate.classList.add("hidden");
            if (num === task.solutionX) {
                onSuccess(`Perfecte! En substituir x = ${task.solutionX}, la igualtat es compleix exactament.`);
            } else {
                onFail("Comprovació incorrecta", `Has d'escriure el valor obtingut per a la incògnita (${task.solutionX}) per verificar que la igualtat és certa.`);
            }
            return;
        }

        const parsed = parseLinearSides(draft[0], draft[1]);
        if (!parsed.valid) {
            showInlineNote(parsed.reason);
            return;
        }

        const prev = lockedLines[lockedLines.length - 1];
        if (!isEquivalentToSolution(parsed, task.solutionX)) {
            finished = true;
            window.removeEventListener("keydown", onKeyDown);
            btnValidate.classList.add("hidden");
            const diag = diagnoseTransitionError(prev.eq, parsed, task.solutionX);
            renderActive({ leftTex: diag.leftTex, rightTex: diag.rightTex });
            onFail("Error en aquest pas", diag.message);
            return;
        }

        if (parsed.raw === prev.eq.raw) {
            showInlineNote("Aquesta línia és idèntica a l'anterior. Fes un pas nou!");
            return;
        }

        // Comprovació que no posi la solució directament sense cap pas intermedi (sense penalització, carrega variant)
        if (parsed.isSolved && Math.abs(parsed.solvedVal - task.solutionX) < 1e-6 && lockedLines.length === 1) {
            finished = true;
            window.removeEventListener("keydown", onKeyDown);
            btnValidate.classList.add("hidden");
            onFail(
                "Has de fer el procediment pas a pas",
                "No pots escriure la solució directament sense mostrar els passos intermedis. Aquest avís no penalitza el teu rang.",
                { noPenalty: true }
            );
            return;
        }

        lockedLines.push({
            leftRaw: parsed.leftRaw,
            rightRaw: parsed.rightRaw,
            leftTex: sideToTex(parsed.leftRaw),
            rightTex: sideToTex(parsed.rightRaw),
            eq: parsed
        });
        draft[0] = "";
        draft[1] = "";
        activeSide = 0;
        renderHistory();

        if (parsed.isSolved && Math.abs(parsed.solvedVal - task.solutionX) < 1e-6) {
            if (task.needCheck) {
                phase = "check";
                activeRow.classList.add("hidden");
                checkBox.classList.remove("hidden");
                btnLabel.textContent = "Confirmar comprovació";
                renderActive();
            } else {
                finished = true;
                window.removeEventListener("keydown", onKeyDown);
                btnValidate.classList.add("hidden");
                activeRow.classList.add("hidden");
                onSuccess(`Molt ben resolt! La solució correcta és x = ${task.solutionX}.`);
            }
        } else {
            renderActive();
        }
    });

    renderHistory();
    renderActive();
}

// ============================================================================
// NIVELL 16 (META 4 · +0,75 p): WrittenFreeUI (100% lliure, esquerra = dreta)
// ============================================================================
function renderWrittenFreeUI(container, task, { onSuccess, onFail }) {
    const lines = [{ left: "", right: "" }];
    let activeLineIdx = 0;
    let activeSide = 0; // 0 = left, 1 = right
    let locked = false;

    container.innerHTML = `
        <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5 space-y-2.5">
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 rounded-xl bg-zinc-900 text-white shadow-sm text-base sm:text-lg">
                <div class="flex justify-end overflow-x-auto">${renderTex(task.initLeftTex)}</div>
                <span class="font-black text-teal-400 px-1">${renderTex("=")}</span>
                <div class="flex justify-start overflow-x-auto">${renderTex(task.initRightTex)}</div>
            </div>

            <div id="wf-lines" class="space-y-2"></div>

            <div class="flex items-center justify-between pt-1">
                <button type="button" id="btn-wf-add-line" class="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 hover:text-teal-950 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-xl transition-colors cursor-pointer">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                    <span>Afegir línia</span>
                </button>
                <span class="text-[11px] text-stone-400">Escriu tots els passos i prem Comprovar</span>
            </div>
        </div>

        <div id="wf-kbd-host"></div>

        <button type="button" id="btn-wf-check" class="w-full py-3.5 px-6 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-base rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer">
            <i data-lucide="check-circle-2" class="w-5 h-5 text-teal-400"></i>
            <span>Comprovar</span>
        </button>
    `;

    const linesEl = container.querySelector("#wf-lines");
    const btnAddLine = container.querySelector("#btn-wf-add-line");
    const btnCheck = container.querySelector("#btn-wf-check");

    function renderLines(errorInfo = null) {
        linesEl.innerHTML = "";
        lines.forEach((ln, idx) => {
            const isErr = errorInfo && errorInfo.lineIdx === idx;
            const row = document.createElement("div");
            row.className = "flex items-center gap-1.5";

            const isActL = !locked && idx === activeLineIdx && activeSide === 0;
            const isActR = !locked && idx === activeLineIdx && activeSide === 1;

            const leftTex = isErr && errorInfo.leftTex ? errorInfo.leftTex : (ln.left ? sideToTex(ln.left) : "");
            const rightTex = isErr && errorInfo.rightTex ? errorInfo.rightTex : (ln.right ? sideToTex(ln.right) : "");

            row.innerHTML = `
                <span class="math-display text-[11px] font-bold text-stone-400 w-4 shrink-0 text-right">${idx + 1}.</span>
                <div class="flex-1 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                    <button type="button" data-wf-cell="${idx}:0" class="min-h-[44px] px-2.5 py-1.5 rounded-xl border-2 text-base transition-all cursor-pointer flex items-center justify-center overflow-x-auto ${
                        isErr
                            ? "border-rose-500 bg-rose-50"
                            : isActL
                                ? "border-teal-600 bg-white ring-2 ring-teal-500/20 shadow-sm"
                                : "border-stone-200 bg-white/90 hover:border-teal-400"
                    }">
                        ${leftTex ? renderTex(leftTex) : `<span class="text-[11px] font-medium text-stone-400">Esquerra</span>`}
                    </button>
                    <span class="text-lg font-black text-teal-700">${renderTex("=")}</span>
                    <button type="button" data-wf-cell="${idx}:1" class="min-h-[44px] px-2.5 py-1.5 rounded-xl border-2 text-base transition-all cursor-pointer flex items-center justify-center overflow-x-auto ${
                        isErr
                            ? "border-rose-500 bg-rose-50"
                            : isActR
                                ? "border-teal-600 bg-white ring-2 ring-teal-500/20 shadow-sm"
                                : "border-stone-200 bg-white/90 hover:border-teal-400"
                    }">
                        ${rightTex ? renderTex(rightTex) : `<span class="text-[11px] font-medium text-stone-400">Dreta</span>`}
                    </button>
                </div>
                ${
                    !locked && lines.length > 1
                        ? `<button type="button" data-del-line="${idx}" class="p-1 text-stone-400 hover:text-rose-600 rounded-lg transition-colors shrink-0" title="Eliminar línia"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>`
                        : `<span class="w-5 shrink-0"></span>`
                }
            `;

            row.querySelectorAll("[data-wf-cell]").forEach(btn => {
                btn.addEventListener("click", () => {
                    if (locked) return;
                    const [lIdx, sIdx] = btn.dataset.wfCell.split(":").map(Number);
                    activeLineIdx = lIdx;
                    activeSide = sIdx;
                    renderLines();
                });
            });

            const delBtn = row.querySelector("[data-del-line]");
            if (delBtn) {
                delBtn.addEventListener("click", () => {
                    if (locked) return;
                    lines.splice(idx, 1);
                    activeLineIdx = Math.min(activeLineIdx, lines.length - 1);
                    renderLines();
                });
            }

            linesEl.appendChild(row);
        });
        if (window.lucide) window.lucide.createIcons();
    }

    function addLine() {
        if (locked || lines.length >= 8) return;
        lines.push({ left: "", right: "" });
        activeLineIdx = lines.length - 1;
        activeSide = 0;
        renderLines();
    }

    btnAddLine.addEventListener("click", addLine);

    function handleKey(ch) {
        if (locked) return;
        const field = activeSide === 0 ? "left" : "right";
        if (lines[activeLineIdx][field].length < 18) lines[activeLineIdx][field] += ch;
        renderLines();
    }

    mountAlgebraKeyboard(container.querySelector("#wf-kbd-host"), {
        disableX: false,
        disableFrac: false,
        onKey: handleKey,
        onBackspace: () => {
            if (locked) return;
            const field = activeSide === 0 ? "left" : "right";
            lines[activeLineIdx][field] = lines[activeLineIdx][field].slice(0, -1);
            renderLines();
        },
        onClear: () => {
            if (locked) return;
            const field = activeSide === 0 ? "left" : "right";
            lines[activeLineIdx][field] = "";
            renderLines();
        }
    });

    function onKeyDown(e) {
        if (!document.body.contains(container) || locked) {
            window.removeEventListener("keydown", onKeyDown);
            return;
        }
        if (e.key === "=" || e.key === "Tab") {
            e.preventDefault();
            activeSide = activeSide === 0 ? 1 : 0;
            renderLines();
        } else if (/^[0-9xX+\-/]$/.test(e.key)) {
            e.preventDefault();
            handleKey(e.key.toLowerCase());
        } else if (e.key === "Backspace") {
            e.preventDefault();
            const field = activeSide === 0 ? "left" : "right";
            lines[activeLineIdx][field] = lines[activeLineIdx][field].slice(0, -1);
            renderLines();
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (lines[activeLineIdx].left.trim() || lines[activeLineIdx].right.trim()) addLine();
        }
    }
    window.addEventListener("keydown", onKeyDown);

    btnCheck.addEventListener("click", () => {
        if (locked) return;
        const nonEmpty = lines
            .map((ln, idx) => ({ left: ln.left.trim(), right: ln.right.trim(), idx }))
            .filter(o => o.left.length > 0 || o.right.length > 0);
        if (nonEmpty.length === 0) return;

        locked = true;
        window.removeEventListener("keydown", onKeyDown);
        btnCheck.classList.add("hidden");
        btnAddLine.classList.add("hidden");

        let prevEq = parseLinearSides(task.initLeftRaw, task.initRightRaw);
        const parsedSteps = [];

        for (const item of nonEmpty) {
            const parsed = parseLinearSides(item.left, item.right);
            if (!parsed.valid) {
                renderLines({
                    lineIdx: item.idx,
                    leftTex: `\\textcolor{#e11d48}{${sideToTex(item.left)}}`,
                    rightTex: `\\textcolor{#e11d48}{${sideToTex(item.right)}}`
                });
                onFail(`Error de sintaxi a la línia ${item.idx + 1}`, parsed.reason);
                return;
            }
            if (!isEquivalentToSolution(parsed, task.solutionX)) {
                const diag = diagnoseTransitionError(prevEq, parsed, task.solutionX);
                renderLines({ lineIdx: item.idx, leftTex: diag.leftTex, rightTex: diag.rightTex });
                onFail(`Error a la línia ${item.idx + 1}`, diag.message);
                return;
            }
            parsedSteps.push({ ...item, eq: parsed });
            prevEq = parsed;
        }

        const lastStep = parsedSteps[parsedSteps.length - 1];
        if (!lastStep.eq.isSolved || Math.abs(lastStep.eq.solvedVal - task.solutionX) > 1e-6) {
            renderLines({ lineIdx: lastStep.idx });
            onFail("Resolució incompleta", "Els passos escrits són equivalents, però encara no has arribat a aïllar la incògnita (ex: x = resultat o resultat = x).");
            return;
        }

        // Validació que no posi la solució directament (sense penalització, carrega variant)
        const initRaw = `${normalizeInput(task.initLeftRaw)}=${normalizeInput(task.initRightRaw)}`;
        const distinctIntermediate = parsedSteps.slice(0, -1).filter(s => s.eq.raw !== initRaw && !s.eq.isSolved);
        if (distinctIntermediate.length === 0) {
            onFail(
                "Has de fer el procediment pas a pas",
                "No pots escriure la solució directament sense mostrar els passos intermedis. Aquest avís no penalitza el teu rang.",
                { noPenalty: true }
            );
            return;
        }

        onSuccess(`Domini total! Resolució impecable pas a pas amb solució x = ${task.solutionX}.`);
    });

    renderLines();
}
