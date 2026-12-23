import { $t } from "./langue.js?v=0.1.1";
// Effets gore stylisés pour Dropnauts (beta).
// F10 active/désactive les effets. Les véhicules sans corps articulé sont ignorés.

export default function setup(api) {
  const game = () => window.__game;
  const hooked = new WeakSet();
  const effects = new Set();
  let enabled = true;
  let raf = 0;
  let lastNotice = 0;

  const firstMesh = (root) => {
    let found = null;
    root?.traverse?.((o) => { if (!found && o?.isMesh && o.geometry && o.material) found = o; });
    return found;
  };

  const addDebris = (u, g) => {
    const body = u.body;
    const candidates = [body?.legL, body?.legR].filter(Boolean);
    if (!candidates.length || !g.scene || !u.pos) return;

    // Détache une jambe articulée du modèle et la pose à côté du corps.
    const index = Math.random() < 0.5 ? 0 : candidates.length - 1;
    const limb = candidates[index];
    const fragment = limb.clone?.(true);
    if (!fragment) return;
    limb.visible = false;
    fragment.position.set(
      u.pos.x + (Math.random() - 0.5) * 0.9,
      0.08,
      u.pos.z + (Math.random() - 0.5) * 0.9
    );
    fragment.rotation.set(Math.PI / 2, u.mesh?.rotation?.y || 0, (Math.random() - 0.5) * 0.6);
    g.scene.add(fragment);
    effects.add({ object: fragment, until: performance.now() + 12000 });

    // Petites flaques sombres, fabriquées avec une géométrie du modèle du jeu.
    const mesh = firstMesh(limb);
    if (!mesh) return;
    const Mesh = mesh.constructor;
    const geometry = mesh.geometry.clone?.();
    const Material = mesh.material.constructor;
    if (!geometry || !Material) return;
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const material = new Material({ color: 0x641b1b, transparent: true, opacity: 0.82, depthWrite: false });
      const stain = new Mesh(geometry, material);
      const size = 0.14 + Math.random() * 0.22;
      stain.position.set(u.pos.x + (Math.random() - 0.5) * 1.2, 0.025, u.pos.z + (Math.random() - 0.5) * 1.2);
      stain.rotation.set(-Math.PI / 2, Math.random() * Math.PI, 0);
      stain.scale.set(size, size * 0.55, 0.025);
      g.scene.add(stain);
      effects.add({ object: stain, material, until: performance.now() + 18000 });
    }
    if (!raf) raf = requestAnimationFrame(animate);
  };

  const onDeath = (u) => {
    if (!enabled || u._goreHandled) return;
    u._goreHandled = true;
    try { addDebris(u, game()); } catch (e) { console.warn("[gore] effet", e); }
  };

  const hookUnit = (u) => {
    if (!u || hooked.has(u) || typeof u.damage !== "function" || u.isVehicle) return;
    hooked.add(u);
    const damage = u.damage;
    u.damage = function (...args) {
      const wasAlive = this.alive !== false;
      const result = damage.apply(this, args);
      if (wasAlive && this.alive === false) onDeath(this);
      else if (wasAlive) setTimeout(() => { if (this.alive === false) onDeath(this); }, 0);
      return result;
    };
  };

  const scan = () => {
    const g = game();
    if (!g) return;
    for (const u of g.units || []) hookUnit(u);
    for (const u of g.enemies || []) hookUnit(u);
  };

  const animate = (now) => {
    raf = 0;
    for (const fx of [...effects]) {
      if (now >= fx.until || !fx.object?.parent) {
        fx.object?.parent?.remove(fx.object);
        fx.object?.geometry?.dispose?.();
        if (fx.material) fx.material.dispose?.();
        effects.delete(fx);
      }
    }
    if (effects.size) raf = requestAnimationFrame(animate);
  };

  const keydown = (ev) => {
    if (ev.key !== "F10") return;
    ev.preventDefault();
    enabled = !enabled;
    const g = game();
    if (g?.alert) g.alert("Gore " + (enabled ? $t("activé") : $t("désactivé")), "info", 3);
  };

  scan();
  const timer = setInterval(scan, 500);
  window.addEventListener("keydown", keydown, true);
  const cleanup = () => {
    clearInterval(timer);
    window.removeEventListener("keydown", keydown, true);
    if (raf) cancelAnimationFrame(raf);
    for (const fx of effects) fx.object?.parent?.remove(fx.object);
    effects.clear();
  };
  return cleanup;
}
