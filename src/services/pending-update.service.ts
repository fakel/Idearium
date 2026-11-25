export type UpdateStage = 'confirm' | 'editing' | 'adjusting';

export interface PendingUpdate {
  path: string;
  title: string;
  /** Cuerpo propuesto (ya revisado por el LLM o corregido a mano). */
  updated: string;
  originalHash: string;
  stage: UpdateStage;
  createdAt: number;
  expiresAt: number;
}

/**
 * Actualización de nota pendiente de confirmación. Vive en memoria,
 * igual que PendingOcrStore: si el bot se reinicia, se pierde.
 */
export class PendingUpdateStore {
  private readonly pending = new Map<number, PendingUpdate>();

  constructor(
    private readonly ttlMs = 15 * 60 * 1000,
    private readonly now: () => number = Date.now,
  ) {}

  create(
    chatId: number,
    path: string,
    title: string,
    updated: string,
    originalHash: string,
  ): PendingUpdate {
    const now = this.now();
    const pending: PendingUpdate = {
      path,
      title,
      updated,
      originalHash,
      stage: 'confirm',
      createdAt: now,
      expiresAt: now + this.ttlMs,
    };
    this.pending.set(chatId, pending);
    return pending;
  }

  get(chatId: number): PendingUpdate | undefined {
    const pending = this.pending.get(chatId);
    if (!pending) return undefined;
    if (this.now() > pending.expiresAt) {
      this.pending.delete(chatId);
      return undefined;
    }
    return pending;
  }

  has(chatId: number): boolean {
    return this.get(chatId) !== undefined;
  }

  /** Corrección manual o ajuste asistido: guarda el texto y vuelve a confirmar. */
  updateText(chatId: number, updated: string): PendingUpdate | undefined {
    const pending = this.get(chatId);
    if (!pending) return undefined;
    pending.updated = updated;
    pending.stage = 'confirm';
    pending.expiresAt = this.now() + this.ttlMs;
    return pending;
  }

  setStage(chatId: number, stage: UpdateStage): PendingUpdate | undefined {
    const pending = this.get(chatId);
    if (!pending) return undefined;
    pending.stage = stage;
    return pending;
  }

  clear(chatId: number): boolean {
    return this.pending.delete(chatId);
  }

  get size(): number {
    return this.pending.size;
  }
}
