import {
  CardStock,
  LineStock,
  SlotStock,
  type Manager,
} from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";
import { Pages } from "../pages/Pages";

export class Cubes extends Cards {
  protected readonly COLORS: CubeDatas["COLORS"];

  constructor(game: Game) {
    super(game);
    this.COLORS = this.gamedatas.COLORS;
  }

  private build(): void {
    const manager = new BgaCards.Manager<CubeCard>({
      animationManager: this.game.animations,
      type: "ink_cube",
      cardHeight: 21,
      cardWidth: 21,
      selectableCardStyle: {
        outlineSize: 0,
      },
      selectedCardStyle: {
        outlineSize: 2,
      },
      isCardVisible: () => {
        return true;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ type_arg: colorId }, element) => {
        const { label } = this.COLORS[colorId];
        this.bga.gameui.addTooltip(element.id, _(label), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`cubes/cube_${colorId}`)}.png)`;
      },
      autoPlace: {
        addSettings: ({ location, location_arg, spaceId }) => {
          if (location === "page") {
            const playerId = location_arg;

            const _Pages = new Pages(this.game);
            const pageCardId = _Pages.getPageCardId(playerId);

            return {
              forceToElement: document
                .getElementById(`ink_page-${pageCardId}`)
                .querySelector(`[data-space-id="${spaceId}"]`),
            };
          }

          if (location === "storage") {
            return {
              forceToElement: document.getElementById(
                `ink_innerStorage-${spaceId}`,
              ),
            };
          }

          if (location === "board") {
            return { fromElement: document.getElementById("player_boards") };
          }
        },
      },
    });

    const boardElement = document.getElementById("ink_cubeBoard");
    const { players } = this.gamedatas;

    const board = new BgaCards.SlotStock(manager, boardElement, {
      slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      mapCardToSlot: ({ location_arg: inkwellId }) => {
        return inkwellId;
      },
      autoPlace: ({ location }) => {
        return location === "board";
      },
      selectableSlotStyle: {
        class: "ink_inkwell-selectable",
      },
      selectedSlotStyle: {
        class: "ink_inkwell-selected",
      },
    });

    board.onCardAdded = ({ location_arg: inkwellId }) => {
      const inkwellCards = board.getCards().filter((card) => {
        return card.location_arg === inkwellId;
      });
      const cardCount = inkwellCards.length;

      if (cardCount > 3) {
        const cubeElements = inkwellCards.map((card) => {
          return board.getCardElement(card);
        });

        cubeElements.forEach((cubeElement) => {
          let scale = 1 - 0.05 * cardCount;
          if (scale < 0.7) {
            scale = 0.7;
          }

          cubeElement.style.zoom = `${scale}`;
        });
      }
    };

    const stocks: _cubes["stocks"] = {
      board,
      scoreTrack: new BgaCards.SlotStock(
        manager,
        document.getElementById("ink_scoreTrack"),
        {
          slotsIds: Array.from({ length: 50 }, (_, i) => i + 1),
          mapCardToSlot: ({ location_arg }) => {
            return location_arg;
          },
          gap: "4px",
        },
      ),
      extraScore50: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_extraScore-50"),
      ),
      extraScore100: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_extraScore-100"),
      ),
      hands: {},
      pages: {},
      storages: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_cubeHand-${playerId}`),
        {
          gap: "4px",
          autoPlace: ({ location, location_arg }) => {
            return location === "hand" && location_arg === playerId;
          },
        },
      );

      stocks.pages[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_cubePage-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "page" && location_arg === playerId;
          },
        },
      );

      stocks.storages[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_cubeStorage-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "storage" && location_arg === playerId;
          },
        },
      );
    });

    this.game._cubes = {
      manager,
      stocks,
    };

    boardElement
      .querySelectorAll("[data-slot-id]")
      .forEach((slotElement: HTMLElement) => {
        slotElement.classList.add("ink_inkwell");
        const slotId = Number(slotElement.dataset.slotId);

        if (slotId <= 3) {
          slotElement.dataset.shape = "star";
          return;
        }

        if (slotId <= 10) {
          slotElement.dataset.shape = "circle";
          return;
        }

        slotElement.dataset.shape = "diamond";
      });
  }

  public async setup(): Promise<void> {
    this.build();
    const { _cubes, gamedatas, keysToNumbers } = this.game;
    const { publicCubeCards, players } = gamedatas;

    const { manager } = _cubes;
    manager.placeCards(publicCubeCards);

    keysToNumbers(players).forEach((playerId) => {
      const player = this.bga.players.getPlayerById(playerId);
      this.game.updateScore(playerId, Number(player.score));
    });
  }
}

export interface _cubes<T = CubeCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
    scoreTrack: SlotStock<T>;
    extraScore50: LineStock<T>;
    extraScore100: LineStock<T>;
    hands: Record<number, LineStock<T>>;
    pages: Record<number, CardStock<T>>;
    storages: Record<number, CardStock<T>>;
  };
}

export interface CubeCard extends Omit<Card, "id"> {
  id: number | string;
  type: "common" | "gold";
  location?: "deck" | "goldSupply" | "board" | "hand" | "page" | "storage";
  spaceId?: number;
}

export interface CubeDatas {
  COLORS: Record<COLOR["id"], COLOR>;
  publicCubeCards: CubeCard[];
}

export interface COLOR {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
}
