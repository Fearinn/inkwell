<?php

namespace Bga\Games\Inkwell\components\cubes;

use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\pages\Pages;

class Cubes extends Cards
{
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

            $this->moveStrayCards($playerNo - 1, "deck", "hand", null, $playerId);
        }
    }

    public function place(
        int $playerId,
        int $cardId,
        int $spaceId,
        ?bool $silent = false
    ): void {
        $this->game->DbQuery("UPDATE `cube` SET card_location='page', card_location_arg={$playerId}, 
        spaceId={$spaceId} WHERE card_id={$cardId}");

        $card = $this->getCard($cardId);
        $colorId = (int) $card["type_arg"];
        $colorLabel = $this->COLORS[$colorId]["label"];

        $this->bga->notify->all(
            "placeCube",
            $silent ? "" : clienttranslate('${player_name} places a ${colorLabel} cube on his page'),
            [
                "i18n" => ["colorLabel"],
                "playerId" => $playerId,
                "card" => $card,
                "colorLabel" => $colorLabel,
            ]
        );
    }

    public function isSpaceOccupied(int $playerId, int $spaceId): bool
    {
        return $this->game->getUniqueValueFromDB("SELECT COUNT(card_id) FROM `{$this->dbTable}`
       WHERE `card_location`='page' AND `card_location_arg`={$playerId} AND `spaceId`={$spaceId}") > 0;
    }

    private function isValidSpace(int $playerId, int $cardId, int $spaceId): bool
    {
        if ($this->isSpaceOccupied($playerId, $spaceId)) {
            return false;
        }

        $Pages = new Pages($this->game);
        $PAGE = $Pages->getPage($playerId);
        $SPACES = $PAGE["spaces"];

        if (!array_key_exists($spaceId, $SPACES)) {
            return false;
        }
        $spaceColorId = $SPACES[$spaceId]["colorId"];

        $cubeCard = $this->getCard($cardId);
        $cubeColorId = $cubeCard["type_arg"];

        if (
            $spaceColorId !== 0
            && $cubeColorId !== 6
            && $spaceColorId !== $cubeColorId
        ) {
            return false;
        }

        return true;
    }

    public function getValidSpacesIds(int $playerId, ?int $cardId): array
    {
        $spacesIds = [];

        if ($cardId) {
            for ($spaceId = 1; $spaceId <= 24; $spaceId++) {
                if ($this->isValidSpace($playerId, $cardId, $spaceId)) {
                    $spacesIds[] = $spaceId;
                }
            }
            return $spacesIds;
        }

        $hand = $this->getHand($playerId, true);

        foreach ($hand as $cId => $card) {
            for ($spaceId = 1; $spaceId <= 24; $spaceId++) {
                if ($this->isValidSpace($playerId, $cId, $spaceId)) {
                    $spacesIds[$cId][] = $spaceId;
                }
            }
        }

        return $spacesIds;
    }


    private function validateHand(int $playerId, int $cardId): void
    {
        $card = $this->getCard($cardId);

        if ($card["location"] !== "hand" || $card["location_arg"] !== $playerId) {
            throw new UserException(cErrorMessage . "(code 2)");
        }
    }

    public function validatePlacement(int $playerId, int $cardId, int $spaceId): void
    {
        $this->validateHand($playerId, $cardId);

        if (!$this->isValidSpace($playerId, $cardId, $spaceId)) {
            throw new UserException(cErrorMessage . "(code 3)");
        }
    }

    public function countByIllustrations(int $playerId): array
    {
        $Pages = new Pages($this->game);
        $PAGE = $Pages->getPage($playerId);
        $SPACES = $PAGE["spaces"];

        $cards = $this->getCardsInLocation("page", $playerId);
        $counts = [];

        foreach ($cards as $card) {
            $spaceId = $card["spaceId"];
            $SPACE = $SPACES[$spaceId];
            $illustrationId = $SPACE["illustrationId"];

            if ($illustrationId === 0) {
                continue;
            }

            if (!array_key_exists($illustrationId, $counts)) {
                $counts[$illustrationId] = 0;
            }

            $counts[$illustrationId]++;
        }

        return $counts;
    }

    private function getMultiplierColorId(int $playerId): int
    {
        return (int) $this->game->getUniqueValueFromDB("SELECT `card_type_arg` FROM `{$this->dbTable}`
        WHERE `card_location`='page' AND `card_location_arg`={$playerId} AND `spaceId`=1");
    }

    private function countByColorId(
        int $colorId,
        string $fromLocation,
        ?int $fromLocationArg,
    ): int {
        return (int) $this->game->getUniqueValueFromDB("SELECT COUNT(card_id) FROM `{$this->dbTable}`
        WHERE `card_location`='{$fromLocation}' AND `card_location_arg`={$fromLocationArg} AND (`card_type_arg`={$colorId} OR `card_type_arg`=6)");
    }

    public function countForMultiplier(int $playerId): int
    {
        $colorId = $this->getMultiplierColorId($playerId);
        return $this->countByColorId($colorId, "page", $playerId);
    }

    public function clearPage(int $playerId): void
    {
        $cards = $this->getCardsInLocation("page", $playerId, true);

        foreach ($cards as $cardId => $card) {
            $location = $card["type_arg"] === 6 ? "gold" : "deck";
            $this->moveCard($cardId, $location);
        }

        $this->bga->notify->all(
            "clearPage",
            "",
            [
                "playerId" => $playerId,
            ]
        );

        $this->deck->shuffle("deck");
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
