import { CubeCard } from "../components/cubes/Cubes";
import { PageCard } from "../components/pages/Pages";
import { TechniqueCard } from "../components/techniques/Techniques";
import { Game, InkGamedatas } from "../inkwell";

export class State<T = any> {
  protected readonly game: Game;
  protected readonly bga: Bga;

  constructor(game: Game) {
    this.game = game;
    this.bga = this.game.bga;
  }

  protected onEnteringState(args: T, isCurrentPlayerActive: boolean): void {}

  protected onPlayerActivationChange(
    args: T,
    isCurrentPlayerActive: boolean,
  ): void {}

  protected onLeavingState(args: T, isCurrentPlayerActive: boolean): void {
    this.game.disableAllSelections();
    this.game.removeUndo();
  }

  protected restoreButtons(args: T): void {}

  public async notif_placeCube(notif: {
    playerId: number;
    card: CubeCard;
  }): Promise<void> {
    const { card } = notif;
    const { manager } = this.game._cubes;
    await manager.placeCard(card);
  }

  public async notif_refillInkwell(notif: {
    cards: CubeCard[];
  }): Promise<void> {
    const { cards } = notif;

    await this.game._cubes.manager.placeCards(cards);
    await this.bga.gameui.wait(500);
  }

  public async notif_refillTechnique(notif: {
    card: TechniqueCard;
  }): Promise<void> {
    const { card } = notif;
    await this.game._techniques.manager.placeCard(card);
  }

  public async notif_advanceAbbot(notif: {
    round: InkGamedatas["round"];
  }): Promise<void> {
    const { round } = notif;
    const { manager } = this.game._abbot;
    const card = { slotId: round };

    if (round === 10) {
      await manager.removeCard(card, {
        slideTo: document.getElementById("player_boards"),
      });
      return;
    }

    await manager.placeCard(card);
  }

  public async notif_clearWorkspace(notif: {
    cards: TechniqueCard[];
  }): Promise<void> {
    const { cards } = notif;
    await this.game._techniques.manager.placeCards(cards);
  }

  public async notif_clearPage(notif: { playerId: number }): Promise<void> {
    const { playerId } = notif;
    const { manager, stocks } = this.game._cubes;

    const page = stocks.pages[playerId];
    const cards = page.getCards();

    cards.forEach((card) => {
      manager.removeCard(card, {
        slideTo: document.getElementById("player_boards"),
      });
    });

    await this.bga.gameui.wait(500);
  }

  public async notif_scorePage(notif: {
    playerId: number;
    points: number;
  }): Promise<void> {
    const { playerId, points } = notif;
    await this.game.displayScoring(
      `ink_pageHand-${playerId}`,
      playerId,
      points,
    );
  }

  public async notif_scoreWorkspace(notif: {
    playerId: number;
    points: number;
  }): Promise<void> {
    const { playerId, points } = notif;
    await this.game.displayScoring(
      `ink_workspaceHand-${playerId}`,
      playerId,
      points,
    );
  }

  public async notif_turnPage(notif: { card: PageCard }): Promise<void> {
    const { card } = notif;
    const { manager } = this.game._pages;

    manager.updateCardInformations(card);
    manager.flipCard(card);

    await this.bga.gameui.wait(500);
  }

  public async notif_setPlayerCounter(notif: {
    playerId: number;
    name: string;
    value: number;
  }): Promise<void> {
    const { playerId, name, value } = notif;

    if (name === "player_score") {
      this.game.updateScore(playerId, value);
    }
  }

  public async notif_flipTechnique(notif: {
    card: TechniqueCard;
  }): Promise<void> {
    const { card } = notif;
    const { manager } = this.game._techniques;

    manager.updateCardInformations(card);
    await this.bga.gameui.wait(500);
  }
}
