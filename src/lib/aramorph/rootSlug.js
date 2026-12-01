/**
 * URL-safe, case-insensitive-safe slugs for Buckwalter roots.
 * Plain lowercase letters pass through ("ktb" -> "ktb"); anything else is
 * escaped with "_" so the mapping stays reversible and no two roots collide
 * on case-insensitive filesystems.
 */
const SPECIAL = {
  "'": "0", "|": "1", ">": "2", "&": "3", "<": "4",
  "$": "5", "*": "6", "}": "7", "{": "8", "`": "9", "/": ".",
};
const UNSPECIAL = Object.fromEntries(Object.entries(SPECIAL).map(([k, v]) => [v, k]));

export function rootToSlug(root) {
  let out = "";
  for (const ch of root) {
    if (ch in SPECIAL) out += "_" + SPECIAL[ch];
    else if (ch >= "A" && ch <= "Z") out += "_" + ch.toLowerCase();
    else out += ch;
  }
  return out;
}

export function slugToRoot(slug) {
  let out = "";
  for (let i = 0; i < slug.length; i++) {
    if (slug[i] === "_") {
      const c = slug[++i];
      out += c in UNSPECIAL ? UNSPECIAL[c] : c.toUpperCase();
    } else out += slug[i];
  }
  return out;
}

export const ROOT_BASE = "/languages/arabic/root/";
