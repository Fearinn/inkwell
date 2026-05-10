import { Game } from "../../inkwell";
import { State } from "../State";

export class Undo<T> extends State<T> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: T, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);
  }

  protected onLeavingState(args: T, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
    this.game.removeUndo();
  }

  protected restoreButtons(args: T): void {
    super.restoreButtons(args);
    this.game.addUndo("actUndoTurn");
  }

  public notif_undoTurn(): void {}
}
