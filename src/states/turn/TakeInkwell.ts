import { CubeCard } from "../../components/cubes/Cubes";
import { Game } from "../../inkwell";
import { State } from "./../State";

export class TakeInkwell extends State<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);

    const { selectableInkwellsIds } = args;
    const { board } = this.game._cubes.stocks;

    board.setSlotSelectionMode("single", selectableInkwellsIds);
    board.onSlotSelectionChange = (selection, inkwellId) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton({ text: _("confirm") }, () => {
        this.game.performAction("actTakeInkwell", { inkwellId });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const { board } = this.game._cubes.stocks;
    board.setSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_takeInkwell(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
  }
}

interface Args {
  selectableInkwellsIds: number[];
}
