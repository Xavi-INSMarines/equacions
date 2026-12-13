// ============================================================================
// MÒDUL D'EQUACIONS DE 1r GRAU (NIVELLS 6 AL 15)
// 4 components interactius: BalanceChipsUI, TapErrorUI, DragOrderCardsUI, DraggableTermsUI
// Solucions sempre enteres, sense parèntesis ni incògnites al denominador.
// ============================================================================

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

function formatTermText(term, isFirst) {
    const v = term.coeff;
    if (term.kind === "x") {
        if (v === 1) return isFirst ? "x" : "+x";
        if (v === -1) return "−x";
        return v > 0 ? (isFirst ? `${v}x` : `+${v}x`) : `−${Math.abs(v)}x`;
    }
    return v >= 0 ? (isFirst ? `${v}` : `+${v}`) : `−${Math.abs(v)}`;
}

function formatSignedNum(n) {
    return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function formatAx(a) {
    if (a === 1) return "x";
    if (a === -1) return "-x";
    return `${a}x`;
}

function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
        const t = b;
        b = a % b;
        a = t;
    }
    return a || 1;
}

function formatRatioTex(num, den) {
    if (num % den === 0) return String(num / den);
    const g = gcd(num, den);
    const n = num / g;
    const d = den / g;
    return n < 0 ? `-\\dfrac{${Math.abs(n)}}{${d}}` : `\\dfrac{${n}}{${d}}`;
}

// ----------------------------------------------------------------------------
// GENERADORS PARAMÈTRICS (NIVELLS 6 AL 15) — MAI REPETEIXEN L'EXERCICI ANTERIOR
// ----------------------------------------------------------------------------
export function generateLinearTask(level, lastKey = "", stepIndex = 0) {
    for (let i = 0; i < 12; i++) {
        const task = buildLinearTask(level, stepIndex);
        if (task && task.variantKey !== lastKey) return task;
    }
    return buildLinearTask(level, stepIndex);
}

