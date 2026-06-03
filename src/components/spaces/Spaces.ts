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
    selectionMode: "none" | "single",
    onSelectionChange = (spaceId: SPACE["id"], selected?: boolean) => {},
    selectableSpaces?: SPACE["id"][],
  ): void {
    const spaceElements: NodeListOf<HTMLElement> = document.querySelectorAll("[data-space-id]");

    if (selectionMode === "none") {
      spaceElements.forEach((spaceElement) => {
        spaceElement.classList.remove(this.selectableClass);
        spaceElement.classList.remove(this.selectedClass);
        spaceElement.classList.remove(this.unselectableClass);
        spaceElement.onclick = undefined;
      });

      return;
    }

    if (selectionMode === "single") {
      spaceElements.forEach((spaceElement) => {
        const spaceId = Number(spaceElement.dataset.spaceId);
        spaceElement.classList.remove(this.unselectableClass);

        if (selectableSpaces && !selectableSpaces.includes(spaceId)) {
          spaceElement.classList.add(this.unselectableClass);
          spaceElement.onclick = undefined;
          return;
        }

        spaceElement.classList.add(this.selectableClass);

        spaceElement.onclick = () => {
          this.toggleSelection(spaceElement, onSelectionChange);
        };
      });

      return;
    }
  }

  public toggleSelection(
    selectedElement: HTMLElement,
    onSelectionChange: (spaceId: SPACE["id"], selected?: boolean) => void,
  ): void {
    selectedElement.classList.toggle(this.selectedClass);

    const selectedSpaceId = Number(selectedElement.dataset.spaceId);
    const spaceElements = this.getSpaceElements();

    spaceElements.forEach((spaceElement) => {
      const spaceId = Number(spaceElement.dataset.spaceId);

      if (spaceId !== selectedSpaceId) {
        spaceElement.classList.add(this.selectableClass);
        spaceElement.classList.remove(this.selectedClass);
      }
    });

    if (selectedElement.classList.contains(this.selectedClass)) {
      onSelectionChange(selectedSpaceId, true);
      return;
    }

    onSelectionChange(selectedSpaceId, false);
  }
}

export interface SPACE {
  id: number;
  type: "illustration" | "standalone" | "multiplier";
  colorId: COLOR["id"];
  illustrationId: number;
}
