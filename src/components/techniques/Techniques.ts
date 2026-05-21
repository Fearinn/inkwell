import {
  CardStock,
  LineStock,
  SlotStock,
  type Manager,
} from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Techniques extends Cards {
  protected readonly TECHNIQUES: TechniqueDatas["TECHNIQUES"];

  constructor(game: Game) {
    super(game);
    this.TECHNIQUES = this.gamedatas.TECHNIQUES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<TechniqueCard>({
      animationManager: this.game.animations,
      type: "ink_technique",
      cardHeight: 90,
      cardWidth: 124.2,
      isCardVisible: () => {
        return true;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ type_arg: techniqueId }, element) => {
        const { description } = this.TECHNIQUES[techniqueId];
        this.bga.gameui.addTooltip(element.id, _(description), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`techniques/technique_${techniqueId}.jpg`)})`;
      },
      autoPlace: {
        addSettings: ({ location }) => {
          if (location === "board") {
            return {
              fromElement: document.getElementById("player_boards"),
            };
          }
        },
      },
    });

    const stocks: _techniques["stocks"] = {
      board: new BgaCards.SlotStock(
        manager,
        document.getElementById("ink_techniqueInkwells"),
        {
          slotsIds: [11, 12, 13, 14, 15, 16],
          mapCardToSlot: ({ location_arg: inkwellId }) => {
            return inkwellId;
          },
          autoPlace: ({ location }) => {
            return location === "board";
          },
        },
      ),
      hands: {},
      permanents: {},
    };

    const { players } = this.gamedatas;

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_techniqueHand-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "hand" && location_arg === playerId;
          },
          selectableCardStyle: {
            outlineSize: 3,
          },
          selectedCardStyle: {
            outlineSize: 3,
          },
        },
      );

      stocks.permanents[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_techniquePermanent-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "permanent" && location_arg === playerId;
          },
        },
      );
    });

    this.game._techniques = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _techniques, gamedatas } = this.game;
    const { publicTechniqueCards } = gamedatas;

    const { manager } = _techniques;
    manager.placeCards(publicTechniqueCards);
  }
}

export interface _techniques<T = TechniqueCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
    hands: Record<number, CardStock<T>>;
    permanents: Record<number, LineStock<T>>;
  };
}

export interface TechniqueCard extends Card {
  location: "board" | "hand" | "permanent";
}

interface TECHNIQUE {
  id: number;
  description: string;
}

export interface TechniqueDatas {
  TECHNIQUES: Record<TECHNIQUE["id"], TECHNIQUE>;
  publicTechniqueCards: TechniqueCard[];
}
