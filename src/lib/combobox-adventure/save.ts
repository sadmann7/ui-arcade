const STORAGE_KEY = "combobox-adventure:commands";

export function readSave(): string[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(saved)
      ? saved.filter((command) => typeof command === "string")
      : [];
  } catch {
    return [];
  }
}

export function writeSave(commands: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(commands));
  } catch {}
}
