import { InkGamedatas, InkPlayer } from "../inkwell";
import { Game } from "../inkwell";

export class Cards {
  protected readonly game: Game;
  protected readonly bga: Bga<InkPlayer, InkGamedatas>;
  protected readonly gamedatas: InkGamedatas;

  constructor(game: Game) {
    this.game = game;
    this.bga = game.bga;
    this.gamedatas = game.gamedatas;
  }
}

export interface Card {
  id: number;
  type?: string;
  type_arg?: number;
  location?: string;
  location_arg?: number; 
}

export interface Color {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  label: string;
}
