import { CubeCard } from "../../components/cubes/Cubes";
import { Spaces } from "../../components/spaces/Spaces";
import { Game } from "../../inkwell";
import { State } from "./../State";

export class Setup extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
  }

  protected onPlayerActivationChange(
    args: Args,
    isCurrentPlayerActive: boolean,
  ): void {
    super.onPlayerActivationChange(args, isCurrentPlayerActive);

    if (!isCurrentPlayerActive) {
      this.restoreButtons(args);
    }

    const playerId = this.bga.players.getCurrentPlayerId();

    const board = this.game._cubes.stocks.hands[playerId];
    board.setSelectionMode("none");

    const _Spaces = new Spaces(this.game);
    _Spaces.setSelectionMode("none");
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    this.onPlayerActivationChange(args, false);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
    this.game.addUndo("actUndoSetup");
  }

  public async notif_undoSetup(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
  }
}

interface Args {}
