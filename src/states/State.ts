import { CubeCard } from "../components/cubes/Cubes";
import { Game } from "../inkwell";
import { ChooseSide } from "./setup/ChooseSide";
import { ChooseSpace } from "./setup/ChooseSpace";
import { SetupCubes } from "./setup/SetupCubes";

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

  protected onLeavingState(args: T, isCurrentPlayerActive: boolean): void {}

  protected restoreButtons(args: T): void {}

  public registerStates(): void {
    const states = {
      ChooseSide: new ChooseSide(this.game),
      SetupCubes: new SetupCubes(this.game),
      ChooseSpace: new ChooseSpace(this.game),
    };

    for (const stateName in states) {
      const stateClass = states[stateName];
      this.bga.states.register(stateName, stateClass);
    }
  }

  public async notif_placeCube(notif: {
    playerId: number;
    cubeCard: CubeCard;
  }): Promise<void> {
    const { cubeCard } = notif;
    const { manager } = this.game._cubes;
    await manager.placeCard(cubeCard);
  }
}
