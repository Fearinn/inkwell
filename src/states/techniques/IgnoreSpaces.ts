import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import {
  TechniqueCard,
  Techniques,
} from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { Undo } from "../turn/Undo";

export class PlaceExtraCubes extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const { selectableSpaces } = args;
    const _Spaces = new Spaces(this.game);

    _Spaces.setSelectionMode(
      "multiple",
      (spaceIds, selected) => {
        this.bga.statusBar.removeActionButtons();

        if (spaceIds.length === 0) {
          this.restoreButtons(args);
          return;
        }

        this.game.addButton(
          () => {
            this.game.performAction("actIgnoreSpace", {
              spaceIds: spaceIds,
            });
          },
          { text: _("turn Page") },
        );
      },
      selectableSpaces,
    );
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {
  selectableSpaces: SPACE["id"][];
}
