import { CubeCard } from "../../components/cubes/Cubes";
import { TechniqueCard } from "../../components/techniques/Techniques";
import { Game } from "../../inkwell";
import { State } from "../State";

export class PlayerTurn extends State<Args> {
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

      this.game.addButton(() => {
        this.game.performAction("actTakeInkwell", { inkwellId });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);

    const { board } = this.game._cubes.stocks;
    board.setSlotSelectionMode("none");
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);

    this.game.addButton(
      () => {
        this.game.performAction("actTurnPage");
      },
      {
        text: _("turn page"),
        confirm: () => {
          return _("You'll score your page as it is");
        },
      },
    );
  }

  public async notif_takeInkwell(notif: {
    playerId: number;
    cards: CubeCard[];
  }): Promise<void> {
    const { playerId, cards } = notif;
    const hand = this.game._cubes.stocks.hands[playerId];
    await hand.addCards(cards);
  }

  public async notif_takeTechnique(notif: {
    playerId: number;
    card: TechniqueCard;
  }): Promise<void> {
    const { playerId, card } = notif;
    const hand = this.game._techniques.stocks.hands[playerId];
    await hand.addCard(card);
  }
}

interface Args {
  selectableInkwellsIds: number[];
}
