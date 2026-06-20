/// <reference path="../bga-framework.d.ts" />
import type { Manager as AnimationManager } from "../bga-animations.d";
import type { CardStock, SlotStock } from "../bga-cards.d";
import { _abbot, Abbot, AbbotDatas } from "./components/abbot/Abbot";
import { _cubes, CubeDatas, Cubes } from "./components/cubes/Cubes";
import { _pages, PageDatas, Pages } from "./components/pages/Pages";
import {
  _techniques,
  TechniqueDatas,
  Techniques,
} from "./components/techniques/Techniques";
import {
  _workspaces,
  WORKSPACE,
  WorkspaceDatas,
  Workspaces,
} from "./components/workspaces/Workspaces";
import { Spaces } from "./components/spaces/Spaces";
import { BgaAnimations, BgaZoom } from "./libs";
import { ChooseSide } from "./states/setup/ChooseSide";
import { Setup } from "./states/setup/Setup";
import { SetupCubes } from "./states/setup/SetupCubes";
import { State } from "./states/State";
import { RearrangeCubes } from "./states/techniques/RearrangeCubes";
import { ChoosePage } from "./states/turn/ChoosePage";
import { Client_DiscardTechnique } from "./states/turn/DiscardTechnique";
import { PlaceCubes } from "./states/turn/PlaceCubes";
import { PlayerTurn } from "./states/turn/PlayerTurn";
import { PlaceExtraCubes } from "./states/techniques/PlaceExtraCubes";
import { TakeExtraCircle } from "./states/techniques/TakeExtraCircle";
import { TakeExtraCommon } from "./states/techniques/TakeExtraCommon";
import { TakeExtraGold } from "./states/techniques/TakeExtraGold";
import { Card } from "./components/Cards";
import { ExchangeCubes } from "./states/techniques/ExchangeCubes";
import { TakeAbbotBonus } from "./states/techniques/TakeAbbotBonus";
import { PlaceAbbotBonus } from "./states/techniques/PlaceAbbotBonus";
import { IgnoreSpaces } from "./states/techniques/IgnoreSpaces";
import { _dice, Dice, DiceDatas } from "./components/dice/Dice";
import { ChooseBook } from "./states/solo/ChooseBook";
import { ChooseWorkspace } from "./states/solo/ChooseWorkspace";
import { ChooseSideSolo } from "./states/solo/ChooseSideSolo";

export class Game {
  public bga: Bga<InkPlayer, InkGamedatas>;
  public gamedatas: InkGamedatas;
  public animations: AnimationManager;
  public _pages: _pages;
  public _workspaces: _workspaces;
  public _abbot: _abbot;
  public _cubes: _cubes;
  public _techniques: _techniques;
  public _dice: _dice;

  constructor(bga: Bga<InkPlayer, InkGamedatas>) {
    this.bga = bga;
    this.registerStates();
  }

  public setup(gamedatas: InkGamedatas) {
    this.gamedatas = gamedatas;

    this.animations = new BgaAnimations.Manager({
      animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
    });

    this.preloadImages();
    this.setupTemplate();
    this.setupStocks();
    this.setupNotifications();
  }

  public setupNotifications() {
    this.bga.notifications.setupPromiseNotifications({
      handlers: [...this.bga.states.getStateClasses(), new State(this)],
    });
  }

  private preloadImages(): void {}

