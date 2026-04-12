import type { LineStock, Manager } from "../../../bga-cards.d";
import { Game } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards, Color } from "../Cards";

export class Pages extends Cards {
  protected readonly PAGES: PageDatas["PAGES"];

  constructor(game: Game) {
    super(game);
    this.PAGES = this.gamedatas.PAGES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<PageCard>({
      animationManager: this.game.animations,
      type: "ink_page",
      cardHeight: 300.5,
      cardWidth: 205,
      isCardVisible: ({ type_arg: pageId }) => {
        return !!pageId;
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ type_arg: pageId }, element) => {
        if (!pageId) {
          return;
        }

        const { label, sourceLabel, spaces } = this.PAGES[pageId];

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

        let spacesHTML = ``;
        this.game.keysToNumbers(spaces).forEach((spaceId) => {
          const { illustrationId, colorId } = spaces[spaceId];
          spacesHTML +=
            /* html */
            ` 
          <div data-spaceId="${spaceId}" data-colorId="${colorId}" 
            data-pageId="${pageId}" data-illustrationId="${illustrationId}"></div>
          `;
        });

        element.insertAdjacentHTML(
          "beforeend",
          /* html */
          `<div id="ink_pageSpaces-${pageId}" class="ink_pageSpaces">${spacesHTML}</div>`,
        );

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/page_${pageId}.jpg`)})`;
      },
      setupBackDiv: ({ type }, element) => {
        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`pages/pageBack_${type}.jpg`)})`;
      },
    });

    const { players } = this.gamedatas;
    const stocks: _pages["stocks"] = {
      hands: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_pageHand-${playerId}`),
        {
          autoPlace: ({ location, location_arg }) => {
            return location === "hand" && location_arg === playerId;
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
    const { publicPageCards, handPageCards } = this.gamedatas;
    const { _pages } = this.game;

    _pages.manager.placeCards(publicPageCards);
    _pages.manager.placeCards(handPageCards);
  }
}

export interface PageDatas {
  PAGES: Record<number, PAGE>;
  publicPageCards: PageCard[];
  handPageCards: PageCard[];
}

export interface _pages<T = PageCard> {
  manager: Manager<T>;
  stocks: {
    hands: Record<number, LineStock<T>>;
  };
}

interface PAGE {
  type: 1 | 2 | 3 | 4 | 5 | 6;
  level: 1 | 2 | 3;
  label: string;
  sourceLabel: string;
  spaces: Record<number, SPACE>;
}

interface PageCard extends Omit<Card, "type"> {
  type: PAGE["type"];
  location: "hand" | "deck";
}

interface SPACE {
  type: "illustration" | "standalone" | "multiplier";
  colorId: Color["id"];
  illustrationId: number;
}
