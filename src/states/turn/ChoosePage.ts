import { PageCard } from "../../components/pages/Pages";
import { Game } from "../../inkwell";
import { Undo } from "./Undo";

export class ChoosePage extends Undo<Args> {
  constructor(game: Game) {
    super(game);
  }

  protected onEnteringState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onEnteringState(args, isCurrentPlayerActive);

    if (!this.bga.players.isCurrentPlayerActive()) {
      return;
    }

    this.restoreButtons(args);
    const { choosablePages } = args;

    const { board } = this.game._pages.stocks;
    board.setSelectionMode("single", choosablePages);

    board.onSelectionChange = (selection, { id: cardId }) => {
      this.bga.statusBar.removeActionButtons();

      if (selection.length === 0) {
        this.restoreButtons(args);
        return;
      }

      this.game.addButton(() => {
        this.game.performAction("actChoosePage", { cardId });
      });
    };
  }

  protected onLeavingState(args: Args, isCurrentPlayerActive: boolean): void {
    super.onLeavingState(args, isCurrentPlayerActive);
  }

  protected restoreButtons(args: Args): void {
    super.restoreButtons(args);
  }

  public async notif_choosePage(notif: { card: PageCard }): Promise<void> {
    const { card } = notif;
    const { manager } = this.game._pages;

    await manager.placeCard(card);
  }

  public async notif_takePage(notif: {
    playerId: number;
    card: PageCard;
  }): Promise<void> {
    const { playerId, card } = notif;

    const { stocks } = this.game._pages;
    const hand = stocks.hands[playerId];

    await hand.addCard(card, {
      fromElement: document.getElementById("player_boards"),
    });
  }
}

interface Args {
  playerLevel: number;
  choosablePages: PageCard[];
}
