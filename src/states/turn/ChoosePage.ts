import { PageCard } from "../../components/pages/Pages";
import { TechniqueCard } from "../../components/techniques/Techniques";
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

    const { board } = this.game._pages.stocks;
    board.setSelectionMode("single");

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

  public async notif_revealPageDeck(notif: {
    cards: PageCard[];
  }): Promise<void> {
    const { cards } = notif;
    await this.game._pages.manager.placeCards(cards);
  }

  public async notif_choosePage(notif: { card: PageCard }): Promise<void> {
    const { card } = notif;
    const { manager, stocks } = this.game._pages;

    await manager.placeCard(card);
    await stocks.board.removeAll({
      slideTo: document.getElementById("player_boards"),
    });
  }

  public async notif_takePage(notif: {
    playerId: number;
    card: PageCard;
  }): Promise<void> {
    const { playerId, card } = notif;
    const hand = this.game._pages.stocks.hands[playerId];

    await hand.addCard(card, {
      fromElement: document.getElementById("player_boards"),
    });
  }
}

interface Args {}
