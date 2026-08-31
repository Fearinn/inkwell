import { Game } from "../../inkwell";
import { COLOR } from "../cubes/Cubes";
import { Cards } from "../Cards";
import { Pages } from "../pages/Pages";

export class Spaces extends Cards {
  protected readonly selectedClass = "ink_space-selected";
  protected readonly selectableClass = "ink_space-selectable";
  protected readonly unselectableClass = "ink_space-unselectable";
  protected readonly _Pages: Pages;

  constructor(game: Game) {
    super(game);
    this._Pages = new Pages(this.game);
  }

  private getSpaceElements(): NodeListOf<HTMLElement> {
    const playerId = this.bga.players.getCurrentPlayerId();
    const pageCardId = this._Pages.getPageCardId(playerId);

    const spaceElements: NodeListOf<HTMLElement> = document
      .getElementById(`ink_page-${pageCardId}`)
      .querySelectorAll("[data-space-id]");

    return spaceElements;
  }

  public setSelectionMode(
    selectionMode: "none" | "single" | "multiple",
    onSelectionChange = (selection: SPACE["id"][], spaceId: SPACE["id"]) => {},
    selectableSpaces?: SPACE["id"][],
  ): void {
    if (selectionMode === "none") {
      document
        .querySelectorAll("[data-space-id]")
        .forEach((spaceElement: HTMLElement) => {
          spaceElement.classList.remove(this.unselectableClass);
          spaceElement.classList.remove(this.selectableClass);
          spaceElement.classList.remove(this.selectedClass);
          spaceElement.onclick = undefined;
        });

      return;
    }

    const spaceElements = this.getSpaceElements();

    spaceElements.forEach((spaceElement) => {
      const spaceId = Number(spaceElement.dataset.spaceId);
      spaceElement.classList.remove(this.unselectableClass);

      if (selectableSpaces && !selectableSpaces.includes(spaceId)) {
        spaceElement.classList.add(this.unselectableClass);
        spaceElement.classList.remove(this.selectableClass);
        spaceElement.classList.remove(this.selectedClass);
        spaceElement.onclick = undefined;
        return;
      }

      spaceElement.classList.add(this.selectableClass);
      spaceElement.onclick = () => {
        this.toggleSelection(spaceElement, selectionMode, onSelectionChange);
      };
    });
  }

  public toggleSelection(
    targetElement: HTMLElement,
    selectionMode: "single" | "multiple",
    onSelectionChange: (selection: SPACE["id"][], spaceId: SPACE["id"]) => void,
  ): void {
    targetElement.classList.toggle(this.selectedClass);

    const targetSpaceId = Number(targetElement.dataset.spaceId);
    const spaceElements = this.getSpaceElements();

    if (selectionMode === "single") {
      spaceElements.forEach((spaceElement) => {
        const spaceId = Number(spaceElement.dataset.spaceId);

        if (spaceId !== targetSpaceId) {
          spaceElement.classList.add(this.selectableClass);
          spaceElement.classList.remove(this.selectedClass);
        }
      });
    }

    const selection = Array.from(
      document.querySelectorAll(`[data-space-id].${this.selectedClass}`),
    ).map((element: HTMLElement) => {
      return Number(element.dataset.spaceId);
    });

    onSelectionChange(selection, targetSpaceId);
  }
}

export interface SPACE {
  id: number;
  type: "illustration" | "standalone" | "multiplier";
  colorId: COLOR["id"];
  illustrationId: number;
}
