/** Guarda identificadores en este navegador y consulta siempre los datos vigentes. */
export class VisitPlan {
  constructor(storage) {
    this.storage = storage;
    this.key = 'cal-visit-plan';
    this.ids = [];
  }

  load() {
    if (!this.storage) return [...this.ids];
    try {
      const value = JSON.parse(this.storage?.getItem(this.key) || '[]');
      this.ids = Array.isArray(value)
        ? [...new Set(value.filter(id => Number.isSafeInteger(id) && id > 0))]
        : [];
    } catch {
      // Si el almacenamiento está bloqueado se conserva la selección en memoria.
    }
    return [...this.ids];
  }

  has(id) {
    return this.load().includes(Number(id));
  }

  toggle(id) {
    const number = Number(id);
    if (!Number.isSafeInteger(number) || number < 1) return false;
    const ids = this.load();
    const saved = !ids.includes(number);
    this.ids = saved ? [...ids, number] : ids.filter(value => value !== number);
    try {
      this.storage?.setItem(this.key, JSON.stringify(this.ids));
    } catch {
      // La lista sigue funcionando durante la sesión.
      this.storage = undefined;
    }
    return saved;
  }
}
