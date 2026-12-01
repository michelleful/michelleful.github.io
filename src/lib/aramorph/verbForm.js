/**
 * Heuristic Arabic verb Form (I–X) detection from a Buckwalter stem and root.
 * Works on the stem's consonant skeleton; weak roots may come out unknown (0).
 */
export const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

// Consonant skeleton of a Buckwalter stem: drop short vowels, expand shadda.
const TRILITERAL = /^[A-Za-z$*]{3}$/;

export function skeleton(v) {
  let out = "";
  for (const ch of v) {
    if ("aiuoFNK`".includes(ch)) continue;
    out += ch === "~" ? out.slice(-1) : ch;
  }
  return out;
}

// Returns 1–10, 11 for imperfect stems that are Form I or IV (indistinguishable), 0 if unknown.
export function verbForm(vowelled, root, imperfect) {
  // Only triliteral roots are handled; biliteral/quadriliteral stems would be mislabelled
  if (!TRILITERAL.test(root)) return 0;
  const sk = skeleton(vowelled);
  const n = root.length;
  const L = sk.length;
  const shadda = vowelled.includes("~");
  // |- (hamza + long a) on a hamza-initial root could be Form I, III or IV: don't guess
  if (!imperfect && root[0] === "A" && vowelled[0] === "|") return 0;
  if (!imperfect) {
    if (sk.startsWith("{st") && L === n + 3) return 10;
    if (sk.startsWith("{n") && L === n + 2) return 7;
    if (sk.startsWith("{") && L === n + 2 && sk[2] === "t") return 8;
    if (sk.startsWith("{") && shadda && L === n + 1) return 9;
    // for hamza-initial roots (root starts with A) the > is the root's own hamza, not the Form IV prefix
    if (sk[0] === ">" && L === n + 1 && root[0] !== "A") return 4;
  } else {
    if (sk.startsWith("st") && L === n + 2) return 10;
    if (sk.startsWith("n") && L === n + 1) return 7;
    if (L === n + 1 && sk[1] === "t" && !shadda) return 8;
  }
  if (sk[0] === "t" && L === n + 2) return sk[2] === "A" ? 6 : 5;
  if (L === n + 1 && sk[1] === "A") return 3;
  if (shadda && L === n + 1) return 2;
  if (L === n) {
    if (!imperfect) return 1;
    // Form IV imperfect stems always have -i-; any other stem vowel means Form I
    return vowelled[vowelled.length - 2] === "i" ? 11 : 1;
  }
  return 0;
}

export function formLabel(f) {
  // Form I/IV (11) is a guess, so it gets no label
  return f && f !== 11 ? `Form ${ROMAN[f]}` : "";
}

// Form number for a stem entry, or 0 if not a (perfect/imperfect) verb.
export function formForEntry(entry) {
  if (!entry.root) return 0;
  if (entry.pos === "Perfect verb") return verbForm(entry.vowelled, entry.root, false);
  if (entry.pos === "Imperfect verb") return verbForm(entry.vowelled, entry.root, true);
  return 0;
}

/**
 * Guess which verb Form a noun/adjective is derived from, from its pattern.
 * Returns { form: 1–10, kind } or null. Only handles triliteral roots, and only
 * participles; verbal nouns are not matched (unpredictable, or too easily confused with plurals).
 */
export function derivedForm(vowelled, root) {
  if (!TRILITERAL.test(root)) return null;
  const [r1, r2, r3] = root;
  const sk = skeleton(vowelled);
  const isMu = vowelled.startsWith("mu");
  // short vowel just before the final consonant: i = active, a = passive
  const v = vowelled.replace(/p$/, "");
  const beforeLast = v.length >= 2 ? v[v.length - 2] : "";
  const part = beforeLast === "i" ? "active participle" : beforeLast === "a" ? "passive participle" : "participle";

  // Form I participles
  if (sk === r1 + "A" + r2 + r3) return { form: 1, kind: "active participle" };
  if (sk === "m" + r1 + r2 + "w" + r3 && vowelled.startsWith("ma")) return { form: 1, kind: "passive participle" };

  // Forms II–X participles (mu- + stem)
  if (isMu) {
    const stems = {
      2: r1 + r2 + r2 + r3,
      3: r1 + "A" + r2 + r3,
      4: r1 + r2 + r3,
      5: "t" + r1 + r2 + r2 + r3,
      6: "t" + r1 + "A" + r2 + r3,
      7: "n" + r1 + r2 + r3,
      8: r1 + "t" + r2 + r3,
      10: "st" + r1 + r2 + r3,
    };
    for (const [f, st] of Object.entries(stems)) {
      // Forms II/V have a doubled middle consonant (shadda), which sets them apart from VIII
      if ((f === "2" || f === "5") && !vowelled.includes("~")) continue;
      if (sk === "m" + st) return { form: Number(f), kind: part };
    }
  }

  // Verbal nouns are deliberately not matched: their patterns collide with common plurals.
  return null;
}
