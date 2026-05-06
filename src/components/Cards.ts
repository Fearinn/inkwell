import { InkGamedatas, InkPlayer } from "../inkwell";
import { Game } from "../inkwell";

export class Cards {
  protected readonly game: Game;
  protected readonly bga: Bga<InkPlayer, InkGamedatas>;
  protected readonly gamedatas: InkGamedatas;

  constructor(game: Game) {
    this.game = game;
    this.bga = this.game.bga;
    this.gamedatas = this.game.gamedatas;
  }
}

export interface Card {
  id: number;
  type?: string;
  type_arg?: number;
  location?: string;
  location_arg?: number;
}
