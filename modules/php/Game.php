<?php

/**
 *------
 * BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
 * Inkwell implementation : © Matheus Gomes matheusgomesforwork@gmail.com
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 */

declare(strict_types=1);

namespace Bga\Games\Inkwell;

use Bga\GameFramework\Components\Deck;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\dice\Dice;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\States\setup\Setup;
use Bga\Games\Inkwell\States\solo\ChooseBook;

define("cErrorMessage", "Unexpected error. Please open a bug report ");
define("gUndo", "gUndo");
define("gRound", "gRound");
define("gLastTakenShape", "gLastTakenShape");
define("gUniqueValues", "gUniqueValues");
define("gPageBonus", "gPageBonus");
define("gPerformedAction", "gPerformedAction");
define("gNextPlayer", "gNextPlayer");
define("gMonkTurn", "gMonkTurn");
define("gPrevState", "gPrevState");
define("gTookFromMat", "gTookFromMat");
define("gExtraCircleTurn", "gExtraCircleTurn");

define("gDiscardCount", "gDiscardCount");
define("tBlockedTechnique", "tBlockedTechnique");
define("tLastTakenColors", "tLastTakenColors");
define("tLastUsedTechniques", "tLastUsedTechniques");
define("tAbbotBonus", "tAbbotBonus");

define("sRoundFinished", "sRoundFinished");
define("sGoldUsed", "sGoldUsed");
define("sCubesTaken", "sCubesTaken");
define("sTechniquesTaken", "sTechniquesTaken");
define("sSpacesFilled", "sSpacesFilled");

define("statePlayerTurn", 5);
define("statePlaceCubes", 6);
define("stateTakeExtraCircle", 10);
define("statePlaceExtraCubes", 11);
define("statePlaceAbbotBonus", 15);
define("stateIgnoreSpaces", 16);

class Game extends \Bga\GameFramework\Table
{
    public readonly array $PAGES;
    public readonly Deck $page_cards;
    public readonly array $WORKSPACES;
    public readonly Deck $cube_cards;
    public readonly array $INKWELLS;
    public readonly array $COLORS;
    public readonly array $TECHNIQUES;
    public readonly Deck $technique_cards;
    public readonly Deck $dice_cards;

    public function __construct()
    {
        require "_material/material.inc.php";

        parent::__construct();

        $this->page_cards = $this->deckFactory->createDeck("page");
        $this->cube_cards = $this->deckFactory->createDeck("cube");
        $this->technique_cards = $this->deckFactory->createDeck("technique");
        $this->dice_cards = $this->deckFactory->createDeck("dice");

        $this->notify->addDecorator(function (string $message, array $args): array {
            if (isset($args["playerId"])) {
                $playerId = (int) $args["playerId"];
                $args["player_name"] = $this->getPlayerNameById($playerId);
                $args["player_id"] = $playerId;

                if (!isset($args["preserve"])) {
                    $args["preserve"] = [];
                }

                $args["preserve"][] = "playerId";
            }

            if (isset($args["playerId2"])) {
                $playerId = (int) $args["playerId2"];
                $args["player_name2"] = $this->getPlayerNameById($playerId);
                $args["player_id2"] = $playerId;
            }

            return $args;
        });
    }

    public function getGameProgression(): int
    {
        $round = $this->globals->get(gRound);
        $progression = ($round - 1) / 8 * 99;

        return (int) floor($progression);
    }

    protected function getAllDatas(int $currentPlayerId): array
    {
        $Pages = new Pages($this);
        $Cubes = new Cubes($this);
        $Techniques = new Techniques($this);
        $Dice = new Dice($this);

        $gamedatas = [
            "players" => $this->getPlayersData(),
            "isSolo" => $this->getPlayerCount() === 1,
            "round" => $this->globals->get(gRound),
            "WORKSPACES" => $this->WORKSPACES,
        ];

        $gamedatas = array_merge(
            $gamedatas,
            $Pages->getGamedatatas(),
            $Cubes->getGamedatatas($currentPlayerId),
            $Techniques->getGamedatatas(),
            $Dice->getGamedatas(),
        );

        return $gamedatas;
    }

