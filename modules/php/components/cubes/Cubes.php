<?php

namespace Bga\Games\Inkwell\components\cubes;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;

class Cubes extends Cards
{
    protected readonly Game $game;
    protected readonly array $INKWELLS;
    protected readonly array $COLORS;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->cube_cards, "cube");
        $this->cardFields .= ", spaceId";
        $this->INKWELLS = $this->game->INKWELLS;
        $this->COLORS = $this->game->COLORS;
    }

    public function setup(): void
    {
        $commonCards = [];
        $playerCount = $this->game->getPlayerCount();

        foreach ($this->COLORS as $colorId => $color) {
            if ($colorId > 5) {
                break;
            }

            $commonCards[] = [
                "type" => "common",
                "type_arg" => $colorId,
                "nbr" => 30
            ];
        }

        $this->deck->createCards($commonCards);
        $this->deck->shuffle("deck");
        $this->deck->createCards([["type" => "gold", "type_arg" => 6, "nbr" => 20]], "gold");

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($playerCount < $INKWELL["minPlayers"]) {
                continue;
            }

            $this->pickCardsForLocation(
                $INKWELL["cubeAmount"],
                $INKWELL["shape"] === "star" ? "gold" : "deck",
                "board",
                $inkwellId
            );
        }

        $players = $this->game->loadPlayersBasicInfos();
        foreach ($players as $playerId => $player) {
            $playerNo = (int) $this->game->getPlayerNoById($playerId);

            if ($playerNo === 1) {
                continue;
            }

            $cards = $this->moveAnyCards($playerNo - 1, "deck", "hand", null, $playerId);
        }
    }

    public function moveByColorId(
        int $nbr,
        int $colorId,
        string $fromLocation,
        string $toLocation,
        ?int $fromLocationArg,
        ?int $toLocationArg
    ): array {
        $cardIds = $this->game->getObjectListFromDB("SELECT card_id FROM `cube`
        WHERE card_location='{$fromLocation}' AND card_location_arg={$fromLocationArg} AND card_type_arg={$colorId} 
        LIMIT {$nbr}");

        return $this->moveCards($cardIds, $toLocation, $toLocationArg);
    }

    public function place(int $playerId, int $cardId, int $spaceId): void
    {
        $this->game->DbQuery("UPDATE `cube` SET card_location='page', card_location_arg={$playerId}, 
        spaceId={$spaceId} WHERE card_id={$cardId}");

        $cubeCard = $this->getCard($cardId);

        $this->bga->notify->all(
            "placeCube",
            "",
            [
                "playerId" => $playerId,
                "cubeCard" => $cubeCard,
            ]
        );
    }

    public function getPublic(
        ?bool $includeKeys = false,
        array $locations = ["board", "discard", "hand", "page"]
    ): array {
        return parent::getPublic($includeKeys, $locations);
    }

    public function getGamedatatas(): array
    {
        return [
            "COLORS" => $this->COLORS,
            "publicCubeCards" => $this->getPublic(),
        ];
    }
}
