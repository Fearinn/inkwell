import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class TakeExtraGold extends Undo<Args> {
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
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actSkip");
      },
      {
        text: _("skip"),
        type: "alert",
        confirm: () => {
          return _("You'll waste the immediate use of this Technique");
        },
      },
    );
  }
}

interface Args {
  selectableInkwells: number[];
}
