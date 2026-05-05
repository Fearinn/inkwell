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

export { _abbot, Abbot, AbbotDatas } from "./abbot/Abbot";
export { _cubes, CubeDatas, Cubes } from "./cubes/Cubes";
export { _pages, PageDatas, Pages } from "./pages/Pages";
export {
  _techniques,
  TechniqueDatas,
  Techniques,
} from "./techniques/Techniques";
export {
  _workspaces,
  WORKSPACE,
  WorkspaceDatas,
  Workspaces,
} from "./workspaces/Workspaces";
