import { CubeCard } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class TakeExtraCircle extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { selectableInkwells, selectableCubeCards, canIgnoreCubes } = args;
    const { board: cubeBoard } = this.game._cubes.stocks;

    if (canIgnoreCubes) {
      cubeBoard.setSelectionMode("multiple", selectableCubeCards);
      cubeBoard.setSlotSelectionMode("none");
      cubeBoard.onSlotSelectionChange = () => {};

      cubeBoard.onSelectionChange = (selection, lastChange) => {
        if (selection.length > 0 && lastChange) {
          const inkwellId = lastChange.location_arg;
          const invalidCards = selection.filter(
            (card) => card.location_arg !== inkwellId,
          );

          if (invalidCards.length > 0) {
            invalidCards.forEach((card) => cubeBoard.unselectCard(card, true));
            return;
          }
        }

        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          return;
        }

        this.game.addButton(
          () => {
            this.game.performAction("actTakeCubes", {
              cardsIds: selection.map(({ id }) => id),
            });
          },
          { text: _("take cubes") },
        );

        this.game.unselectAllOtherStocks([cubeBoard]);
      };
    } else {
      cubeBoard.setSelectionMode("none");
      cubeBoard.onSelectionChange = () => {};
      cubeBoard.setSlotSelectionMode("single", selectableInkwells);
      cubeBoard.onSlotSelectionChange = (selection, inkwellId) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          return;
        }

        this.game.addButton(
          () => {
            this.game.performAction("actTakeInkwell", { inkwellId });
          },
          { text: _("take inkwell") },
        );

        this.game.unselectAllOtherStocks([cubeBoard]);
      };
    }
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }
}

interface Args {
  selectableInkwells: number[];
  selectableCubeCards: CubeCard[];
  canIgnoreCubes: boolean;
}
