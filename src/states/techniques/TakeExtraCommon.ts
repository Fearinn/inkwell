import { CubeCard } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class TakeExtraCommon extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { selectableCubeCards } = args;
    const { board: cubeBoard } = this.game._cubes.stocks;

    cubeBoard.setSelectionMode("multiple", selectableCubeCards);
    cubeBoard.onSelectionChange = (selection, lastChange) => {
      if (selection.length > 2) {
        cubeBoard.unselectCard(lastChange, true);
        this.bga.dialogs.showMessage(
          _("You cannot select more than two cubes"),
          "error",
        );
        return;
      }

      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      if (selection.length === 2) {
        const cardsIds = selection.map(({ id }) => id);
        this.game.addButton(
          () => {
            this.game.performAction("actTakeCubes", {
              cardsIds,
            });
          },
          { text: _("take cubes") },
        );

        this.game.unselectAllOtherStocks([cubeBoard]);
        return;
      }

      this.restoreButtons(args);
    };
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
  selectableCubeCards: CubeCard[];
}