  private setupTemplate(): void {
    document.getElementById("gotonexttable_wrap").insertAdjacentHTML(
      "afterend",
      /* html */
      `<div id="ink_undoActions" class="ink_undoActions"></div>`,
    );

    const gameAreaContainer = this.bga.gameArea.getElement();
    gameAreaContainer.insertAdjacentHTML(
      "beforeend",
      /* html */
      `<div id="ink_gameArea" class="ink_gameArea">`,
    );
    const gameArea = document.getElementById("ink_gameArea");

    new BgaZoom.ZoomManager({
      element: gameArea,
      localStorageZoomKey: "bga-zoom_inkwell",
      zoomLevels: [0.5, 0.625, 0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.75, 2],
      defaultZoom: window.innerWidth <= 400 ? 0.3 : 1,
    });

    gameArea.insertAdjacentHTML(
      "beforeend",
      /* html */
      `
      <div id="ink_pageBoard" class="ink_pageBoard"></div>
      <div id="ink_workspaceBoard" class="ink_workspaceBoard"></div>
      <div id="ink_main" class="ink_main">
        <div id="ink_mat" class="ink_mat">
          <div id="ink_abbotSlots" class="ink_abbotSlots"></div>
          <div id="ink_techniqueInkwells" class="ink_techniqueInkwells"></div>
          <div id="ink_cubeBoard" class="ink_cubeBoard"></div>
          <div id="ink_extraScore-50" class="ink_extraScore ink_extraScore-50"></div>
          <div id="ink_extraScore-100" class="ink_extraScore ink_extraScore-100"></div>
          <div id="ink_scoreTrack" class="ink_scoreTrack"></div>
          <div id="ink_diceSlots" class="ink_diceSlots"></div>
        </div>
      </div>
      <div id="ink_playerZones" class="ink_playerZones"></div>
      `,
    );

    const { players, isSolo } = this.gamedatas;

    this.keysToNumbers(players).forEach((playerId) => {
      const isCurrentPlayer =
        playerId === this.bga.players.getCurrentPlayerId();

      const { color } = players[playerId];
      const name = this.bga.players.getFormattedPlayerName(playerId);

      const container = isCurrentPlayer
        ? document.getElementById("ink_main")
        : document.getElementById("ink_playerZones");

      const title = isCurrentPlayer
        ? this.bga.gameui.format_string(_("${player_name} (You)"), {
            player_name: name,
          })
        : name;

      container.insertAdjacentHTML(
        "beforeend",
        /* html */
        `
        <div id="ink_playerZone-${playerId}" class="ink_playerZone" style="--playerColor: #${color};">
          <div id="ink_playerZoneHeader" class="ink_playerZoneHeader">
            <h3 id="ink_playerZoneTitle-${playerId}" class="ink_playerZoneTitle ink_title">
              ${title}
            </h3>
            <div id="ink_cubeHand-${playerId}" class="ink_cubeHand"></div>
          </div>
          <div id="ink_playerResources-${playerId}" class="ink_playerResources">
            <div id="ink_workspaceHand-${playerId}" class="ink_workspaceHand">
              <div id="ink_techniqueHand-${playerId}" class="ink_techniqueHand"></div>
            </div>
            <div id="ink_pageHand-${playerId}" class="ink_pageHand">
              <div id="ink_cubePage-${playerId}" class="ink_cubePage"></div>
            </div>
          </div>
          <div id="ink_techniqueStorage-${playerId}" class="ink_techniqueStorage"></div>
        </div>
        `,
      );

      if (isSolo) {
        document
          .getElementById(`ink_playerResources-${playerId}`)
          .insertAdjacentHTML(
            "beforeend",
            `<div id="ink_workspaceHand-0" class="ink_workspaceHand">
              <div id="ink_techniqueHand-0" class="ink_techniqueHand"></div>
            </div>`,
          );
      }
    });
  }

  private setupStocks(): void {
    const _Pages = new Pages(this);
    _Pages.setup();

    const _Workspaces = new Workspaces(this);
    _Workspaces.setup();

    const _Abbot = new Abbot(this);
    _Abbot.setup();

    const _Cubes = new Cubes(this);
    _Cubes.setup();

    const _Techniques = new Techniques(this);
    _Techniques.setup();

    const _Dice = new Dice(this);
    _Dice.setup();
  }

  private registerStates(): void {
    const states = {
      Setup: new Setup(this),
      ChooseSide: new ChooseSide(this),
      SetupCubes: new SetupCubes(this),
      PlayerTurn: new PlayerTurn(this),
      TakeExtraCircle: new TakeExtraCircle(this),
      TakeExtraCommon: new TakeExtraCommon(this),
      TakeExtraGold: new TakeExtraGold(this),
      PlaceExtraCubes: new PlaceExtraCubes(this),
      PlaceCubes: new PlaceCubes(this),
      Client_DiscardTechnique: new Client_DiscardTechnique(this),
      ChoosePage: new ChoosePage(this),
      RearrangeCubes: new RearrangeCubes(this),
      ExchangeCubes: new ExchangeCubes(this),
      TakeAbbotBonus: new TakeAbbotBonus(this),
      PlaceAbbotBonus: new PlaceAbbotBonus(this),
      IgnoreSpaces: new IgnoreSpaces(this),
      ChooseBook: new ChooseBook(this),
      ChooseWorkspace: new ChooseWorkspace(this),
      ChooseSideSolo: new ChooseSideSolo(this),
    };

    for (const stateName in states) {
      const stateClass = states[stateName];
      this.bga.states.register(stateName, stateClass);
    }
  }

  public keysToNumbers(object: Record<string, any>): number[] {
    return Object.keys(object).map((key) => {
      return Number(key);
    });
  }

  public async performAction(
    actionName: string,
    args?: Record<string, any>,
    params?: {
      checkAction: boolean;
      checkPossibleActions: boolean;
    },
  ): Promise<void> {
    await this.bga.actions.performAction(actionName, args, params);
  }

  private getAllStocks(): Array<CardStock<any> | SlotStock<any>> {
    const stockComponents = [
      this._cubes?.stocks,
      this._pages?.stocks,
      this._workspaces?.stocks,
      this._techniques?.stocks,
    ];

    const stocks: Array<CardStock<Card> | SlotStock<Card>> = [];

    const extractStocks = (
      value: CardStock<Card> | Record<number, CardStock<Card>>,
    ): void => {
      if ("unselectAll" in value) {
        stocks.push(value);
        return;
      }

      Object.values(value as Record<number, CardStock<Card>>).forEach(
        (nestedValue) => {
          extractStocks(nestedValue);
        },
      );
    };

    stockComponents.forEach((stockComponent) => {
      extractStocks(stockComponent);
    });

    return stocks;
  }

