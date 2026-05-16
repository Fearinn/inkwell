import { CubeCard } from "../components/cubes/Cubes";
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
    this.game._abbot.manager.placeCard({ slotId: round });
  }
}
