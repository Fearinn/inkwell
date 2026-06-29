import { CubeCard } from "../../components/cubes/Cubes";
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

    const { selectableCubes } = args;
    const { board } = this.game._cubes.stocks;

    board.setSelectionMode("single", selectableCubes);
    board.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(
        () => {
          this.game.performAction("actTakeCube", { cardId });
        },
        { text: _("take") },
      );

      this.game.unselectAllOtherStocks([board]);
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
          return _("You'll waste an use of this Technique");
        },
      },
    );
  }
}

interface Args {
  selectableCubes: CubeCard[];
}