function buildLinearTask(level, stepIndex = 0) {
    const id = level.id;

    // NIVELL 6: Identificar quina operació manté la igualtat i aïlla x
    if (id === 6) {
        const kind = pick(["add", "sub", "mul"]);
        if (kind === "add") {
            const x = randInt(2, 11), b = randInt(2, 9), c = x + b;
            return {
                ui: "BalanceChipsUI",
                submode: "identify",
                variantKey: `6_add_${b}_${c}`,
                instruction: "Tria l'operació que manté la igualtat i permet aïllar la x:",
                leftTerms: ["x", `+ ${b}`],
                rightTerms: [`${c}`],
                cancelIdx: 1,
                cancelOpType: "addsub",
                cancelChipTex: `- ${b}`,
                cancelChipLabel: `−${b}`,
                resultLeftTex: "x",
                resultRightTex: `${x}`,
                correctId: "sub",
                chips: shuffle([
                    { id: "sub", label: `Restar ${b} als dos membres`, short: `−${b}`, kind: "correct", err: "" },
                    {
                        id: "add",
                        label: `Sumar ${b} als dos membres`,
                        short: `+${b}`,
                        kind: "insufficient",
                        opType: "addsub",
                        opChipTex: `+ ${b}`,
                        newLeftTex: `x + ${2 * b}`,
                        newRightTex: `${c + b}`,
                        err: `L'operació manté la igualtat (obtens x + ${2 * b} = ${c + b}), però no elimina el +${b}. Per aïllar la x cal aplicar l'operació inversa (restar ${b}).`
                    },
                    {
                        id: "div",
                        label: `Dividir entre ${b} els dos membres`,
                        short: `÷${b}`,
                        kind: "insufficient",
                        opType: "div",
                        step1LeftTex: `\\dfrac{x}{${b}} + \\dfrac{${b}}{${b}}`,
                        step1RightTex: `\\dfrac{${c}}{${b}}`,
                        newLeftTex: `\\dfrac{x}{${b}} + 1`,
                        newRightTex: formatRatioTex(c, b),
                        err: `Dividir tots dos membres entre ${b} manté la igualtat, però complica l'equació en lloc d'aïllar la x. Com que el ${b} suma, convé restar ${b}.`
                    },
                    {
                        id: "one",
                        label: `Restar ${b} només a l'esquerra`,
                        short: `−${b} (1 costat)`,
                        kind: "wrong",
                        err: `Si només restes ${b} en un costat trenques la igualtat! Sempre s'ha d'aplicar als dos membres.`
                    }
                ])
            };
        }
        if (kind === "sub") {
            const x = randInt(5, 14), b = randInt(2, 8), c = x - b;
            return {
                ui: "BalanceChipsUI",
                submode: "identify",
                variantKey: `6_sub_${b}_${c}`,
                instruction: "Tria l'operació que manté la igualtat i permet aïllar la x:",
                leftTerms: ["x", `- ${b}`],
                rightTerms: [`${c}`],
                cancelIdx: 1,
                cancelOpType: "addsub",
                cancelChipTex: `+ ${b}`,
                cancelChipLabel: `+${b}`,
                resultLeftTex: "x",
                resultRightTex: `${x}`,
                correctId: "add",
                chips: shuffle([
                    { id: "add", label: `Sumar ${b} als dos membres`, short: `+${b}`, kind: "correct", err: "" },
                    {
                        id: "sub",
                        label: `Restar ${b} als dos membres`,
                        short: `−${b}`,
                        kind: "insufficient",
                        opType: "addsub",
                        opChipTex: `- ${b}`,
                        newLeftTex: `x - ${2 * b}`,
                        newRightTex: `${c - b}`,
                        err: `Restar ${b} als dos membres manté la igualtat (queda x − ${2 * b} = ${c - b}), però no elimina el −${b}. Cal aplicar l'operació inversa (sumar ${b}).`
                    },
                    {
                        id: "mul",
                        label: `Multiplicar per ${b} els dos membres`,
                        short: `·${b}`,
                        kind: "insufficient",
                        opType: "replace",
                        step1LeftTex: `${b} \\cdot x - ${b} \\cdot ${b}`,
                        step1RightTex: `${b} \\cdot ${c}`,
                        newLeftTex: `${b}x - ${b * b}`,
                        newRightTex: `${c * b}`,
                        err: `Multiplicar tots dos membres per ${b} conserva la igualtat (multiplica cada terme), però no aïlla la x. Per cancel·lar −${b} cal sumar ${b}.`
                    },
                    {
                        id: "one",
                        label: `Sumar ${b} només a la dreta`,
                        short: `+${b} (1 costat)`,
                        kind: "wrong",
                        err: `Una igualtat és com una balança: si només sumes ${b} en un membre, trenques la igualtat!`
                    }
                ])
            };
        }
        const a = randInt(2, 6), x = randInt(2, 9), c = a * x;
        return {
            ui: "BalanceChipsUI",
            submode: "identify",
            variantKey: `6_mul_${a}_${c}`,
            instruction: "Tria l'operació que manté la igualtat i permet aïllar la x:",
            leftTerms: [`${a}x`],
            rightTerms: [`${c}`],
            cancelIdx: 0,
            cancelOpType: "div",
            step1LeftTex: `\\dfrac{${a}x}{${a}}`,
            step1RightTex: `\\dfrac{${c}}{${a}}`,
            cancelChipLabel: `÷${a}`,
            resultLeftTex: "x",
            resultRightTex: `${x}`,
            correctId: "div",
            chips: shuffle([
                { id: "div", label: `Dividir entre ${a} els dos membres`, short: `÷${a}`, kind: "correct", err: "" },
                {
                    id: "sub",
                    label: `Restar ${a} als dos membres`,
                    short: `−${a}`,
                    kind: "insufficient",
                    opType: "addsub",
                    opChipTex: `- ${a}`,
                    newLeftTex: `${a}x - ${a}`,
                    newRightTex: `${c - a}`,
                    err: `Restar ${a} als dos membres manté la igualtat (${a}x − ${a} = ${c - a}), però el ${a} multiplica la x, no suma. Per aïllar-la cal dividir entre ${a}.`
                },
                {
                    id: "mul",
                    label: `Multiplicar per ${a} els dos membres`,
                    short: `·${a}`,
                    kind: "insufficient",
                    opType: "replace",
                    step1LeftTex: `${a} \\cdot ${a}x`,
                    step1RightTex: `${a} \\cdot ${c}`,
                    newLeftTex: `${a * a}x`,
                    newRightTex: `${a * c}`,
                    err: `Multiplicar per ${a} manté la igualtat (${a * a}x = ${a * c}), però allunya la x d'estar sola. Cal dividir tots dos membres entre ${a}.`
                },
                {
                    id: "one",
                    label: `Dividir entre ${a} només la dreta`,
                    short: `÷${a} (1 costat)`,
                    kind: "wrong",
                    err: `Si només divideixes un membre entre ${a}, trenques la igualtat! Sempre cal aplicar-ho als dos costats.`
                }
            ])
        };
    }

    // NIVELL 7: Resoldre ax + b = c en 2 passos seguint el procés més senzill
    if (id === 7) {
        const a = randInt(2, 5);
        const x = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
        const b = pick([-10, -8, -6, -4, 4, 6, 8, 10]);
        const c = a * x + b;
        return {
            ui: "BalanceChipsUI",
            submode: "solve2step",
            variantKey: `7_${a}_${b}_${c}`,
            instruction: "Resol l'equació en 2 passos seguint el procés més senzill:",
            a, b, c, x
        };
    }

    // NIVELL 8 (META 2 · +0,25 p): Desafiament de la Balança amb incògnites als dos membres (ax + b = cx + d, nombres aleatoris < 20)
    if (id === 8) {
        const c = randInt(1, 11);
        const diff = randInt(2, Math.min(9, 19 - c));
        const a = c + diff;
        const bChoices = [-16, -15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
        const b = pick(bChoices);
        const validDs = [];
        for (let cand = -18; cand <= 18; cand++) {
            if (cand !== 0 && cand !== b && Math.abs(cand - b) >= 2 && Math.abs(cand - b) <= 19) {
                validDs.push(cand);
            }
        }
        const d = pick(validDs);
        return {
            ui: "BalanceChipsUI",
            submode: "solve3step",
            variantKey: `8_${a}_${b}_${c}_${d}`,
            instruction: "Resol l'equació aplicant operacions als dos membres fins aïllar la x:",
            a, b, c, d, diff
        };
    }

    // NIVELL 9: Identificar quina operació real s'ha executat als dos membres (sense modificar mecànica)
    if (id === 9) {
        const kind = pick(["div", "sub", "add"]);
        if (kind === "div") {
            const a = randInt(2, 7), x = randInt(2, 9), c = a * x;
            return {
                ui: "TapErrorUI",
                submode: "choose-real-op",
                variantKey: `9_div_${a}_${c}`,
                instruction: "Observa aquesta transposició. Quina operació real s'ha executat als dos membres?",
                beforeTex: `${a}x = ${c}`,
                afterTex: `x = \\dfrac{${c}}{${a}}`,
                correctId: "div",
                options: shuffle([
                    { id: "div", label: `Dividir tots dos membres entre ${a}`, err: "" },
                    { id: "sub", label: `Restar ${a} als dos membres`, err: `Si restessis ${a} obtindries ${a}x − ${a} = ${c} − ${a}. Passar el ${a} dividint equival a dividir tots dos membres entre ${a}.` },
                    { id: "mul", label: `Multiplicar tots dos membres per ${a}`, err: `El ${a} apareix al denominador (dividint), no multiplicant.` },
                    { id: "right", label: `Dividir només el membre dret entre ${a}`, err: `Sempre s'aplica als dos membres: a l'esquerra ${a}x / ${a} se simplifica a x.` }
                ])
            };
        }
        if (kind === "sub") {
            const x = randInt(2, 10), b = randInt(2, 9), c = x + b;
            return {
                ui: "TapErrorUI",
                submode: "choose-real-op",
                variantKey: `9_sub_${b}_${c}`,
                instruction: "Observa aquesta transposició. Quina operació real s'ha executat als dos membres?",
                beforeTex: `x + ${b} = ${c}`,
                afterTex: `x = ${c} - ${b}`,
                correctId: "sub",
                options: shuffle([
                    { id: "sub", label: `Restar ${b} als dos membres`, err: "" },
                    { id: "add", label: `Sumar ${b} als dos membres`, err: `El ${b} apareix restant a la dreta perquè hem restat ${b} als dos membres.` },
                    { id: "div", label: `Dividir tots dos membres entre ${b}`, err: `No hi ha cap divisió; hem eliminat el +${b} restant ${b} als dos membres.` },
                    { id: "right", label: `Restar ${b} només al membre dret`, err: `També s'ha restat ${b} al membre esquerre: +${b} − ${b} = 0.` }
                ])
            };
        }
        const x = randInt(5, 13), b = randInt(2, 8), c = x - b;
        return {
            ui: "TapErrorUI",
            submode: "choose-real-op",
            variantKey: `9_add_${b}_${c}`,
            instruction: "Observa aquesta transposició. Quina operació real s'ha executat als dos membres?",
            beforeTex: `x - ${b} = ${c}`,
            afterTex: `x = ${c} + ${b}`,
            correctId: "add",
            options: shuffle([
                { id: "add", label: `Sumar ${b} als dos membres`, err: "" },
                { id: "sub", label: `Restar ${b} als dos membres`, err: `El ${b} ha passat sumant perquè hem sumat ${b} als dos membres.` },
                { id: "mul", label: `Multiplicar tots dos membres per ${b}`, err: `No s'ha multiplicat; s'ha sumat ${b} als dos membres.` },
                { id: "left", label: `Canviar el signe només a la dreta`, err: `El canvi de signe és el resultat de sumar ${b} tant a l'esquerra com a la dreta.` }
            ])
        };
    }

    // NIVELL 10: Primera transposició guiada d'un sol pas (x+b=c, x-b=c, ax=b, x/a=k)
    if (id === 10) {
        const types = ["add", "sub", "mul", "div"];
        const kind = types[stepIndex % 4];
        if (kind === "add") {
            const b = randInt(2, 9), x = randInt(2, 10), c = x + b;
            return {
                ui: "DraggableTermsUI",
                submode: "drag-1step",
                variantKey: `10_add_${b}_${c}`,
                instruction: "Arrossega (o fes doble clic a) la fitxa numèrica cap a l'altre costat de l'igual i confirma el seu nou signe:",
                stayLeftTex: "x",
                moveChipTex: `+ ${b}`,
                rightBaseTex: `${c}`,
                isFractionLeft: false,
                confirmPrompt: `En passar +${b} a l'altre membre, com queda?`,
                options: shuffle([
                    { id: "ok", labelTex: `- ${b}`, resultRightTex: `${c} - ${b}`, ok: true },
                    { id: "e1", labelTex: `+ ${b}`, ok: false, err: `Has passat +${b} sense canviar-li el signe! Com que suma, passa restant (−${b}).` },
                    { id: "e2", labelTex: `\\div ${b}`, ok: false, err: `El ${b} estava sumant, no multiplicant. Ha de passar restant (−${b}).` }
                ]),
                finalTex: `x = ${c} - ${b} = ${x}`
            };
        }
        if (kind === "sub") {
            const b = randInt(2, 9), x = randInt(b + 2, b + 11), c = x - b;
            return {
                ui: "DraggableTermsUI",
                submode: "drag-1step",
                variantKey: `10_sub_${b}_${c}`,
                instruction: "Arrossega (o fes doble clic a) la fitxa numèrica cap a l'altre costat de l'igual i confirma el seu nou signe:",
                stayLeftTex: "x",
                moveChipTex: `- ${b}`,
                rightBaseTex: `${c}`,
                isFractionLeft: false,
                confirmPrompt: `En passar −${b} a l'altre membre, com queda?`,
                options: shuffle([
                    { id: "ok", labelTex: `+ ${b}`, resultRightTex: `${c} + ${b}`, ok: true },
                    { id: "e1", labelTex: `- ${b}`, ok: false, err: `Has passat −${b} sense canviar-li el signe! Com que resta, passa sumant (+${b}).` },
                    { id: "e2", labelTex: `\\cdot ${b}`, ok: false, err: `El ${b} estava restant, no dividint. Ha de passar sumant (+${b}).` }
                ]),
                finalTex: `x = ${c} + ${b} = ${x}`
            };
        }
        if (kind === "mul") {
            const a = randInt(2, 7), x = randInt(2, 9), b = a * x;
            return {
                ui: "DraggableTermsUI",
                submode: "drag-1step",
                variantKey: `10_mul_${a}_${b}`,
                instruction: "Arrossega (o fes doble clic al) coeficient que multiplica la x cap a l'altre costat de l'igual:",
                stayLeftTex: "x",
                moveChipTex: `${a}`,
                moveChipBefore: true,
                rightBaseTex: `${b}`,
                isFractionLeft: false,
                confirmPrompt: `El ${a} multiplica la x. En passar-lo a l'altre membre, què fa?`,
                options: shuffle([
                    { id: "ok", labelTex: `\\div ${a}`, resultRightTex: `\\dfrac{${b}}{${a}}`, ok: true },
                    { id: "e1", labelTex: `- ${a}`, ok: false, err: `El ${a} està multiplicant la x (${a}·x), no sumant. Ha de passar dividint (÷ ${a}).` },
                    { id: "e2", labelTex: `\\cdot ${a}`, ok: false, err: `Ja estava multiplicant! En canviar de membre passa fent l'operació inversa (dividint entre ${a}).` }
                ]),
                finalTex: `x = \\dfrac{${b}}{${a}} = ${x}`
            };
        }
        const a = randInt(2, 6), k = randInt(2, 8), x = a * k;
        return {
            ui: "DraggableTermsUI",
            submode: "drag-1step",
            variantKey: `10_div_${a}_${k}`,
            instruction: "Arrossega (o fes doble clic al) denominador que divideix la x cap a l'altre costat de l'igual:",
            stayLeftTex: "x",
            moveChipTex: `${a}`,
            rightBaseTex: `${k}`,
            isFractionLeft: true,
            confirmPrompt: `El ${a} divideix la x. En passar-lo a l'altre membre, què fa?`,
            options: shuffle([
                { id: "ok", labelTex: `\\cdot ${a}`, resultRightTex: `${k} \\cdot ${a}`, ok: true },
                { id: "e1", labelTex: `\\div ${a}`, ok: false, err: `Ja estava dividint! En passar a l'altre membre fa l'operació inversa (multiplicar per ${a}).` },
                { id: "e2", labelTex: `+ ${a}`, ok: false, err: `El ${a} estava dividint la x, no restant. Ha de passar multiplicant (· ${a}).` }
            ]),
            finalTex: `x = ${k} \\cdot ${a} = ${x}`
        };
    }

    // NIVELL 11 (mogut des de l'antic Nivell 12): Ordenar els 4 passos (DragOrderCardsUI)
    if (id === 11) {
        const a = randInt(2, 6);
        const x = randInt(2, 9);
        const isAdd = pick([true, false]);
        const b = randInt(2, 10);
        const c = isAdd ? a * x + b : a * x - b;
        const rhs = a * x;

        const orderedSteps = [
            { id: "s0", tex: isAdd ? `${a}x + ${b} = ${c}` : `${a}x - ${b} = ${c}`, caption: "Equació inicial" },
            { id: "s1", tex: isAdd ? `${a}x = ${c} - ${b}` : `${a}x = ${c} + ${b}`, caption: "Transposar el terme independent" },
            { id: "s2", tex: `${a}x = ${rhs}`, caption: "Reduir els termes semblants" },
            { id: "s3", tex: `x = \\dfrac{${rhs}}{${a}} = ${x}`, caption: "Aïllar la incògnita x" }
        ];

        let shuffled = shuffle(orderedSteps);
        if (shuffled.every((s, idx) => s.id === orderedSteps[idx].id)) {
            [shuffled[0], shuffled[2]] = [shuffled[2], shuffled[0]];
        }

        return {
            ui: "DragOrderCardsUI",
            variantKey: `11_${a}_${b}_${c}`,
            instruction: "Ordena de dalt a baix els 4 passos per resoldre l'equació correctament:",
            orderedSteps,
            initialSteps: shuffled,
            explanation: "L'ordre estàndard és: 1r equació inicial, 2n transposar el terme independent canviant el signe, 3r reduir el membre dret, i 4t dividir per aïllar la x."
        };
    }

    // NIVELL 12 (META 3 · +0,50 p): Caçador d'errors PROGRESSIU (1/4 signe, 2/4 despeje, 3/4 i 4/4 x als dos membres)
    if (id === 12) {
        // Activitat 1/4: Error de signe en transposar un terme independent en ax ± b = c
        if (stepIndex === 0) {
            const isAdd = pick([true, false]);
            const a = randInt(2, 5), x = randInt(2, 7), b = randInt(3, 9);
            const c = isAdd ? a * x + b : a * x - b;
            const badOp = isAdd ? `+ ${b}` : `- ${b}`;
            const goodOp = isAdd ? `−${b}` : `+${b}`;
            return {
                ui: "TapErrorUI",
                submode: "tap-error",
                variantKey: `12_s0_${isAdd ? "p" : "m"}_${a}_${b}_${c}`,
                instruction: "Toca directament el terme o operació on es comet el primer error:",
                errorTokenId: "err_tok",
                errorExplanation: `Has detectat l'error! En passar ${isAdd ? `+${b}` : `−${b}`} a l'altre membre, NO se li ha canviat el signe (havia de passar com ${goodOp}).`,
                wrongTapExplanation: `Aquest pas és correcte. Fixa't a la línia 2: el terme independent ha passat a la dreta sense canviar el signe (${badOp} en lloc de ${goodOp}).`,
                lines: [
                    { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: isAdd ? `+ ${b}` : `- ${b}` }], right: [{ id: "l0_3", tex: `${c}` }] },
                    { left: [{ id: "l1_1", tex: `${a}x` }], right: [{ id: "l1_2", tex: `${c}` }, { id: "err_tok", tex: badOp }] },
                    { left: [{ id: "l2_1", tex: `${a}x` }], right: [{ id: "l2_2", tex: `${isAdd ? c + b : c - b}` }] }
                ]
            };
        }

        // Activitat 2/4: Error en aïllar la incògnita en ax = b (passar restant, multiplicant o dividir només un terme)
        if (stepIndex === 1) {
            const sub = pick(["sub", "mul", "divone"]);
            if (sub === "sub") {
                const a = randInt(2, 5), x = randInt(2, 7), b = randInt(2, 8), c = a * x + b;
                const rhs = c - b;
                return {
                    ui: "TapErrorUI",
                    submode: "tap-error",
                    variantKey: `12_s1_sub_${a}_${b}_${c}`,
                    instruction: "Toca directament el terme o operació on es comet el primer error:",
                    errorTokenId: "err_tok",
                    errorExplanation: `Correcte! El ${a} multiplicava la x, però a l'últim pas s'ha passat restant (−${a}) en lloc de dividint.`,
                    wrongTapExplanation: `Les dues primeres línies són correctes. L'error és a la línia 3: el ${a} multiplica la x i s'ha passat restant (−${a}) en lloc de dividint.`,
                    lines: [
                        { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: `+ ${b}` }], right: [{ id: "l0_3", tex: `${c}` }] },
                        { left: [{ id: "l1_1", tex: `${a}x` }], right: [{ id: "l1_2", tex: `${rhs}` }] },
                        { left: [{ id: "l2_1", tex: `x` }], right: [{ id: "err_tok", tex: `${rhs} - ${a}` }] }
                    ]
                };
            }
            if (sub === "mul") {
                const a = randInt(2, 5), x = randInt(2, 7), b = randInt(2, 8), c = a * x - b;
                const rhs = c + b;
                return {
                    ui: "TapErrorUI",
                    submode: "tap-error",
                    variantKey: `12_s1_mul_${a}_${b}_${c}`,
                    instruction: "Toca directament el terme o operació on es comet el primer error:",
                    errorTokenId: "err_tok",
                    errorExplanation: `Molt bé! El ${a} estava multiplicant la x, així que havia de passar dividint (${rhs}/${a}), no multiplicant (${rhs}·${a}).`,
                    wrongTapExplanation: `L'error és a la línia 3: el ${a} multiplica la x i s'ha passat multiplicant (·${a}) en lloc de dividint.`,
                    lines: [
                        { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: `- ${b}` }], right: [{ id: "l0_3", tex: `${c}` }] },
                        { left: [{ id: "l1_1", tex: `${a}x` }], right: [{ id: "l1_2", tex: `${rhs}` }] },
                        { left: [{ id: "l2_1", tex: `x` }], right: [{ id: "err_tok", tex: `${rhs} \\cdot ${a}` }] }
                    ]
                };
            }
            const a = randInt(2, 4), x = randInt(2, 6), b = randInt(2, 8), c = a * x + b;
            return {
                ui: "TapErrorUI",
                submode: "tap-error",
                variantKey: `12_s1_divone_${a}_${b}_${c}`,
                instruction: "Toca directament el terme o operació on es comet el primer error:",
                errorTokenId: "err_tok",
                errorExplanation: `Exacte! S'ha dividit ${a}x entre ${a} deixant +${b} sense dividir ni transposar abans.`,
                wrongTapExplanation: `Mira la línia 2: s'ha dividit només el terme ${a}x i el membre dret, deixant +${b} sense dividir.`,
                lines: [
                    { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: `+ ${b}` }], right: [{ id: "l0_3", tex: `${c}` }] },
                    { left: [{ id: "l1_1", tex: `x` }, { id: "err_tok", tex: `+ ${b}` }], right: [{ id: "l1_2", tex: `\\dfrac{${c}}{${a}}` }] },
                    { left: [{ id: "l2_1", tex: `x` }], right: [{ id: "l2_2", tex: `\\dfrac{${c}}{${a}} - ${b}` }] }
                ]
            };
        }

        // Activitats 3/4 i 4/4: Error en agrupar termes amb x o independents en ax ± b = cx + d
        const flipXError = stepIndex === 2;
        const c = randInt(1, 3), diff = randInt(2, 4), a = c + diff, x = randInt(2, 6), b = randInt(2, 8);
        const cStr = c === 1 ? "x" : `${c}x`;
        if (flipXError) {
            const d = diff * x - b;
            return {
                ui: "TapErrorUI",
                submode: "tap-error",
                variantKey: `12_s2_x_${a}_${b}_${c}_${d}`,
                instruction: "Toca directament el terme o operació on es comet el primer error:",
                errorTokenId: "err_tok",
                errorExplanation: `Exacte! En passar ${cStr} del membre dret a l'esquerre, havia de canviar de signe (−${cStr}), no sumar-se (+${cStr}).`,
                wrongTapExplanation: `L'error és a la línia 2: el terme ${cStr} ha passat a l'esquerra sense canviar de signe (+${cStr} en lloc de −${cStr}).`,
                lines: [
                    { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: `- ${b}` }], right: [{ id: "l0_3", tex: cStr }, { id: "l0_4", tex: `+ ${Math.abs(d)}` }] },
                    { left: [{ id: "l1_1", tex: `${a}x` }, { id: "err_tok", tex: `+ ${cStr}` }], right: [{ id: "l1_2", tex: `${Math.abs(d)}` }, { id: "l1_3", tex: `+ ${b}` }] },
                    { left: [{ id: "l2_1", tex: `${a + c}x` }], right: [{ id: "l2_2", tex: `${Math.abs(d) + b}` }] }
                ]
            };
        }
        const d = diff * x - b;
        return {
            ui: "TapErrorUI",
            submode: "tap-error",
            variantKey: `12_s3_const_${a}_${b}_${c}_${d}`,
            instruction: "Toca directament el terme o operació on es comet el primer error:",
            errorTokenId: "err_tok",
            errorExplanation: `Molt ben vist! En passar −${b} al membre dret, havia de canviar de signe (+${b}), però s'ha deixat restant (−${b}).`,
            wrongTapExplanation: `L'error és a la línia 2: el terme −${b} del membre esquerre ha passat a la dreta sense canviar de signe (−${b} en lloc de +${b}).`,
            lines: [
                { left: [{ id: "l0_1", tex: `${a}x` }, { id: "l0_2", tex: `- ${b}` }], right: [{ id: "l0_3", tex: cStr }, { id: "l0_4", tex: `+ ${Math.abs(d)}` }] },
                { left: [{ id: "l1_1", tex: `${a}x` }, { id: "l1_2", tex: `- ${cStr}` }], right: [{ id: "l1_3", tex: `${Math.abs(d)}` }, { id: "err_tok", tex: `- ${b}` }] },
                { left: [{ id: "l2_1", tex: `${diff}x` }], right: [{ id: "l2_2", tex: `${Math.abs(d) - b}` }] }
            ]
        };
    }

    // NIVELL 13: Pas a pas guiat (seleccionar la transformació següent correcta)
    if (id === 13) {
        const kind = pick(["const_add", "const_sub", "two_sides"]);
        if (kind === "const_add") {
            const a = randInt(2, 6), x = randInt(2, 8), b = randInt(2, 10), c = a * x + b;
            return {
                ui: "TapErrorUI",
                submode: "next-step",
                variantKey: `13_add_${a}_${b}_${c}`,
                instruction: "Quina és la transformació següent correcta per avançar en aquesta equació?",
                eqTex: `${a}x + ${b} = ${c}`,
                correctId: "ok",
                options: shuffle([
                    { id: "ok", tex: `${a}x = ${c} - ${b}`, err: "" },
                    { id: "e1", tex: `${a}x = ${c} + ${b}`, err: `En passar +${b} a l'altre membre, ha de canviar de signe (−${b}).` },
                    { id: "e2", tex: `${a + b}x = ${c}`, err: `No pots sumar ${a}x i +${b} perquè no són termes semblants.` },
                    { id: "e3", tex: `x + ${b} = \\dfrac{${c}}{${a}}`, err: `No pots dividir només el ${a}x i la dreta deixant el +${b} sense dividir. Primer transposa el +${b}.` }
                ])
            };
        }
        if (kind === "const_sub") {
            const a = randInt(2, 6), x = randInt(2, 8), b = randInt(2, 9), c = a * x - b;
            return {
                ui: "TapErrorUI",
                submode: "next-step",
                variantKey: `13_sub_${a}_${b}_${c}`,
                instruction: "Quina és la transformació següent correcta per avançar en aquesta equació?",
                eqTex: `${a}x - ${b} = ${c}`,
                correctId: "ok",
                options: shuffle([
                    { id: "ok", tex: `${a}x = ${c} + ${b}`, err: "" },
                    { id: "e1", tex: `${a}x = ${c} - ${b}`, err: `Com que −${b} resta a l'esquerra, passa a la dreta sumant (+${b}).` },
                    { id: "e2", tex: `x = ${c} + ${b} - ${a}`, err: `El ${a} multiplica la x, no suma. A més, primer cal transposar i reduir els nombres.` },
                    { id: "e3", tex: `${a - b}x = ${c}`, err: `No es pot restar un nombre sol (−${b}) a un terme amb x (${a}x).` }
                ])
            };
        }
        const c = randInt(1, 3), diff = randInt(2, 4), a = c + diff, x = randInt(2, 7), b = randInt(2, 8);
        const d = diff * x + b;
        const cStr = c === 1 ? "x" : `${c}x`;
        return {
            ui: "TapErrorUI",
            submode: "next-step",
            variantKey: `13_2s_${a}_${c}_${b}_${d}`,
            instruction: "Quina és la transformació següent correcta per agrupar els termes?",
            eqTex: `${a}x + ${b} = ${cStr} + ${d}`,
            correctId: "ok",
            options: shuffle([
                { id: "ok", tex: `${a}x - ${cStr} = ${d} - ${b}`, err: "" },
                { id: "e1", tex: `${a}x + ${cStr} = ${d} - ${b}`, err: `En passar +${cStr} a l'esquerra ha de canviar de signe (−${cStr}).` },
                { id: "e2", tex: `${a}x - ${cStr} = ${d} + ${b}`, err: `En passar +${b} a la dreta ha de canviar de signe (−${b}).` },
                { id: "e3", tex: `${a + b}x = ${c + d}x`, err: `No pots sumar termes amb x amb nombres independents.` }
            ])
        };
    }

    // NIVELL 14 (META 4 · isGoal: true): Resolució lliure pas a pas d'equacions ax + b = c (DraggableTermsUI)
    if (id === 14) {
        const a = randInt(2, 6);
        const x = pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
        const b = pick([-9, -7, -5, -4, -3, 3, 4, 5, 7, 9]);
        const c = a * x + b;
        return {
            ui: "DraggableTermsUI",
            submode: "free-solve",
            variantKey: `14_${a}_${b}_${c}`,
            instruction: "Resol pas a pas: arrossega (o mou) els termes, toca dos termes semblants per fusionar-los i finalment divideix per aïllar x.",
            initialLeft: [
                { id: "lx1", kind: "x", coeff: a },
                { id: "lc1", kind: "const", coeff: b }
            ],
            initialRight: [
                { id: "rc1", kind: "const", coeff: c }
            ],
            solutionX: x
        };
    }

    // NIVELL 15 (META 5 · isGoal: true): Resolució lliure pas a pas d'equacions ax + b = cx + d (DraggableTermsUI)
    const c = randInt(1, 3);
    const diff = randInt(2, 4);
    const a = c + diff;
    const x = pick([-4, -3, -2, 2, 3, 4, 5, 6]);
    const b = pick([-8, -6, -4, -3, 3, 4, 5, 7]);
    const d = diff * x + b;
    return {
        ui: "DraggableTermsUI",
        submode: "free-solve",
        variantKey: `15_${a}_${b}_${c}_${d}`,
        instruction: "1r agrupa les x en un membre, 2n agrupa els nombres a l'altre, 3r toca termes semblants per reduir-los i 4t aïlla la x.",
        initialLeft: [
            { id: "lx1", kind: "x", coeff: a },
            { id: "lc1", kind: "const", coeff: b }
        ],
        initialRight: [
            { id: "rx1", kind: "x", coeff: c },
            { id: "rc1", kind: "const", coeff: d }
        ],
        solutionX: x
    };
}

