import type { LineStock, Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Pages extends Cards {
  protected readonly PAGES: PageDatas["PAGES"];

  constructor(game: Game) {
    super(game);
  }

  private build(): void {
    const manager = new BgaCards.Manager<PageCard>({
      animationManager: this.game.animations,
      type: "pac_page",
      cardHeight: 300.5,
      cardWidth: 205,
    });

    const { players } = this.gamedatas;

    const stocks: _pages["stocks"] = {
      hands: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_pageHand-${playerId}`),
      );
    });

    this.game._pages = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
  }
}

export interface PageDatas {
  PAGES: Record<number, PAGE>;
}

export interface _pages<T = PageCard> {
  manager: Manager<T>;
  stocks: {
    hands: Record<number, LineStock<T>>;
  };
}

interface PAGE {
  id: number;
  label: string;
}

interface PageCard extends Card {}
