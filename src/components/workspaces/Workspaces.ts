import type { LineStock, Manager } from "../../../bga-cards.d";
import { Game, InkPlayer } from "../../inkwell";
import { BgaCards } from "../../libs";
import { Card, Cards } from "../Cards";

export class Workspaces extends Cards {
  protected readonly WORKSPACES: WorkspaceDatas["WORKSPACES"];

  constructor(game: Game) {
    super(game);
    this.WORKSPACES = this.gamedatas.WORKSPACES;
  }

  private build(): void {
    const manager = new BgaCards.Manager<WorkspaceCard>({
      animationManager: this.game.animations,
      type: "ink_workspace",
      cardHeight: 361,
      cardWidth: 246,
      selectableCardStyle: {
        outlineColor: "darkgoldenrod",
      },
      isCardVisible: ({ side }) => {
        return side === "A";
      },
      setupDiv: (card, element) => {
        element.classList.add("ink_card");
      },
      setupFrontDiv: ({ id }, element) => {
        const { A } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(element.id, _(A), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}A.jpg`)})`;
      },
      setupBackDiv: ({ id }, element) => {
        const { B } = this.WORKSPACES[id];
        this.bga.gameui.addTooltip(element.id, _(B), "");

        element.style.backgroundImage = `url(${this.bga.images.getImgUrl(`workspaces/workspace_${id}B.jpg`)})`;
      },
    });

    const { players } = this.gamedatas;
    const stocks: _workspaces["stocks"] = {
      board: new BgaCards.LineStock(
        manager,
        document.getElementById("ink_workspaceBoard"),
        {
          gap: "8px",
          autoPlace: ({ location }) => {
            return location === "board";
          },
          selectableCardStyle: {
            outlineSize: 0,
          },
        },
      ),
      hands: {},
    };

    this.game.keysToNumbers(players).forEach((playerId) => {
      stocks.hands[playerId] = new BgaCards.LineStock(
        manager,
        document.getElementById(`ink_workspaceHand-${playerId}`),
        {
          autoPlace: ({ id, location }) => {
            const { workspaceId } = this.bga.players.getPlayerById(playerId);
            return location === "hand" && id === workspaceId;
          },
        },
      );
    });

    this.game._workspaces = {
      manager,
      stocks,
    };
  }

  public async setup(): Promise<void> {
    this.build();
    const { _workspaces, keysToNumbers, gamedatas } = this.game;
    const { players, gamestate } = gamedatas;

    if (gamestate.name === "ChooseWorkspace") {
      const cards: WorkspaceCard[] = [1, 2, 3, 4, 5].map((workspaceId) => {
        return { id: workspaceId, side: "B", location: "board" };
      });

      _workspaces.manager.placeCards(cards);
      return;
    }

    const cards: WorkspaceCard[] = keysToNumbers(players).map((playerId) => {
      const { workspaceId, workspaceSide } =
        this.bga.players.getPlayerById(playerId);

      return {
        id: workspaceId,
        side: workspaceSide,
        location: "hand",
      };
    });

    _workspaces.manager.placeCards(cards);
  }
}

export interface _workspaces<T = WorkspaceCard> {
  manager: Manager<T>;
  stocks: {
    board: LineStock<T>;
    hands: Record<number, LineStock<T>>;
  };
}

export interface WORKSPACE {
  id: number;
  A: string;
  B: string;
}

export interface WorkspaceCard {
  id: InkPlayer["workspaceId"];
  side: InkPlayer["workspaceSide"];
  location: "hand" | "board";
}

export interface WorkspaceDatas {
  WORKSPACES: Record<number, WORKSPACE>;
}