// ----------------------------------------------------------------------------
// MUNTADOR DELS 4 COMPONENTS INTERACTIUS
// ----------------------------------------------------------------------------
export function mountLinearUI(container, task, { onSuccess, onFail }) {
    container.innerHTML = "";
    if (task.ui === "PlaceholderUI") {
        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-8 text-center space-y-2">
                <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white border border-stone-200 text-stone-400 mb-1">
                    <i data-lucide="construction" class="w-6 h-6"></i>
                </div>
                <h4 class="text-base font-extrabold text-zinc-900">Nivell en preparació</h4>
                <p class="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto">Aquest nivell encara està buit. Properament afegirem el contingut definitiu.</p>
            </div>
        `;
    } else if (task.ui === "BalanceChipsUI") {
        renderBalanceChipsUI(container, task, { onSuccess, onFail });
    } else if (task.ui === "TapErrorUI") {
        renderTapErrorUI(container, task, { onSuccess, onFail });
    } else if (task.ui === "DragOrderCardsUI") {
        renderDragOrderCardsUI(container, task, { onSuccess, onFail });
    } else if (task.ui === "DraggableTermsUI") {
        renderDraggableTermsUI(container, task, { onSuccess, onFail });
    }
    if (window.lucide) window.lucide.createIcons();
}

// ============================================================================
// COMPONENT 1: BalanceChipsUI (Nivells 6, 7, 8)
// ============================================================================
function renderBalanceChipsUI(container, task, { onSuccess, onFail }) {
    if (task.submode === "identify") {
        const initLeftTex = task.leftTerms.join(" ");
        const initRightTex = task.rightTerms.join(" ");

        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5">
                <div id="bal-steps-stack" class="space-y-2.5">
                    <div id="bal-line-0" class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div class="flex items-center justify-end">
                            <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(initLeftTex)}</span>
                        </div>
                        <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                        <div class="flex items-center justify-start">
                            <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(initRightTex)}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div id="bal-chips" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"></div>
        `;

        const stackEl = container.querySelector("#bal-steps-stack");
        const chipsWrap = container.querySelector("#bal-chips");
        let locked = false;

        function appendEquationLine(leftTex, rightTex, tone = "step") {
            // Atenuem suaument les línies anteriors perquè destaqui la nova
            Array.from(stackEl.children).forEach(el => {
                el.classList.add("opacity-65");
            });

            const pillCls = tone === "success"
                ? "bg-teal-50 border-2 border-teal-600 text-teal-950 shadow-sm term-merge-anim"
                : tone === "warning"
                    ? "bg-amber-50 border-2 border-amber-400 text-amber-950 shadow-sm term-merge-anim"
                    : "bg-amber-50/80 border border-amber-300 text-amber-950 shadow-sm fade-in";

            const line = document.createElement("div");
            line.className = "grid grid-cols-[1fr_auto_1fr] items-center gap-3 transition-opacity duration-300";
            line.innerHTML = `
                <div class="flex items-center justify-end">
                    <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(leftTex)}</span>
                </div>
                <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                <div class="flex items-center justify-start">
                    <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(rightTex)}</span>
                </div>
            `;
            stackEl.appendChild(line);
        }

        task.chips.forEach(chip => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border-2 border-stone-200 bg-white hover:border-teal-600 hover:bg-teal-50/50 text-left transition-all cursor-pointer active:scale-[0.99]";
            btn.innerHTML = `
                <span class="text-xs sm:text-sm font-bold text-zinc-800">${chip.label}</span>
                <span class="math-display text-xs font-extrabold px-2.5 py-1 rounded-lg bg-stone-100 text-teal-800 shrink-0">${chip.short}</span>
            `;
            btn.addEventListener("click", () => {
                if (locked) return;
                locked = true;

                if (chip.id === task.correctId) {
                    btn.className = "flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border-2 border-teal-600 bg-teal-50 text-left";

                    // Línia 2: operació aplicada als dos membres
                    const opLeft = task.cancelOpType === "div" ? task.step1LeftTex : `${initLeftTex} ${task.cancelChipTex}`;
                    const opRight = task.cancelOpType === "div" ? task.step1RightTex : `${initRightTex} ${task.cancelChipTex}`;
                    appendEquationLine(opLeft, opRight, "step");

                    // Línia 3 (després d'una pausa): resultat simplificat
                    setTimeout(() => {
                        appendEquationLine(task.resultLeftTex, task.resultRightTex, "success");
                    }, 1250);

                    setTimeout(() => {
                        onSuccess(`Correcte! En aplicar ${task.cancelChipLabel} als dos membres obtenim ${task.resultLeftTex} = ${task.resultRightTex}.`);
                    }, 2050);
                } else if (chip.kind === "insufficient") {
                    btn.className = "flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border-2 border-amber-400 bg-amber-50 text-left";

                    // Línia 2: operació aplicada als dos membres
                    const opLeft = (chip.opType === "div" || chip.opType === "replace") ? chip.step1LeftTex : `${initLeftTex} ${chip.opChipTex}`;
                    const opRight = (chip.opType === "div" || chip.opType === "replace") ? chip.step1RightTex : `${initRightTex} ${chip.opChipTex}`;
                    appendEquationLine(opLeft, opRight, "step");

                    // Línia 3: resultat simplificat (encara sense aïllar x)
                    setTimeout(() => {
                        appendEquationLine(chip.newLeftTex, chip.newRightTex, "warning");
                    }, 1250);

                    setTimeout(() => {
                        onFail("Operació vàlida, però insuficient", chip.err, { severity: "warning" });
                    }, 2050);
                } else {
                    btn.className = "flex items-center justify-between gap-2 px-4 py-3.5 rounded-2xl border-2 border-rose-400 bg-rose-50 text-left";
                    onFail("Operació incorrecta", chip.err, { severity: "error" });
                }
            });
            chipsWrap.appendChild(btn);
        });
        return;
    }

    if (task.submode === "complete") {
        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-5">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div class="flex items-center justify-end">
                        <span class="math-display text-lg sm:text-xl font-bold px-3.5 py-2 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${task.leftDisplay}</span>
                    </div>
                    <span class="math-display text-xl font-black text-teal-700 px-1">=</span>
                    <div class="flex items-center justify-start gap-2">
                        <span class="math-display text-lg sm:text-xl font-bold px-3 py-2 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${task.rightBase}</span>
                        <span id="bal-slot" class="math-display text-lg font-extrabold px-3 py-2 rounded-xl border-2 border-dashed border-teal-500 bg-teal-50/60 text-teal-800">?</span>
                    </div>
                </div>
            </div>
            <div id="bal-chips" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5"></div>
        `;

        const chipsWrap = container.querySelector("#bal-chips");
        const slotEl = container.querySelector("#bal-slot");
        let locked = false;

        task.chips.forEach(chip => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "math-display py-3.5 px-4 rounded-2xl border-2 border-stone-200 bg-white hover:border-teal-600 hover:bg-teal-50/50 text-base font-extrabold text-zinc-900 transition-all cursor-pointer active:scale-95";
            btn.textContent = chip.label;
            btn.addEventListener("click", () => {
                if (locked) return;
                locked = true;
                slotEl.textContent = chip.label;
                if (chip.id === task.correctId) {
                    slotEl.className = "math-display text-lg font-extrabold px-3 py-2 rounded-xl border-2 border-teal-600 bg-teal-600 text-white term-merge-anim";
                    setTimeout(() => {
                        onSuccess(`Perfecte! En simplificar (${task.cancelDisplay}) queda ${task.resultEq}.`);
                    }, 480);
                } else {
                    slotEl.className = "math-display text-lg font-extrabold px-3 py-2 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-800";
                    onFail("No manté la igualtat", chip.err);
                }
            });
            chipsWrap.appendChild(btn);
        });
        return;
    }

    // submode === "solve3step" (Nivell 8 · Meta 2): ax + b = cx + d flexible (sense pistes d'operació, accepta qualsevol ordre vàlid)
    if (task.submode === "solve3step") {
        let lx = task.a;
        let lc = task.b;
        let rx = task.c;
        let rc = task.d;

        function fmtSide(xCoeff, cVal) {
            if (xCoeff === 0 && cVal === 0) return "0";
            if (xCoeff === 0) return `${cVal}`;
            const xPart = formatAx(xCoeff);
            if (cVal === 0) return xPart;
            return `${xPart} ${cVal > 0 ? `+ ${cVal}` : `- ${Math.abs(cVal)}`}`;
        }

        function fmtDivSide(xCoeff, cVal, div) {
            const parts = [];
            if (xCoeff !== 0) {
                const absX = Math.abs(xCoeff) === 1 ? "x" : `${Math.abs(xCoeff)}x`;
                parts.push({ neg: xCoeff < 0, tex: `\\dfrac{${absX}}{${div}}` });
            }
            if (cVal !== 0) {
                parts.push({ neg: cVal < 0, tex: `\\dfrac{${Math.abs(cVal)}}{${div}}` });
            }
            if (parts.length === 0) return `\\dfrac{0}{${div}}`;
            return parts.map((p, i) => (i === 0 ? (p.neg ? `-${p.tex}` : p.tex) : (p.neg ? `- ${p.tex}` : `+ ${p.tex}`))).join(" ");
        }

        function fmtDivSimplified(xCoeff, cVal, div) {
            const parts = [];
            if (xCoeff !== 0) {
                const ratio = formatRatioTex(Math.abs(xCoeff), div);
                const tex = ratio === "1" ? "x" : `${ratio}x`;
                parts.push({ neg: xCoeff < 0, tex });
            }
            if (cVal !== 0) {
                parts.push({ neg: cVal < 0, tex: formatRatioTex(Math.abs(cVal), div) });
            }
            if (parts.length === 0) return "0";
            return parts.map((p, i) => (i === 0 ? (p.neg ? `-${p.tex}` : p.tex) : (p.neg ? `- ${p.tex}` : `+ ${p.tex}`))).join(" ");
        }

        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5">
                <div id="s8-steps-stack" class="space-y-2.5">
                    <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div class="flex items-center justify-end">
                            <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(fmtSide(lx, lc))}</span>
                        </div>
                        <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                        <div class="flex items-center justify-start">
                            <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(fmtSide(rx, rc))}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div id="s8-chips" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5"></div>
        `;

        const stackEl = container.querySelector("#s8-steps-stack");
        const chipsWrap = container.querySelector("#s8-chips");

        function appendLine8(leftTex, rightTex, tone = "step") {
            Array.from(stackEl.children).forEach(el => el.classList.add("opacity-60"));
            const pillCls = tone === "success"
                ? "bg-teal-50 border-2 border-teal-600 text-teal-950 shadow-sm term-merge-anim"
                : tone === "warning"
                    ? "bg-amber-50 border-2 border-amber-400 text-amber-950 shadow-sm term-merge-anim"
                    : "bg-amber-50/80 border border-amber-300 text-amber-950 shadow-sm fade-in";

            const line = document.createElement("div");
            line.className = "grid grid-cols-[1fr_auto_1fr] items-center gap-3 transition-opacity duration-300";
            line.innerHTML = `
                <div class="flex items-center justify-end">
                    <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(leftTex)}</span>
                </div>
                <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                <div class="flex items-center justify-start">
                    <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(rightTex)}</span>
                </div>
            `;
            stackEl.appendChild(line);
        }

        function drawChips8() {
            const curLeft = fmtSide(lx, lc);
            const curRight = fmtSide(rx, rc);
            const rxTerm = rx === 1 ? "x" : `${rx}x`;
            const absLc = Math.abs(lc);
            const absRc = Math.abs(rc);
            const diffX = lx - rx;

            let chipDefs = [];
            if (rx !== 0 && lc !== 0) {
                const neededB = -lc;
                chipDefs = shuffle([
                    { id: "sub_rx", tex: `- ${rxTerm}`, kind: "xop", val: -rx, good: true },
                    { id: "inv_lc", tex: neededB > 0 ? `+ ${absLc}` : `- ${absLc}`, kind: "cop", val: neededB, good: true },
                    { id: "add_rx", tex: `+ ${rxTerm}`, kind: "xop", val: rx, good: false },
                    { id: "div_d", tex: `\\div ${diffX}`, kind: "div", val: diffX, good: false }
                ]);
            } else if (rx === 0 && lc !== 0) {
                const neededB = -lc;
                chipDefs = shuffle([
                    { id: "inv_lc", tex: neededB > 0 ? `+ ${absLc}` : `- ${absLc}`, kind: "cop", val: neededB, good: true },
                    { id: "same_lc", tex: lc > 0 ? `+ ${absLc}` : `- ${absLc}`, kind: "cop", val: lc, good: false },
                    { id: "div_lx", tex: `\\div ${lx}`, kind: "div", val: lx, good: false },
                    { id: "mul_lx", tex: `\\cdot ${lx}`, kind: "mul", val: lx, good: false }
                ]);
            } else if (rx !== 0 && lc === 0) {
                const wrongRc = rc !== 0 ? -rc : 2;
                chipDefs = shuffle([
                    { id: "sub_rx", tex: `- ${rxTerm}`, kind: "xop", val: -rx, good: true },
                    { id: "add_rx", tex: `+ ${rxTerm}`, kind: "xop", val: rx, good: false },
                    { id: "div_d", tex: `\\div ${diffX}`, kind: "div", val: diffX, good: false },
                    { id: "move_rc", tex: wrongRc > 0 ? `+ ${Math.abs(wrongRc)}` : `- ${Math.abs(wrongRc)}`, kind: "cop", val: wrongRc, good: false }
                ]);
            } else {
                // lx·x = rc -> aïllar x
                chipDefs = shuffle([
                    { id: "div_lx", tex: `\\div ${lx}`, kind: "div", val: lx, good: true },
                    { id: "mul_lx", tex: `\\cdot ${lx}`, kind: "mul", val: lx, good: false },
                    { id: "sub_lx", tex: `- ${lx}`, kind: "cop", val: -lx, good: false },
                    { id: "add_lx", tex: `+ ${lx}`, kind: "cop", val: lx, good: false }
                ]);
            }

            chipsWrap.innerHTML = "";
            let locked = false;

            chipDefs.forEach(ch => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "py-3.5 px-4 rounded-2xl border-2 border-stone-200 bg-white hover:border-teal-600 hover:bg-teal-50/50 text-base font-extrabold text-zinc-900 transition-all cursor-pointer active:scale-95 flex items-center justify-center";
                btn.innerHTML = renderTex(ch.tex);

                btn.addEventListener("click", () => {
                    if (locked) return;
                    locked = true;

                    if (ch.good) {
                        btn.classList.add("border-teal-600", "bg-teal-50");
                        if (ch.kind === "xop") {
                            appendLine8(`${curLeft} ${ch.tex}`, `${curRight} ${ch.tex}`, "step");
                            lx += ch.val;
                            rx += ch.val;
                            setTimeout(() => {
                                appendLine8(fmtSide(lx, lc), fmtSide(rx, rc), "success");
                                drawChips8();
                            }, 1250);
                        } else if (ch.kind === "cop") {
                            appendLine8(`${curLeft} ${ch.tex}`, `${curRight} ${ch.tex}`, "step");
                            lc += ch.val;
                            rc += ch.val;
                            setTimeout(() => {
                                appendLine8(fmtSide(lx, lc), fmtSide(rx, rc), "success");
                                drawChips8();
                            }, 1250);
                        } else if (ch.kind === "div") {
                            const finalTex = formatRatioTex(rc, lx);
                            appendLine8(`\\dfrac{${lx}x}{${lx}}`, `\\dfrac{${rc}}{${lx}}`, "step");
                            setTimeout(() => {
                                appendLine8("x", finalTex, "success");
                            }, 1250);
                            setTimeout(() => {
                                onSuccess("Excel·lent! Has resolt l'equació mantenint sempre l'equilibri als dos membres.");
                            }, 2050);
                        }
                        return;
                    }

                    // Operació vàlida als dos membres però insuficient / poc eficient (avís ambre)
                    btn.classList.add("border-amber-400", "bg-amber-50");
                    if (ch.kind === "xop") {
                        appendLine8(`${curLeft} ${ch.tex}`, `${curRight} ${ch.tex}`, "step");
                        setTimeout(() => {
                            appendLine8(fmtSide(lx + ch.val, lc), fmtSide(rx + ch.val, rc), "warning");
                        }, 1250);
                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Això conserva la igualtat, però no elimina la incògnita del membre dret (${rxTerm}).`, { severity: "warning" });
                        }, 2050);
                    } else if (ch.kind === "cop") {
                        appendLine8(`${curLeft} ${ch.tex}`, `${curRight} ${ch.tex}`, "step");
                        setTimeout(() => {
                            appendLine8(fmtSide(lx, lc + ch.val), fmtSide(rx, rc + ch.val), "warning");
                        }, 1250);
                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", "Aquesta operació manté la igualtat, però no ajuda a simplificar ni aïllar la x.", { severity: "warning" });
                        }, 2050);
                    } else if (ch.kind === "div") {
                        appendLine8(fmtDivSide(lx, lc, ch.val), fmtDivSide(rx, rc, ch.val), "step");
                        setTimeout(() => {
                            appendLine8(fmtDivSimplified(lx, lc, ch.val), fmtDivSimplified(rx, rc, ch.val), "warning");
                        }, 1250);
                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", "Dividir abans d'agrupar les x i els nombres crea fraccions innecessàries.", { severity: "warning" });
                        }, 2050);
                    } else {
                        // mul
                        const mulL = lc === 0
                            ? `${ch.val} \\cdot ${formatAx(lx)}`
                            : `${ch.val} \\cdot ${formatAx(lx)} ${lc > 0 ? "+" : "-"} ${ch.val} \\cdot ${Math.abs(lc)}`;
                        const mulR = rx === 0
                            ? `${ch.val} \\cdot ${rc}`
                            : `${ch.val} \\cdot ${formatAx(rx)} ${rc >= 0 ? "+" : "-"} ${ch.val} \\cdot ${Math.abs(rc)}`;
                        appendLine8(mulL, mulR, "step");
                        setTimeout(() => {
                            appendLine8(fmtSide(lx * ch.val, lc * ch.val), fmtSide(rx * ch.val, rc * ch.val), "warning");
                        }, 1250);
                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Multiplicar per ${ch.val} conserva la igualtat, però allunya la x d'estar sola.`, { severity: "warning" });
                        }, 2050);
                    }
                });
                chipsWrap.appendChild(btn);
            });
        }

        drawChips8();
        return;
    }

    // submode === "solve2step" (Nivell 7): ax + b = c en 2 passos (sense pistes d'operació)
    let step = 1; // 1: eliminar b, 2: dividir per a
    const absB = Math.abs(task.b);
    const bSignedTex = task.b > 0 ? `+ ${absB}` : `- ${absB}`;
    const initLeftTex = `${task.a}x ${bSignedTex}`;
    const initRightTex = `${task.c}`;
    const rhsAfterStep1 = task.c - task.b;

    container.innerHTML = `
        <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5">
            <div id="s7-steps-stack" class="space-y-2.5">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div class="flex items-center justify-end">
                        <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(initLeftTex)}</span>
                    </div>
                    <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                    <div class="flex items-center justify-start">
                        <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl bg-white border border-stone-200 text-zinc-900 shadow-sm">${renderTex(initRightTex)}</span>
                    </div>
                </div>
            </div>
        </div>
        <div id="s7-chips" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5"></div>
    `;

    const stackEl = container.querySelector("#s7-steps-stack");
    const chipsWrap = container.querySelector("#s7-chips");

    function appendStepLine(leftTex, rightTex, tone = "step") {
        Array.from(stackEl.children).forEach(el => el.classList.add("opacity-60"));
        const pillCls = tone === "success"
            ? "bg-teal-50 border-2 border-teal-600 text-teal-950 shadow-sm term-merge-anim"
            : tone === "warning"
                ? "bg-amber-50 border-2 border-amber-400 text-amber-950 shadow-sm term-merge-anim"
                : "bg-amber-50/80 border border-amber-300 text-amber-950 shadow-sm fade-in";

        const line = document.createElement("div");
        line.className = "grid grid-cols-[1fr_auto_1fr] items-center gap-3 transition-opacity duration-300";
        line.innerHTML = `
            <div class="flex items-center justify-end">
                <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(leftTex)}</span>
            </div>
            <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
            <div class="flex items-center justify-start">
                <span class="text-lg sm:text-xl px-3.5 py-1.5 rounded-xl ${pillCls}">${renderTex(rightTex)}</span>
            </div>
        `;
        stackEl.appendChild(line);
    }

    function drawChips() {
        const chipDefs = shuffle([
            { id: `-${absB}`, label: `− ${absB}`, kind: "add", val: -absB },
            { id: `+${absB}`, label: `+ ${absB}`, kind: "add", val: absB },
            { id: `/${task.a}`, label: `÷ ${task.a}`, kind: "div", val: task.a },
            { id: `*${task.a}`, label: `· ${task.a}`, kind: "mul", val: task.a }
        ]);

        chipsWrap.innerHTML = "";
        let locked = false;

        chipDefs.forEach(ch => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "math-display py-3.5 px-4 rounded-2xl border-2 border-stone-200 bg-white hover:border-teal-600 hover:bg-teal-50/50 text-base font-extrabold text-zinc-900 transition-all cursor-pointer active:scale-95";
            btn.textContent = ch.label;

            btn.addEventListener("click", () => {
                if (locked) return;
                locked = true;

                if (step === 1) {
                    const needed = -task.b;
                    if (ch.kind === "add" && ch.val === needed) {
                        btn.classList.add("border-teal-600", "bg-teal-50");
                        const opTex = needed > 0 ? `+ ${absB}` : `- ${absB}`;
                        appendStepLine(`${initLeftTex} ${opTex}`, `${initRightTex} ${opTex}`, "step");

                        setTimeout(() => {
                            appendStepLine(`${task.a}x`, `${rhsAfterStep1}`, "success");
                            step = 2;
                            drawChips();
                        }, 1250);
                    } else if (ch.kind === "add") {
                        // Operació vàlida als dos membres però signe contrari (insuficient)
                        btn.classList.add("border-amber-400", "bg-amber-50");
                        const opTex = ch.val > 0 ? `+ ${absB}` : `- ${absB}`;
                        const newB = task.b + ch.val;
                        const newBTex = newB > 0 ? `+ ${newB}` : `- ${Math.abs(newB)}`;
                        appendStepLine(`${initLeftTex} ${opTex}`, `${initRightTex} ${opTex}`, "step");

                        setTimeout(() => {
                            appendStepLine(`${task.a}x ${newBTex}`, `${task.c + ch.val}`, "warning");
                        }, 1250);

                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Això manté la igualtat, però no elimina el ${task.b > 0 ? `+${absB}` : `−${absB}`}. Per cancel·lar-lo cal aplicar l'operació inversa (${needed > 0 ? `+ ${absB}` : `− ${absB}`}).`, { severity: "warning" });
                        }, 2050);
                    } else if (ch.kind === "div") {
                        // Dividir abans d'hora: vàlid però insuficient, mostrat en fraccions separades \dfrac{}{}
                        btn.classList.add("border-amber-400", "bg-amber-50");
                        const signStr = task.b > 0 ? "+" : "-";
                        const step1L = `\\dfrac{${task.a}x}{${task.a}} ${signStr} \\dfrac{${absB}}{${task.a}}`;
                        const step1R = `\\dfrac{${task.c}}{${task.a}}`;
                        const simpB = formatRatioTex(absB, task.a);
                        const simpR = formatRatioTex(task.c, task.a);
                        appendStepLine(step1L, step1R, "step");

                        setTimeout(() => {
                            appendStepLine(`x ${signStr} ${simpB}`, simpR, "warning");
                        }, 1250);

                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Dividir abans d'eliminar el terme independent manté la igualtat, però genera fraccions innecessàries. Primer elimina ${task.b > 0 ? `+${absB}` : `−${absB}`}.`, { severity: "warning" });
                        }, 2050);
                    } else {
                        // Multiplicar tots dos membres per a (distribuït a tots els elements)
                        btn.classList.add("border-amber-400", "bg-amber-50");
                        const signStr = task.b > 0 ? "+" : "-";
                        appendStepLine(`${task.a} \\cdot ${task.a}x ${signStr} ${task.a} \\cdot ${absB}`, `${task.a} \\cdot ${task.c}`, "step");

                        setTimeout(() => {
                            appendStepLine(`${task.a * task.a}x ${signStr} ${task.a * absB}`, `${task.a * task.c}`, "warning");
                        }, 1250);

                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Multiplicar tots dos membres per ${task.a} conserva la igualtat, però allunya la x d'estar sola. Primer elimina el terme independent.`, { severity: "warning" });
                        }, 2050);
                    }
                } else {
                    // Pas 2: tenim ax = rhsAfterStep1
                    if (ch.kind === "div" && ch.val === task.a) {
                        btn.classList.add("border-teal-600", "bg-teal-50");
                        appendStepLine(`\\dfrac{${task.a}x}{${task.a}}`, `\\dfrac{${rhsAfterStep1}}{${task.a}}`, "step");

                        setTimeout(() => {
                            appendStepLine("x", `${task.x}`, "success");
                        }, 1250);

                        setTimeout(() => {
                            onSuccess(`Excel·lent! En dividir tots dos membres entre ${task.a} obtenim x = ${task.x}.`);
                        }, 2050);
                    } else if (ch.kind === "mul") {
                        btn.classList.add("border-amber-400", "bg-amber-50");
                        appendStepLine(`${task.a} \\cdot ${task.a}x`, `${task.a} \\cdot ${rhsAfterStep1}`, "step");

                        setTimeout(() => {
                            appendStepLine(`${task.a * task.a}x`, `${task.a * rhsAfterStep1}`, "warning");
                        }, 1250);

                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Multiplicar per ${task.a} manté la igualtat, però per aïllar la x cal dividir tots dos membres entre ${task.a}.`, { severity: "warning" });
                        }, 2050);
                    } else {
                        btn.classList.add("border-amber-400", "bg-amber-50");
                        const opTex = ch.val > 0 ? `+ ${absB}` : `- ${absB}`;
                        appendStepLine(`${task.a}x ${opTex}`, `${rhsAfterStep1} ${opTex}`, "step");

                        setTimeout(() => {
                            appendStepLine(`${task.a}x ${opTex}`, `${rhsAfterStep1 + ch.val}`, "warning");
                        }, 1250);

                        setTimeout(() => {
                            onFail("Operació vàlida, però insuficient", `Ara ja tenim ${task.a}x = ${rhsAfterStep1}. Per aïllar la x només falta dividir tots dos membres entre ${task.a}.`, { severity: "warning" });
                        }, 2050);
                    }
                }
            });
            chipsWrap.appendChild(btn);
        });
    }

    drawChips();
}

// ============================================================================
// COMPONENT 2: TapErrorUI (Nivells 10, 11 i 13)
// ============================================================================
function renderTapErrorUI(container, task, { onSuccess, onFail }) {
    // Nivell 10 (identificar operació real) i Nivell 13 (següent pas guiat)
    if (task.submode === "choose-real-op" || task.submode === "next-step") {
        const headerBox = task.submode === "choose-real-op"
            ? `<div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-5 flex items-center justify-center flex-wrap gap-3 text-lg sm:text-xl">
                    <span class="px-3 py-1.5 rounded-xl bg-white border border-stone-200 shadow-sm">${renderTex(task.beforeTex)}</span>
                    <i data-lucide="arrow-right" class="w-5 h-5 text-teal-700 shrink-0"></i>
                    <span class="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 shadow-sm">${renderTex(task.afterTex)}</span>
               </div>`
            : `<div class="rounded-2xl bg-zinc-900 text-white p-5 sm:p-6 text-center text-xl sm:text-2xl shadow-inner">
                    ${renderTex(task.eqTex, true)}
               </div>`;

        container.innerHTML = `${headerBox}<div id="tap-opts" class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"></div>`;
        const wrap = container.querySelector("#tap-opts");
        let locked = false;

        task.options.forEach(opt => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "px-4 py-4 rounded-2xl border-2 border-stone-200 bg-white hover:border-teal-600 hover:bg-teal-50/40 text-left transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center text-center";
            btn.innerHTML = opt.tex
                ? `<span class="text-base sm:text-lg">${renderTex(opt.tex)}</span>`
                : `<span class="text-xs sm:text-sm font-bold text-zinc-800">${opt.label}</span>`;

            btn.addEventListener("click", () => {
                if (locked) return;
                locked = true;
                if (opt.id === task.correctId) {
                    btn.className = "px-4 py-4 rounded-2xl border-2 border-teal-600 bg-teal-50 text-teal-950 flex items-center justify-center text-center";
                    onSuccess("Correcte! Has identificat la transformació algebraica exacta.");
                } else {
                    btn.className = "px-4 py-4 rounded-2xl border-2 border-rose-400 bg-rose-50 text-rose-950 flex items-center justify-center text-center";
                    onFail("No és correcte", opt.err);
                }
            });
            wrap.appendChild(btn);
        });
        return;
    }

    // Nivells 8 (Meta 2) i 11 (Meta 3): Caçador d'errors alineat estrictament sobre el signe "="
    container.innerHTML = `<div id="error-lines" class="space-y-2.5"></div>`;
    const linesWrap = container.querySelector("#error-lines");
    let locked = false;

    function buildTokenChip(tok) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "px-3 py-1.5 rounded-xl border-2 border-stone-200 bg-white hover:border-amber-500 hover:bg-amber-50/70 transition-all cursor-pointer active:scale-95 text-base sm:text-lg";
        chip.innerHTML = renderTex(tok.tex);

        chip.addEventListener("click", () => {
            if (locked) return;
            locked = true;
            if (tok.id === task.errorTokenId) {
                chip.className = "px-3 py-1.5 rounded-xl border-2 border-teal-600 bg-teal-50 text-teal-950 ring-2 ring-teal-500/25 text-base sm:text-lg";
                onSuccess(task.errorExplanation);
            } else {
                chip.className = "px-3 py-1.5 rounded-xl border-2 border-rose-400 bg-rose-50 text-rose-950 text-base sm:text-lg";
                onFail("Aquí no hi ha l'error", task.wrongTapExplanation);
            }
        });
        return chip;
    }

    task.lines.forEach((lineObj, lineIdx) => {
        const row = document.createElement("div");
        row.className = "relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 px-4 py-3 rounded-2xl border border-stone-200 bg-stone-50/60";

        const numTag = document.createElement("span");
        numTag.className = "absolute left-3 math-display text-[11px] font-bold text-stone-400 select-none";
        numTag.textContent = `${lineIdx + 1}.`;
        row.appendChild(numTag);

        const leftWrap = document.createElement("div");
        leftWrap.className = "flex items-center justify-end flex-wrap gap-1.5 pl-5";
        (lineObj.left || []).forEach(tok => leftWrap.appendChild(buildTokenChip(tok)));

        const eqSpan = document.createElement("span");
        eqSpan.className = "text-lg sm:text-xl font-black text-teal-700 px-1";
        eqSpan.innerHTML = renderTex("=");

        const rightWrap = document.createElement("div");
        rightWrap.className = "flex items-center justify-start flex-wrap gap-1.5";
        (lineObj.right || []).forEach(tok => rightWrap.appendChild(buildTokenChip(tok)));

        row.appendChild(leftWrap);
        row.appendChild(eqSpan);
        row.appendChild(rightWrap);
        linesWrap.appendChild(row);
    });
}

