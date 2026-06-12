import { Manager, SlotStock } from "../../../bga-dice";
import { Game } from "../../inkwell";
import { BgaDice } from "../../libs";
import { Card, Cards } from "../Cards";

export class Dice extends Cards {
  constructor(game: Game) {
    super(game);
  }

  private build(): void {
    const manager = new BgaDice.Manager<DiceCard>({
      animationManager: this.game.animations,
      type: "ink_dice",
      size: 32,
      getDieFace: ({ face }) => face,
      setupDieDiv: (dice, element) => {
        element.classList.add("ink_dice");
        this.bga.gameui.addTooltip(element.id, _("die"), "");
      },
      setupFaceDiv: (dice, element, face) => {
        element.classList.add("ink_diceFace");
        element.style.backgroundPosition = `${(face - 1) * -100}%`;
      },
    });

    this.game._dice = {
      manager,
      stocks: {
        board: new BgaDice.SlotStock(
          manager,
          document.getElementById("ink_diceSlots"),
          {
            slotsIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
            mapDieToSlot: ({ location_arg: slotId }) => {
              return slotId;
            },
            autoPlace: () => true,
          },
        ),
      },
    };
  }

  public setup(): void {
    this.build();
    const { dice } = this.gamedatas;

    if (!dice) {
      return;
    }

    this.game._dice.manager.placeDie(dice);
  }
}

export interface DiceCard extends Card {
  face: number;
}

export interface _dice<T = DiceCard> {
  manager: Manager<T>;
  stocks: {
    board: SlotStock<T>;
  };
}

export interface DiceDatas {
  dice: DiceCard;
}
