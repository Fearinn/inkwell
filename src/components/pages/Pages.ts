import type { CardStock, LineStock, Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";
import { SPACE } from "../spaces/Spaces";

export class Pages extends Cards {
  protected readonly PAGES: PageDatas["PAGES"];

  constructor(game: Game) {
    super(game);
    this.PAGES = this.game.gamedatas.PAGES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<PageCard>({
      animationManager: this.game.animations,
      type: "ink_page",
      cardHeight: 361,
      cardWidth: 246,
      selectableCardStyle: {
        outlineColor: "darkorchid",
      },
      isCardVisible: ({ type_arg: pageId, location }) => {
        if (location === "discard") {
          return false;
        }

        if (location === "hand") {
          return true;
        }

        return !!pageId;
      },
      setupDiv: ({ type_arg: pageId }, element) => {
        element.classList.add("ink_card");

        if (!pageId) {
          return;
        }

        const { spaces } = this.PAGES[pageId];

        let spacesHTML = ``;
        this.game.keysToNumbers(spaces).forEach((spaceId) => {
          const { colorId } = spaces[spaceId];
          spacesHTML +=
            /* html */
            ` 
          <div class="ink_space" data-space-id="${spaceId}" data-color-id="${colorId}" data-page-id="${pageId}"></div>
          `;
        });

        element.insertAdjacentHTML(
          "beforeend",
          /* html */
          `<div id="ink_pageSpaces-${pageId}" class="ink_pageSpaces" data-page-id="${pageId}">${spacesHTML}</div>`,
        );
      },
      setupFrontDiv: ({ type_arg: pageId }, element) => {
        if (!pageId) {
          return;
        }

        const { label, sourceLabel } = this.PAGES[pageId];

        this.bga.gameui.addTooltip(
          element.id,
          this.bga.gameui.format_string_recursive(
            "${sourceLabel} - ${pageLabel}",
            {
              pageLabel: _(label),
              sourceLabel: _(sourceLabel),
            },
          ),
          "",
        );

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)})`;
      },
      setupBackDiv: ({ type }, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/pageBack_${type}.jpg`)})`;
      },
    });

    const stocks: _pages["stocks"] = {
      hands: {},
      board: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_pageBoard"),
        {
          autoPlace: ({ location }) => {
            return location === "board";
          },
          selectableCardStyle: {
            outlineSize: 0,
          },
        },
      ),
    };

    const { players } = this.gamedatas;

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.CardStock(
        manager,
        document.getElementById(`ink_pageHand-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return (
              (location === "hand" || location === "discard") &&
              location_arg === playerId
            );
          },
          sort: ({ type_arg: a }, { type_arg: b }) => {
            return this.PAGES[a].level - this.PAGES[b].level;
          },
        },
      );
    });

    this.game._pages = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { publicPageCards } = this.gamedatas;
    const { _pages } = this.game;
    _pages.manager.placeCards(publicPageCards);
  }

  public getPageCardId(playerId: number): number {
    const hand = this.game._pages.stocks.hands[playerId];

    const { id } = hand.getCards().find((card) => {
      return card.location === "hand";
    });

    return id;
  }
}

export interface _pages<T = PageCard> {
  manager: Manager<T>;
  stocks: {
    board: LineStock<T>;
    hands: Record<number, CardStock<T>>;
  };
}

export interface PAGE {
  type: 1 | 2 | 3 | 4 | 5 | 6;
  level: 1 | 2 | 3;
  label: string;
  sourceLabel: string;
  spaces: Record<number, SPACE>;
}

export interface PageCard extends Omit<Card, "type"> {
  type: PAGE["type"];
  location: "board" | "hand" | "discard";
}

export interface PageDatas {
  PAGES: Record<number, PAGE>;
  publicPageCards: PageCard[];
}
