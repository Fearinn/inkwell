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

    const { selectableInkwells } = args;
    const { board: cubeBoard } = this.game._cubes.stocks;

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

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const { board: cubeBoard } = this.game._cubes.stocks;
    cubeBoard.setSlotSelectionMode("none");
  }
}

interface Args {
  selectableInkwells: number[];
}
