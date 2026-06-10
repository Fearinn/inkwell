import { SPACE, Spaces } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class IgnoreSpaces extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const { selectableSpaces, nbr } = args;
    const _Spaces = new Spaces(this.game);

    _Spaces.setSelectionMode(
      "multiple",
      (selection) => {
        this.bga.statusBar.removeActionButtons();

        if (selection.length === 0) {
          this.restoreButtons(args);
          return;
        }

        if (selection.length > nbr) {
          this.bga.dialogs.showMessage(
            _("You cannot ignore more spaces"),
            "error",
          );
          _Spaces.setSelectionMode("none");
          _Spaces.setSelectionMode("multiple");

          this.restoreButtons(args);
          return;
        }

        this.game.addButton(
          () => {
            this.game.performAction("actIgnoreSpaces", {
              spaceIds: selection,
            });
          },
          {
            text: _("turn Page"),
            confirm: () => {
              return _("You'll score your Page as it is");
            },
          },
        );
      },
      selectableSpaces,
    );
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actIgnoreSpaces", {
          spaceIds: [],
        });
      },
      {
        text: _("turn Page"),
        confirm: () => {
          return _("You'll score your Page as it is");
        },
      },
    );
  }
}

interface Args {
  selectableSpaces: SPACE["id"][];
  nbr: number;
}
