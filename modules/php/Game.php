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
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\States\setup\Setup;

define("cErrorMessage", "Unexpected error. Please open a bug report ");
define("gRound", "gRound");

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

    public function __construct()
    {
        require "_material/material.inc.php";

        parent::__construct();

        $this->page_cards = $this->bga->deckFactory->createDeck("page");
        $this->cube_cards = $this->bga->deckFactory->createDeck("cube");
        $this->technique_cards = $this->bga->deckFactory->createDeck("technique");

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
        return 0;
    }

    protected function getAllDatas(int $currentPlayerId): array
    {
        $Pages = new Pages($this);
        $Cubes = new Cubes($this);
        $Techniques = new Techniques($this);

        $gamedatas = [
            "players" => $this->getPlayersData(),
            "round" => $this->globals->get(gRound),
            "WORKSPACES" => $this->WORKSPACES,
        ];

        $gamedatas = array_merge(
            $gamedatas,
            $Pages->getGamedatatas(),
            $Cubes->getGamedatatas(),
            $Techniques->getGamedatatas(),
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
            $workspaceId = array_search($color, $gameinfos["player_colors"]) + 1;

            $query_values[] = vsprintf("('%s', '%s', '%s', '%s')", [
                $playerId,
                $color,
                addslashes($player["player_name"]),
                $workspaceId,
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

        $this->bga->globals->set(gRound, 1);

        $Pages = new Pages($this);
        $Pages->setup();

        $Cubes = new Cubes($this);
        $Cubes->setup();

        $Techniques = new Techniques($this);
        $Techniques->setup();

        return Setup::class;
    }

    public function upgradeTableDb($from_version): void {}

    public function getPlayersData(): array
    {
        return $this->getCollectionFromDb("SELECT `player_id` `id`, `player_score` `score`, `player_color` `color`, 
        `player_name` `name`, `workspaceId`, `workspaceSide` FROM `player`");
    }

    public function getWorkspaceId(int $playerId): int
    {
        return (int) $this->getUniqueValueFromDB("SELECT `workspaceId` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function getWorkspaceSide(int $playerId): string
    {
        return (string) $this->getUniqueValueFromDB("SELECT `workspaceSide` FROM `player` WHERE `player_id`={$playerId}");
    }

    public function checkPossibleAction(string $actionName): void
    {
        $this->gamestate->checkPossibleAction($actionName);

        if ($this->isSpectator() || $this->isCurrentPlayerZombie()) {
            throw new VisibleSystemException(cErrorMessage . "(code 0)");
        }
    }

    public function debug_goToState(int $state = 3)
    {
        $this->gamestate->jumpToState($state);
    }

    public function debug_playOneMove()
    {
        $this->bga->debug->playUntil(fn(int $count) => $count == 1);
    }

    public function debug_refill(): void
    {
        $Inkwells = new Inkwells($this);
        $Inkwells->refill();
    }

    public function debug_turnPage(int $playerId): void
    {
        $Pages = new Pages($this);
        $Pages->turn($playerId);
    }
}