  public unselectAllOtherStocks(
    exceptionStocks: Array<CardStock<Card> | SlotStock<Card>> = [],
  ): void {
    const stocks = this.getAllStocks();

    stocks.forEach((stock) => {
      if (exceptionStocks.includes(stock)) {
        return;
      }

      if ("unselectAllSlots" in stock) {
        stock.unselectAllSlots();
      }

      stock.unselectAll(true);
    });
  }

  public disableAllSelections(
    exceptionStocks: Array<CardStock<Card> | SlotStock<Card>> = [],
  ): void {
    const stocks = this.getAllStocks();

    stocks.forEach((stock) => {
      if (exceptionStocks.includes(stock)) {
        return;
      }

      stock.setSelectionMode("none");

      if ("setSlotSelectionMode" in stock) {
        stock.setSlotSelectionMode("none");
      }
    });

    new Spaces(this).setSelectionMode("none");
  }

  public addButton(
    callback: () => void,
    params: {
      text: string;
      args?: Record<string, string | number>;
      type?: "general" | "alert" | "undo";
      color?: "primary" | "secondary" | "alert";
      id?: string;
      classes?: string | string[];
      destination?: HTMLElement;
      disabled?: boolean;
      tooltip?: string;
      title?: string;
      confirm?: () => string | null;
    } = { text: _("confirm") },
  ): HTMLButtonElement {
    let { type = "general" } = params;

    if (type === "alert" || type === "undo") {
      params.color = "alert";

      if (type === "undo") {
        params.destination = document.getElementById("ink_undoActions");
      }
    }

    document.getElementById(params.id)?.remove();

    return this.bga.statusBar.addActionButton(
      this.bga.gameui.format_string_recursive(
        _(params.text),
        params.args || {},
      ),
      callback,
      params,
    );
  }

  public addUndo(actionName: string): HTMLButtonElement {
    return this.addButton(
      () => {
        this.performAction(
          actionName,
          {},
          { checkAction: false, checkPossibleActions: true },
        );
      },
      {
        text: `<i class="fa6 fa6-backward-fast"></i>`,
        id: "ink_undoButton",
        type: "undo",
        confirm: () => {
          return _("Your turn will be restarted");
        },
        tooltip: _("restart turn"),
      },
    );
  }

  public removeUndo(): void {
    document.getElementById("ink_undoActions").innerHTML = "";
  }

  public async displayScoring(
    elementId: string,
    playerId: number,
    score: number,
  ): Promise<void> {
    this.bga.gameui.displayScoring(
      elementId,
      this.bga.players.getPlayerById(playerId).color,
      score,
    );
    await this.bga.gameui.wait(1000);
  }

  public bgaFormatText(
    log: string,
    args: Record<string, any>,
  ): { log: string; args: Record<string, any> } {
    try {
    } catch (error) {
      console.error(error);
    }

    Object.keys(args).forEach((key) => {
      if (key.includes("Label")) {
        args[key] = `<span style="font-weight: bold;">${_(args[key])}</span>`;
      }

      if (key === "cubeIcon" && args["colorId"]) {
        const backgroundImage = `url(${this.bga.images.getImgUrl(`cubes/cube_${args.colorId}.png`)})`;
        args[key] =
          `<i class="ink_cubeIcon ink_cube" style="background-image: ${backgroundImage};"></i>`;
      }
    });

    return { log, args };
  }

  public updateScore(playerId: number, score: number): void {
    if (score === 0) {
      return;
    }

    const { scoreTrack, extraScore50, extraScore100 } = this._cubes.stocks;

    const player = this.bga.players.getPlayerById(playerId);
    const colorId = player.workspaceId;

    if (score > 100) {
      extraScore100.addCard({
        id: Number(`${playerId}100`),
        type: "common",
        type_arg: colorId,
      });

      score -= 100;
    }

    if (score > 50) {
      extraScore50.addCard({
        id: Number(`${playerId}50`),
        type: "common",
        type_arg: colorId,
      });

      score -= 50;
    }

    scoreTrack.addCard({
      id: playerId,
      type: "common",
      type_arg: colorId,
      location_arg: score,
    });
  }
}

export interface InkGamedatas
  extends
    Gamedatas<InkPlayer>,
    PageDatas,
    WorkspaceDatas,
    AbbotDatas,
    CubeDatas,
    TechniqueDatas,
    DiceDatas {
  isSolo: boolean;
}

export interface InkPlayer extends Player {
  workspaceId: WORKSPACE["id"];
  workspaceSide: "A" | "B";
  level: 1 | 2 | 3 | 4;
}
