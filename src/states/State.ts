import { CubeCard } from "../components/cubes/Cubes";
import { TechniqueCard } from "../components/techniques/Techniques";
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
    cubeCards: CubeCard[];
    techniqueCard?: TechniqueCard;
  }): Promise<void> {
    const { cubeCards, techniqueCard } = notif;
    const { _cubes, _techniques } = this.game;

    await _cubes.manager.placeCards(cubeCards);
    await this.bga.gameui.wait(500);

    if (techniqueCard) {
      await _techniques.manager.placeCard(techniqueCard);
    }
  }
}
