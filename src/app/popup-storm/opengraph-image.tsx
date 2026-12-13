import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt =
  "Popup Storm on UI Arcade: its title and description beside its cartridge art.";
export const size = { width: 2400, height: 1260 };
export const contentType = "image/png";

export default async function Image() {
  const png = await readFile(join(process.cwd(), "src/app/popup-storm/og.png"));
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": contentType },
  });
}
