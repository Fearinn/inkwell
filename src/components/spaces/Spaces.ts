import { Game } from "../../inkwell";
import { Cards } from "../Cards";
import { COLOR } from "../cubes/Cubes";

export class Spaces extends Cards {
  protected readonly selectedClass = "ink_space-selected";
  protected readonly selectableClass = "ink_space-selectable";

  constructor(game: Game) {
    super(game);
  }

  public setSelectable(playerId: number): void {
    const { id: pageId } =
      this.game._pages.stocks.boards[playerId].getCards()[0];

    const spaceElements: NodeListOf<HTMLElement> = document
      .getElementById(`ink_page-${pageId}`)
      .querySelectorAll("[data-space-id]");

    spaceElements.forEach((spaceElement) => {
      spaceElement.classList.add(this.selectableClass);

      spaceElement.onclick = () => {
        this.toggleSelection(spaceElement, spaceElements);
      };
    });
  }

  public toggleSelection(
    selectedElement: HTMLElement,
    otherElements: NodeListOf<HTMLElement>,
  ): number {
    selectedElement.classList.toggle(this.selectedClass);
    selectedElement.classList.toggle(this.selectableClass);

    otherElements.forEach((otherElement) => {
      if (otherElement.dataset.spaceId !== selectedElement.dataset.spaceId) {
        otherElement.classList.add(this.selectableClass);
        otherElement.classList.remove(this.selectedClass);
      }
    });

    if (selectedElement.classList.contains(this.selectedClass)) {
      return Number(selectedElement.dataset.spaceId);
    }
  }
}

export interface SPACE {
  type: "illustration" | "standalone" | "multiplier";
  colorId: COLOR["id"];
  illustrationId: number;
}
