import { SlotStock, type Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Techniques extends Cards {
  constructor(game: Game) {
    super(game);
  }

  private build(): void {
    const manager = new BgaCards.Manager<TechniqueCard>({
      animationManager: this.game.animations,
      type: "ink_technique",
      cardHeight: 21,
      cardWidth: 21,
      isCardVisible: () => {
        return true;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ type_arg: techniqueId }, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`techniques/technique_${techniqueId}.jpg`)})`;
      },
    });

    this.game._techniques = {
      manager,
      stocks: {
        board: new BgaCards.SlotStock(
          manager,
          document.getElementById("ink_techniqueSlots"),
          {
            slotsIds: [11, 12, 13, 14, 15, 16],
            mapCardToSlot: ({ location_arg: slotId }) => {
              return slotId;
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
  };
}

interface TechniqueCard extends Card {
  location: "board" | "hand";
}

export interface TechniqueDatas {
  publicTechniqueCards: TechniqueCard[];
}
