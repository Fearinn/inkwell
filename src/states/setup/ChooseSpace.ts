import { Spaces } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { State } from "./../State";

export class ChooseSpace extends State<Args> {
  protected readonly _Spaces: Spaces;

  constructor(game: Game) {
    super(game);
    this._Spaces = new Spaces(this.game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const playerId = this.bga.players.getCurrentPlayerId();

    this._Spaces.setSelectable(playerId);
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    const playerId = this.bga.players.getCurrentPlayerId();
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {}
