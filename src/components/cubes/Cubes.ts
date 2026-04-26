import { SlotStock, type Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Cubes extends Cards {
  constructor(game: Game) {
    super(game);
  }

  private build(): void {
    const manager = new BgaCards.Manager<CubeCard>({
      animationManager: this.game.animations,
      type: "ink_cube",
      cardHeight: 21,
      cardWidth: 21,
      isCardVisible: () => {
        return true;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ type_arg: colorId }, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`cubes/cube_${colorId}`)})`;
      },
    });

    this.game._cubes = {
      manager,
      stocks: {
        board: new BgaCards.SlotStock(
          manager,
          document.getElementById("ink_cubeInkwells"),
          {
            slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
            mapCardToSlot: ({ location_arg: inkwellId }) => {
              return inkwellId;
            },
            autoPlace: ({ location }) => {
              return location === "board";
            },
          },
        ),
      },
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _cubes, gamedatas } = this.game;
    const { publicCubeCards } = gamedatas;

    const { manager } = _cubes;
    manager.placeCards(publicCubeCards);
  }
}

export interface _cubes<T = CubeCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
  };
}

interface CubeCard extends Card {}

export interface CubeDatas {
  publicCubeCards: CubeCard[];
}