// ============================================================================
// COMPONENT 3: DragOrderCardsUI (Nivell 12)
// ============================================================================
function renderDragOrderCardsUI(container, task, { onSuccess, onFail }) {
    let items = [...task.initialSteps];
    let dragSrcIdx = null;
    let locked = false;

    container.innerHTML = `
        <div id="drag-order-list" class="space-y-2.5"></div>
        <button type="button" id="btn-order-check" class="w-full py-3.5 px-6 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-base rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all">
            <i data-lucide="check-circle-2" class="w-5 h-5 text-teal-400"></i>
            <span>Comprovar ordre</span>
        </button>
    `;

    const listEl = container.querySelector("#drag-order-list");
    const btnCheck = container.querySelector("#btn-order-check");

    function renderList() {
        listEl.innerHTML = "";
        items.forEach((stepObj, idx) => {
            const card = document.createElement("div");
            card.draggable = !locked;
            card.dataset.stepIdx = String(idx);
            card.className = `flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border-2 border-stone-200 bg-white shadow-sm transition-all ${locked ? "" : "cursor-grab active:cursor-grabbing hover:border-stone-300"}`;

            card.innerHTML = `
                <div class="flex items-center gap-3 min-w-0">
                    <span class="w-7 h-7 rounded-lg bg-stone-100 text-stone-500 math-display text-xs font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
                    <div class="text-base sm:text-lg text-zinc-900">${renderTex(stepObj.tex)}</div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-move-up="${idx}" ${idx === 0 || locked ? "disabled" : ""} class="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 disabled:opacity-30 flex items-center justify-center transition-colors">
                        <i data-lucide="chevron-up" class="w-4 h-4"></i>
                    </button>
                    <button type="button" data-move-down="${idx}" ${idx === items.length - 1 || locked ? "disabled" : ""} class="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 disabled:opacity-30 flex items-center justify-center transition-colors">
                        <i data-lucide="chevron-down" class="w-4 h-4"></i>
                    </button>
                </div>
            `;

            if (!locked) {
                card.addEventListener("dragstart", () => {
                    dragSrcIdx = idx;
                    card.classList.add("opacity-50");
                });
                card.addEventListener("dragend", () => {
                    card.classList.remove("opacity-50");
                    listEl.querySelectorAll(".drop-zone-active").forEach(el => el.classList.remove("drop-zone-active"));
                });
                card.addEventListener("dragover", e => {
                    e.preventDefault();
                    card.classList.add("drop-zone-active");
                });
                card.addEventListener("dragleave", () => card.classList.remove("drop-zone-active"));
                card.addEventListener("drop", e => {
                    e.preventDefault();
                    card.classList.remove("drop-zone-active");
                    if (dragSrcIdx === null || dragSrcIdx === idx) return;
                    const [moved] = items.splice(dragSrcIdx, 1);
                    items.splice(idx, 0, moved);
                    dragSrcIdx = null;
                    renderList();
                    if (window.lucide) window.lucide.createIcons();
                });

                card.querySelector(`[data-move-up="${idx}"]`).addEventListener("click", () => {
                    if (idx === 0) return;
                    [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]];
                    renderList();
                    if (window.lucide) window.lucide.createIcons();
                });
                card.querySelector(`[data-move-down="${idx}"]`).addEventListener("click", () => {
                    if (idx === items.length - 1) return;
                    [items[idx + 1], items[idx]] = [items[idx], items[idx + 1]];
                    renderList();
                    if (window.lucide) window.lucide.createIcons();
                });
            }

            listEl.appendChild(card);
        });
    }

    btnCheck.addEventListener("click", () => {
        if (locked) return;
        locked = true;
        btnCheck.classList.add("hidden");

        const isCorrect = items.every((s, idx) => s.id === task.orderedSteps[idx].id);
        if (isCorrect) {
            // Animació en cascada mostrant com evoluciona l'equació pas a pas
            const cards = Array.from(listEl.children);
            cards.forEach((c, i) => {
                setTimeout(() => {
                    c.classList.add("cascade-step-active");
                }, i * 190);
            });
            setTimeout(() => {
                onSuccess("Ordre perfecte! Has seguit la jerarquia estàndard de resolució.");
            }, cards.length * 190 + 260);
        } else {
            Array.from(listEl.children).forEach((c, i) => {
                const ok = items[i].id === task.orderedSteps[i].id;
                c.classList.add(ok ? "border-teal-500" : "border-rose-400", ok ? "bg-teal-50/40" : "bg-rose-50/50");
            });
            onFail("L'ordre dels passos no és correcte", task.explanation);
        }
    });

    renderList();
}