    protected function setupNewGame($players, $options = []): string
    {
        $gameinfos = $this->getGameinfos();
        $colors = $gameinfos["player_colors"];
        shuffle($colors);

        $query_values = [];
        foreach ($players as $playerId => $player) {
            $color = array_shift($colors);

            $workspaceId = count($players) === 1 ? 0 : array_search($color, $gameinfos["player_colors"]) + 1;

            $query_values[] = vsprintf("('%s', '%s', '%s', '%s')", [
                $playerId,
                $color,
                addslashes($player["player_name"]),
                $workspaceId
            ]);
        }

        static::DbQuery(
            sprintf(
                "INSERT INTO `player` (`player_id`, `player_color`, `player_name`, `workspaceId`) VALUES %s",
                implode(",", $query_values)
            )
        );

        $this->reloadPlayersBasicInfos();
        $this->activeNextPlayer();

        $this->globals->set(gPerformedAction, false);
        $this->globals->set(gTookFromMat, false);
        $this->globals->set(gExtraCircleTurn, false);
        $this->globals->set(gPageBonus, false);
        $this->globals->set(gRound, 1);
        $this->globals->set(gMonkTurn, false);
        $this->globals->set(tBlockedTechnique, null);
        $this->globals->set(tLastTakenColors, []);
        $this->globals->set(tLastUsedTechniques, []);
        $this->globals->set(gDiscardCount, 0);

        $this->playerStats->init([
            sRoundFinished,
            sGoldUsed,
            sCubesTaken,
            sTechniquesTaken,
            sSpacesFilled
        ], 0);

        $Pages = new Pages($this);
        $Pages->setup();

        $Cubes = new Cubes($this);
        $Cubes->setup();

        $Techniques = new Techniques($this);
        $Techniques->setup();

        $Dice = new Dice($this);
        $Dice->setup();

        if ($this->getPlayerCount() === 1) {
            return ChooseBook::class;
        }

        return Setup::class;
    }

    public function upgradeTableDb($from_version): void {}

    public function getPlayersData(): array
    {
        $players = $this->getCollectionFromDb("SELECT `player_id` `id`, `player_score` `score`, 
        `player_color` `color`, `player_name` `name`, `workspaceId`, `workspaceSide`, `level` FROM `player`");

        $players = array_map(function ($player) {
            $player["workspaceId"] = (int) $player["workspaceId"];
            $player["level"] = (int) $player["level"];
            return $player;
        }, $players);

        return $players;
    }

    public function checkPossibleAction(string $actionName): void
    {
        $this->gamestate->checkPossibleAction($actionName);

        if ($this->isSpectator() || $this->isCurrentPlayerZombie()) {
            throw new VisibleSystemException(cErrorMessage . "(code 0)");
        }
    }

    public function getPlayerLevel(int $playerId): int
    {
        return (int) $this->getUniqueValueFromDB("SELECT `level` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function incPlayerLevel(int $playerId): int
    {
        $this->DbQuery("UPDATE `player` SET `level`=`level`+1 WHERE `player_id`={$playerId}");
        $playerLevel = $this->getPlayerLevel($playerId);

        if ($playerLevel === 4) {
            $sql = "SELECT COUNT(`player_id`) FROM `player` WHERE `level`>=4";
            $finishedPlayersCount = $this->getUniqueValueFromDB($sql);

            $scoreAux = 5 - $finishedPlayersCount;
            $this->playerScoreAux->set($playerId, $scoreAux);

            $round = $this->globals->get(gRound);
            $this->playerStats->set(sRoundFinished, $round, $playerId);
        }

        return $playerLevel;
    }

    public function advanceAbbot(): int
    {
        $round = $this->globals->inc(gRound, 1);

        $this->notify->all(
            "advanceAbbot",
            clienttranslate('The Abbot advances one space'),
            [
                "round" => $round,
            ]
        );

        if (
            $this->getPlayerCount() === 1
            && in_array($round, [4, 7])
        ) {
            $Techniques = new Techniques($this);
            $cards = $Techniques->moveAllCardsInLocation("solo", "discard");

            if ($cards) {
                $this->notify->all(
                    "clearWorkspaceSolo",
                    clienttranslate('Brother Dicelius frees up his workspace'),
                );
            }
        }

        return $round;
    }

    public function debug_goToState(int $state = 3)
    {
        $this->gamestate->jumpToState($state);
    }

    public function debug_playOneMove()
    {
        $this->debug->playUntil(fn(int $count) => $count == 1);
    }

    public function debug_refill(): string
    {
        $Inkwells = new Inkwells($this);
        return $Inkwells->refill();
    }

    public function debug_turnPage(int $playerId): void
    {
        $Pages = new Pages($this);
        $Pages->turn($playerId);
    }
}
