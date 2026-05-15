import { CubeCard } from "../components/cubes/Cubes";
import { Game } from "../inkwell";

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
    const { manager } = this.game._cubes;
    await manager.placeCards(cards);
  }
}