// ============================================================================
// COMPONENT 4: DraggableTermsUI (Nivells 10, 14 i 15)
// ============================================================================
function renderDraggableTermsUI(container, task, { onSuccess, onFail }) {
    // Nivell 10: Primera transposició guiada en equacions d'un sol pas (x+b=c, x-b=c, ax=b, x/a=k)
    if (task.submode === "drag-1step") {
        let awaitingConfirm = false;
        let locked = false;

        function buildLeftZoneHtml() {
            const stayChip = `<span class="text-lg sm:text-xl px-3.5 py-2 rounded-xl bg-stone-100 border border-stone-200 text-zinc-900 select-none">${renderTex(task.stayLeftTex)}</span>`;
            const moveBtn = `<button type="button" id="dt10-move" draggable="true" class="text-lg sm:text-xl px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-teal-700 text-white shadow-md cursor-grab active:cursor-grabbing transition-all" title="Arrossega a la dreta o fes doble clic">${renderTex(task.moveChipTex)}</button>`;

            if (task.isFractionLeft) {
                return `
                    <div class="inline-flex flex-col items-center gap-1.5">
                        ${stayChip}
                        <span class="w-12 h-0.5 bg-zinc-800 rounded-full"></span>
                        ${moveBtn}
                    </div>
                `;
            }
            if (task.moveChipBefore) {
                return `${moveBtn}<span class="text-stone-400 font-bold select-none">·</span>${stayChip}`;
            }
            return `${stayChip}${moveBtn}`;
        }

        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-5 space-y-4">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div id="dt10-left" class="min-h-[76px] rounded-2xl border-2 border-dashed border-stone-200 bg-white/80 p-3 flex items-center justify-end gap-2 flex-wrap">
                        ${buildLeftZoneHtml()}
                    </div>
                    <span class="text-xl font-black text-teal-700 px-1">${renderTex("=")}</span>
                    <div id="dt10-right" class="min-h-[76px] rounded-2xl border-2 border-dashed border-teal-400 bg-white p-3 flex items-center justify-start gap-2 flex-wrap transition-all">
                        <span id="dt10-right-base" class="text-lg sm:text-xl px-3.5 py-2 rounded-xl bg-stone-100 border border-stone-200 text-zinc-900">${renderTex(task.rightBaseTex)}</span>
                    </div>
                </div>

                <!-- Selector ràpid de confirmació de signe / operació inversa -->
                <div id="dt10-confirm" class="hidden rounded-2xl border border-teal-200 bg-teal-50/90 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 fade-in">
                    <span class="text-xs sm:text-sm font-bold text-teal-950">${task.confirmPrompt}</span>
                    <div id="dt10-confirm-opts" class="flex items-center gap-2 flex-wrap justify-center"></div>
                </div>

                <p id="dt10-hint" class="text-[11px] text-stone-400 text-center">
                    Arrossega la fitxa fosca cap al membre dret (o fes-hi doble clic)
                </p>
            </div>
        `;

        const leftZone = container.querySelector("#dt10-left");
        const rightZone = container.querySelector("#dt10-right");
        const moveBtn = container.querySelector("#dt10-move");
        const confirmBox = container.querySelector("#dt10-confirm");
        const confirmOpts = container.querySelector("#dt10-confirm-opts");
        const hintEl = container.querySelector("#dt10-hint");

        function openConfirmPopover() {
            if (locked || awaitingConfirm) return;
            awaitingConfirm = true;
            moveBtn.classList.add("ring-2", "ring-teal-500", "scale-95", "opacity-75");
            hintEl.classList.add("hidden");
            confirmBox.classList.remove("hidden");
            confirmOpts.innerHTML = "";

            task.options.forEach(opt => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "px-4 py-2 rounded-xl bg-white hover:bg-zinc-900 hover:text-white border-2 border-teal-300 text-base font-extrabold text-zinc-900 transition-all cursor-pointer active:scale-95";
                btn.innerHTML = renderTex(opt.labelTex);

                btn.addEventListener("click", () => {
                    if (locked) return;
                    locked = true;
                    if (opt.ok) {
                        confirmBox.classList.add("hidden");
                        leftZone.innerHTML = `<span class="text-lg sm:text-xl px-3.5 py-2 rounded-xl bg-teal-50 border-2 border-teal-600 text-teal-950">${renderTex("x")}</span>`;
                        rightZone.innerHTML = `<span class="text-lg sm:text-xl px-4 py-2 rounded-xl bg-teal-600 text-white shadow-sm term-flip-anim">${renderTex(opt.resultRightTex)}</span>`;
                        setTimeout(() => {
                            onSuccess("Molt bé! Has transposat el terme aplicant correctament l'operació inversa.");
                        }, 750);
                    } else {
                        btn.className = "px-4 py-2 rounded-xl bg-rose-50 border-2 border-rose-500 text-rose-900 text-base font-extrabold";
                        onFail("Operació o signe incorrecte", opt.err);
                    }
                });
                confirmOpts.appendChild(btn);
            });
        }

        moveBtn.addEventListener("dblclick", e => {
            e.preventDefault();
            openConfirmPopover();
        });
        moveBtn.addEventListener("dragstart", e => {
            if (locked || awaitingConfirm) return;
            e.dataTransfer.setData("text/plain", "dt10_move");
        });
        rightZone.addEventListener("dragover", e => {
            e.preventDefault();
            if (!locked && !awaitingConfirm) rightZone.classList.add("drop-zone-active");
        });
        rightZone.addEventListener("dragleave", () => rightZone.classList.remove("drop-zone-active"));
        rightZone.addEventListener("drop", e => {
            e.preventDefault();
            rightZone.classList.remove("drop-zone-active");
            openConfirmPopover();
        });
        return;
    }

    // Nivell 9 (legacy intro-drag conservat per compatibilitat)
    if (task.submode === "intro-drag") {
        let moved = false;
        container.innerHTML = `
            <div class="rounded-2xl border border-teal-200/80 bg-teal-50/50 px-4 py-3 text-center">
                <span class="block text-[10px] font-bold uppercase tracking-wider text-teal-800/75 mb-1">Operació als dos membres</span>
                <div class="text-base sm:text-lg text-teal-950">${renderTex(task.balanceTex)}</div>
            </div>

            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-5">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <div id="dt9-left" class="min-h-[58px] rounded-xl border-2 border-dashed border-stone-200 bg-white/70 p-2.5 flex items-center justify-end gap-2 flex-wrap">
                        <span class="math-display text-lg font-bold px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-200 text-zinc-900">x</span>
                        <button type="button" id="dt9-term" draggable="true" class="math-display text-lg font-extrabold px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-teal-700 text-white shadow-md cursor-grab active:cursor-grabbing transition-all" title="Arrossega o clica per passar-lo a la dreta">
                            ${formatTermText(task.movingTerm, false)}
                        </button>
                    </div>
                    <span class="math-display text-xl font-black text-teal-700">=</span>
                    <div id="dt9-right" class="min-h-[58px] rounded-xl border-2 border-dashed border-teal-400 bg-white p-2.5 flex items-center justify-start gap-2 flex-wrap transition-all">
                        <span class="math-display text-lg font-bold px-3 py-1.5 rounded-xl bg-stone-100 border border-stone-200 text-zinc-900">${task.rightConst.coeff}</span>
                    </div>
                </div>
                <p class="text-[11px] text-stone-400 text-center mt-3">Arrossega el terme fosc cap al membre dret (o clica'l)</p>
            </div>
        `;

        const termBtn = container.querySelector("#dt9-term");
        const rightZone = container.querySelector("#dt9-right");

        function triggerMove() {
            if (moved) return;
            moved = true;
            termBtn.remove();
            const flipped = document.createElement("span");
            flipped.className = "math-display text-lg font-extrabold px-3.5 py-1.5 rounded-xl bg-teal-700 text-white shadow-sm term-flip-anim";
            flipped.textContent = formatTermText({ kind: "const", coeff: task.expectedFlipped }, false);
            rightZone.appendChild(flipped);

            setTimeout(() => {
                onSuccess(`Molt bé! Passar ${formatTermText(task.movingTerm, false)} a l'altre membre canviant-li el signe (${formatTermText({ kind: "const", coeff: task.expectedFlipped }, false)}) és equivalent a aplicar l'operació inversa als dos costats.`);
            }, 560);
        }

        termBtn.addEventListener("click", triggerMove);
        termBtn.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", "move"));
        rightZone.addEventListener("dragover", e => {
            e.preventDefault();
            rightZone.classList.add("drop-zone-active");
        });
        rightZone.addEventListener("dragleave", () => rightZone.classList.remove("drop-zone-active"));
        rightZone.addEventListener("drop", e => {
            e.preventDefault();
            rightZone.classList.remove("drop-zone-active");
            triggerMove();
        });
        return;
    }

    // Nivells 14 (Meta 4) i 15 (Meta 5): Resolució lliure pas a pas amb arrossegar + confirmació de signe + fusió + despejar
    let left = task.initialLeft.map(t => ({ ...t }));
    let right = task.initialRight.map(t => ({ ...t }));
    let selectedForMerge = null; // { side: 'left'|'right', idx: number }
    let pendingFlip = null;      // { fromSide, idx, term }
    let lastAnimatedId = null;
    let lastAnimClass = "";
    let locked = false;

    function isGroupedAndReduced() {
        const leftHasX = left.some(t => t.kind === "x");
        const leftHasConst = left.some(t => t.kind === "const");
        const rightHasX = right.some(t => t.kind === "x");
        const rightHasConst = right.some(t => t.kind === "const");

        // Cas A: x a l'esquerra (1 sol terme) i constant a la dreta (1 sol terme)
        if (leftHasX && !leftHasConst && !rightHasX && rightHasConst && left.length === 1 && right.length === 1) {
            return { ready: true, xCoeff: left[0].coeff, constVal: right[0].coeff };
        }
        // Cas B: x a la dreta (1 sol terme) i constant a l'esquerra (1 sol terme)
        if (!leftHasX && leftHasConst && rightHasX && !rightHasConst && left.length === 1 && right.length === 1) {
            return { ready: true, xCoeff: right[0].coeff, constVal: left[0].coeff };
        }
        return { ready: false };
    }

    function renderBoard() {
        const status = isGroupedAndReduced();

        container.innerHTML = `
            <div class="rounded-2xl border border-stone-200 bg-stone-50/80 p-4 sm:p-5 space-y-4">
                <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
                    <div id="dt-zone-left" class="min-h-[68px] rounded-2xl border-2 border-dashed border-stone-200 bg-white p-2.5 flex items-center justify-end gap-2 flex-wrap transition-all"></div>
                    <span class="math-display text-xl font-black text-teal-700">=</span>
                    <div id="dt-zone-right" class="min-h-[68px] rounded-2xl border-2 border-dashed border-stone-200 bg-white p-2.5 flex items-center justify-start gap-2 flex-wrap transition-all"></div>
                </div>

                <!-- Selector ràpid de confirmació de signe quan s'arrossega un terme a l'altre costat -->
                <div id="dt-sign-confirm" class="${pendingFlip ? "" : "hidden"} rounded-xl border border-teal-200 bg-teal-50/80 p-3 flex flex-col sm:flex-row items-center justify-between gap-2 fade-in"></div>

                <!-- Barra d'ajuda i botó Despejar x -->
                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/70">
                    <span class="text-[11px] text-stone-500">
                        Arrossega (o doble clic) per transposar · Toca 2 termes semblants per fusionar
                    </span>
                    <button type="button" id="btn-dt-divide" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                        status.ready
                            ? "bg-teal-700 hover:bg-teal-800 text-white shadow-sm cursor-pointer"
                            : "bg-stone-200/80 text-stone-500 hover:bg-stone-200 cursor-pointer"
                    }">
                        <i data-lucide="divide" class="w-3.5 h-3.5"></i>
                        <span>${status.ready ? `Aïllar x (÷ ${status.xCoeff})` : "Aïllar x (dividir)"}</span>
                    </button>
                </div>
            </div>
        `;

        const leftZone = container.querySelector("#dt-zone-left");
        const rightZone = container.querySelector("#dt-zone-right");
        const signBox = container.querySelector("#dt-sign-confirm");
        const btnDivide = container.querySelector("#btn-dt-divide");

        function buildSide(sideName, arr, zoneEl) {
            if (arr.length === 0) {
                zoneEl.innerHTML = `<span class="math-display text-base font-bold text-stone-300 px-2">0</span>`;
                return;
            }
            arr.forEach((term, idx) => {
                const isSel = selectedForMerge && selectedForMerge.side === sideName && selectedForMerge.idx === idx;
                const animCls = term.id === lastAnimatedId ? lastAnimClass : "";
                const chip = document.createElement("button");
                chip.type = "button";
                chip.draggable = !locked && !pendingFlip;
                chip.className = `math-display text-base sm:text-lg font-extrabold px-3 py-2 rounded-xl border-2 transition-all cursor-grab active:cursor-grabbing ${animCls} ${
                    isSel
                        ? "border-teal-600 bg-teal-50 text-teal-900 ring-2 ring-teal-500/25 scale-105"
                        : term.kind === "x"
                            ? "border-zinc-800 bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm"
                            : "border-stone-200 bg-stone-100 text-zinc-900 hover:border-stone-400 shadow-sm"
                }`;
                chip.textContent = formatTermText(term, idx === 0);

                // Clic simple: seleccionar per fusionar 2 termes semblants al mateix costat
                chip.addEventListener("click", () => {
                    if (locked || pendingFlip) return;
                    if (!selectedForMerge) {
                        selectedForMerge = { side: sideName, idx };
                        renderBoard();
                        return;
                    }
                    if (selectedForMerge.side === sideName && selectedForMerge.idx === idx) {
                        selectedForMerge = null;
                        renderBoard();
                        return;
                    }
                    if (selectedForMerge.side !== sideName) {
                        selectedForMerge = { side: sideName, idx };
                        renderBoard();
                        return;
                    }

                    // Intent de fusió al mateix membre!
                    const a = arr[selectedForMerge.idx];
                    const b = arr[idx];
                    if (a.kind !== b.kind) {
                        locked = true;
                        onFail("Termes no semblants", "No pots fusionar un terme amb x amb un nombre independent! Només es poden reduir termes semblants entre si.");
                        return;
                    }

                    const newCoeff = a.coeff + b.coeff;
                    const keepIdx = Math.min(selectedForMerge.idx, idx);
                    const dropIdx = Math.max(selectedForMerge.idx, idx);
                    arr.splice(dropIdx, 1);
                    if (newCoeff === 0) {
                        arr.splice(keepIdx, 1);
                    } else {
                        const mergedId = `m_${Date.now()}`;
                        arr[keepIdx] = { id: mergedId, kind: a.kind, coeff: newCoeff };
                        lastAnimatedId = mergedId;
                        lastAnimClass = "term-merge-anim";
                    }
                    selectedForMerge = null;
                    renderBoard();
                });

                // Doble clic: drecera tàctil per transposar a l'altre membre
                chip.addEventListener("dblclick", e => {
                    e.preventDefault();
                    if (locked || pendingFlip) return;
                    selectedForMerge = null;
                    pendingFlip = { fromSide: sideName, idx, term };
                    renderBoard();
                });

                chip.addEventListener("dragstart", e => {
                    if (locked || pendingFlip) return;
                    e.dataTransfer.setData("text/plain", JSON.stringify({ side: sideName, idx }));
                });

                zoneEl.appendChild(chip);
            });
        }

        buildSide("left", left, leftZone);
        buildSide("right", right, rightZone);

        // Drop zones per arrossegar d'un costat a l'altre
        function attachDrop(targetSide, zoneEl) {
            zoneEl.addEventListener("dragover", e => {
                e.preventDefault();
                zoneEl.classList.add("drop-zone-active");
            });
            zoneEl.addEventListener("dragleave", () => zoneEl.classList.remove("drop-zone-active"));
            zoneEl.addEventListener("drop", e => {
                e.preventDefault();
                zoneEl.classList.remove("drop-zone-active");
                if (locked || pendingFlip) return;
                try {
                    const data = JSON.parse(e.dataTransfer.getData("text/plain"));
                    if (data.side === targetSide) return;
                    const srcArr = data.side === "left" ? left : right;
                    const term = srcArr[data.idx];
                    if (!term) return;
                    selectedForMerge = null;
                    pendingFlip = { fromSide: data.side, idx: data.idx, term };
                    renderBoard();
                } catch {}
            });
        }
        attachDrop("left", leftZone);
        attachDrop("right", rightZone);

        // Confirmació ràpida de signe en creuar el signe "="
        if (pendingFlip) {
            const { fromSide, idx, term } = pendingFlip;
            const correctCoeff = -term.coeff;
            const wrongCoeff = term.coeff;
            const opts = shuffle([
                { coeff: correctCoeff, ok: true },
                { coeff: wrongCoeff, ok: false }
            ]);

            signBox.innerHTML = `
                <span class="text-xs font-bold text-teal-900">En passar <strong>${formatTermText(term, false)}</strong> a l'altre membre, com queda?</span>
                <div class="flex items-center gap-2">
                    ${opts.map((o, i) => `<button type="button" data-flip-opt="${i}" class="math-display px-3.5 py-1.5 rounded-xl bg-white hover:bg-zinc-900 hover:text-white border-2 border-teal-300 text-sm font-extrabold text-zinc-900 transition-all cursor-pointer">${formatTermText({ kind: term.kind, coeff: o.coeff }, false)}</button>`).join("")}
                </div>
            `;

            opts.forEach((o, i) => {
                signBox.querySelector(`[data-flip-opt="${i}"]`).addEventListener("click", () => {
                    if (locked) return;
                    if (!o.ok) {
                        locked = true;
                        onFail("Signe sense canviar", `Has passat ${formatTermText(term, false)} a l'altre costat sense canviar-li el signe! Havia de passar com ${formatTermText({ kind: term.kind, coeff: correctCoeff }, false)}.`);
                        return;
                    }
                    const srcArr = fromSide === "left" ? left : right;
                    const dstArr = fromSide === "left" ? right : left;
                    srcArr.splice(idx, 1);
                    const movedId = `f_${Date.now()}`;
                    dstArr.push({ id: movedId, kind: term.kind, coeff: correctCoeff });
                    lastAnimatedId = movedId;
                    lastAnimClass = "term-flip-anim";
                    pendingFlip = null;
                    renderBoard();
                });
            });
        }

        // Botó Despejar / Dividir (bloquejat pedagògicament si no està agrupat i reduït!)
        btnDivide.addEventListener("click", () => {
            if (locked || pendingFlip) return;
            const st = isGroupedAndReduced();
            if (!st.ready) {
                locked = true;
                onFail(
                    "Encara no pots aïllar la x",
                    "Abans de dividir per aïllar la x, has d'agrupar totes les x en un membre, els nombres independents a l'altre i reduir (fusionar) els termes semblants."
                );
                return;
            }

            locked = true;
            const res = st.constVal / st.xCoeff;
            onSuccess(`Brillant! En dividir tots dos membres entre ${st.xCoeff}, queda x = ${res}.`);
        });

        if (window.lucide) window.lucide.createIcons();
    }

    renderBoard();
}
