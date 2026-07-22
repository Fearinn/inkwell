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

        if (location === "board" && this.gamedatas.isSolo) {
          return false;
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

        const { label, bookLabel } = this.PAGES[pageId];

        this.bga.gameui.addTooltip(
          element.id,
          this.bga.gameui.format_string("${bookLabel} - ${pageLabel}", {
            pageLabel: _(label),
            bookLabel: _(bookLabel),
          }),
          "",
        );

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)})`;
      },
      setupBackDiv: ({ id, type }, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/pageBack_${type}.jpg`)})`;

        const bookId = Number(type);
        const pageIds = [bookId * 3 - 2, bookId * 3 - 1, bookId * 3];

        let tooltipContent = "";
        pageIds.forEach((pageId) => {
          tooltipContent += `<div class="ink_card ink_page ink_pageTooltip"
               style="background-image: url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)});"></div>`;
        });

        this.bga.gameui.addTooltipHtml(
          element.id,
          `<div id="ink_bookTooltip-${bookId}-${id}" class="ink_bookTooltip">
          <div class="ink_pageTooltips">${tooltipContent}</div>
          <h4 class="ink_bookTitle">${_(this.PAGES[pageIds[0]].bookLabel)}</h4>
          </div>`,
        );
      },
    });

    const stocks: _pages["stocks"] = {
      hands: {},
      board: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_pageBoard"),
        {
          autoPlace: ({ location }) => {
            return ["board", "solo", "deck-2", "deck-3"].includes(location);
          },
          selectableCardStyle: {
            outlineSize: 0,
          },
          sort: (
            { type_arg: pageId1 }: PageCard,
            { type_arg: pageId2 }: PageCard,
          ) => {
            const PAGE1 = this.PAGES[pageId1];
            const PAGE2 = this.PAGES[pageId2];

            if (PAGE1.level !== PAGE2.level) {
              return PAGE1.level - PAGE2.level;
            }

            return PAGE1.type - PAGE2.type;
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
    const {stocks} = this.game._pages;
    const hand = stocks.hands[playerId];

    const card = hand.getCards().find((card) => {
      return card.location === "hand";
    });

    return card.id;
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
  bookLabel: string;
  spaces: Record<number, SPACE>;
}

export interface PageCard extends Card {
  type: string;
  location:
    | "board"
    | "hand"
    | "discard"
    | "solo"
    | "deck-1"
    | "deck-2"
    | "deck-3";
}

export interface PageDatas {
  PAGES: Record<number, PAGE>;
  publicPageCards: PageCard[];
}
