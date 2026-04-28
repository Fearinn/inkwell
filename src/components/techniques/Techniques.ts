import { SlotStock, type Manager } from "../../../bga-cards.d";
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
        console.log(this.TECHNIQUES);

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

interface TECHNIQUE {
  id: number;
  description: string;
}

export interface TechniqueDatas {
  TECHNIQUES: Record<TECHNIQUE["id"], TECHNIQUE>;
  publicTechniqueCards: TechniqueCard[];
}
