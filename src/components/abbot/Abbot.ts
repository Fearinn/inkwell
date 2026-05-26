import { SlotStock, type Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Cards } from "../Cards";

export class Abbot extends Cards {
  constructor(game: Game) {
    super(game);
  }

  private build(): void {
    const manager = new BgaCards.Manager<AbbotCard>({
      animationManager: this.game.animations,
      type: "ink_abbot",
      cardHeight: 50,
      cardWidth: 50,
      getId: () => {
        return 1;
      },
      isCardVisible: () => {
        return true;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
        this.bga.gameui.addTooltip(element.id, _("Abbot"), "");
      },
      setupFrontDiv: (card, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`abbot.svg`)})`;
      },
    });

    this.game._abbot = {
      manager,
      stocks: {
        board: new BgaCards.SlotStock(
          manager,
          document.getElementById("ink_abbotSlots"),
          {
            slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9],
            mapCardToSlot: ({ slotId }) => {
              return slotId;
            },
            autoPlace: () => {
              return true;
            },
          },
        ),
      },
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _abbot, gamedatas } = this.game;
    const { round } = gamedatas;

    if (round === 10) {
      return;
    }

    const { manager } = _abbot;
    manager.placeCard({ slotId: round });
  }
}

export interface _abbot<T = AbbotCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
  };
}

interface AbbotCard {
  slotId: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
}

export interface AbbotDatas {
  round: AbbotCard["slotId"];
}
