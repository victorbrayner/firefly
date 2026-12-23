export type BackupContent = { name: string; content: Buffer };

// Onde as cópias ficam. O resto do sistema só conhece esta classe, não o Google Drive.
export abstract class BackupStore {
  /* Guarda a cópia e apaga as de nome anterior a `oldest`. Rejeita se algo não terminar. */
  abstract save(backup: BackupContent, oldest: string): Promise<void>;
}
