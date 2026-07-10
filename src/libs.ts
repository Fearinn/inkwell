import type { BgaAnimations as BgaAnimationsType } from "../bga-animations";
import type { BgaCards as BgaCardsType } from "../bga-cards";
import type { BgaDice as BgaDiceType } from "../bga-dice";
import { BgaZoom as BgaZoomType } from "../bga-zoom";

export const BgaAnimations: typeof BgaAnimationsType =
  await globalThis.importEsmLib("bga-animations", "1.x");

export const BgaCards: typeof BgaCardsType = await globalThis.importEsmLib(
  "bga-cards",
  "1.x",
);

export const BgaDice: typeof BgaDiceType = await globalThis.importEsmLib(
  "bga-dice",
  "1.x",
);

export const BgaZoom: typeof BgaZoomType = await globalThis.importEsmLib(
  "bga-zoom",
  "1.x",
);
