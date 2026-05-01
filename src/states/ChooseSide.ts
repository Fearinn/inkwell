import { Game } from "../inkwell";
import { State } from "./State";

export class ChooseSide extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    const { boards } = this.game._workspaces.stocks;
    const playerId = this.bga.players.getCurrentPlayerId();
    const board = boards[playerId];

    board.setSelectionMode("single");
    board.onCardClick = (card) => {
      board.flipCard(card);
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }
}

interface Args {}
