import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE, Spaces } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { State } from "./../State";

export class ChooseSpace extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { cardId, selectableSpacesIds } = args;
    const _Spaces = new Spaces(this.game);

    _Spaces.setSelectionMode(
      "single",
      (spaceId, selected) => {
        this.bga.statusBar.removeActionButtons();

        if (!selected) {
          this.restoreButtons(args);
          return;
        }

        this.game.addButton({ text: _("confirm") }, () => {
          this.game.performAction("actSetupCube", { cardId, spaceId });
        });
      },
      selectableSpacesIds,
    );
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {
  cardId: CubeCard["id"];
  selectableSpacesIds: SPACE["id"][];
}
