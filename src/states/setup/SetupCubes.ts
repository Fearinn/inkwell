import { CubeCard } from "../../components/cubes/Cubes";
import { SPACE } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { State } from "./../State";
import { ChooseSpace } from "./ChooseSpace";

export class SetupCubes extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const playerId = this.bga.players.getCurrentPlayerId();

    const { selectableSpacesIds } = args;

    const hand = this.game._cubes.stocks.hands[playerId];
    hand.setSelectionMode("single");

    hand.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.bga.states.setClientState("ChooseSpace", {
        descriptionmyturn: _("${you} must choose a space"),
        args: { cardId, selectableSpacesIds: selectableSpacesIds[cardId] },
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();

    const board = this.game._workspaces.stocks.boards[playerId];
    board.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {
  selectableSpacesIds: Record<CubeCard["id"], SPACE["id"][]>;
}
