// Langue du mod / Mod language: Gore.
// Français si le jeu est en français, anglais sinon. / French if the game is in French, English otherwise.
// Pour corriger un texte anglais : modifier la partie droite des lignes ci-dessous. / To fix an English text, edit the right-hand side below.
const langueDuJeu = () => { try { return JSON.parse(localStorage.getItem("megaship.settings") || "{}").gameplay?.language || "en"; } catch (_) { return "en"; } };
export const LANGUE = String(langueDuJeu()).startsWith("fr") ? "fr" : "en";

const EN = {
 "activé": "on",
 "désactivé": "off"
};

export const $t = (s) => (LANGUE === "en" ? EN[s] ?? s : s);
