<?php

namespace Bga\Games\Inkwell\components;

use Bga\GameFramework\Bga;
use Bga\GameFramework\Components\Deck;
use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\Game;

class Cards
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    public readonly Deck $deck;
    protected readonly string $dbTable;
    protected readonly string $cardFields;

    public function __construct(Game $game, Deck $deck, string $dbTable)
    {
        $this->game = $game;
        $this->bga = $game->bga;
        $this->deck = $deck;
        $this->dbTable = $dbTable;
        $this->cardFields = "card_id id, card_type type, card_type_arg type_arg, 
        card_location location, card_location_arg location_arg";
    }

    protected function castCard(?array &$card): void
    {
        if (!$card) {
            return;
        }

        $card["id"] = isset($card["id"]) ? (int) $card["id"] : null;
        $card["type_arg"] = isset($card["type_arg"]) ? (int) $card["type_arg"] : null;
        $card["location_arg"] = isset($card["location_arg"]) ? (int) $card["location_arg"] : null;
    }

    protected function castCards(array &$cards): array
    {
        $cards = array_map(
            function ($card) {
                $this->castCard($card);
                return $card;
            },
            $cards,
        );

        return $cards;
    }

    public function getCard(int $cardId): array
    {
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE card_id={$cardId}";
        $card = $this->game->getObjectFromDB($sql);
        $this->castCard($card);
        return $card;
    }

    public function getCards(array $cardsIds, ?bool $includeKeys = false): array
    {
        if (!$cardsIds) {
            return [];
        }

        $cardsIds = implode(",", $cardsIds);
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE card_id IN ($cardsIds)";

        if ($includeKeys) {
            $cards = $this->game->getCollectionFromDB($sql);
        } else {
            $cards = $this->game->getObjectListFromDB($sql);
        }

        $this->castCards($cards);
        return $cards;
    }

    public function moveCard(int $cardId, string $location, ?int $location_arg = 0): array
    {
        $this->deck->moveCard($cardId, $location, $location_arg);
        $card = $this->getCard($cardId);
        return $card;
    }

    public function moveCards(array $cardsIds, string $location, ?int $location_arg = 0): array
    {
        $this->deck->moveCards($cardsIds, $location, $location_arg);
        $cards = $this->getCards($cardsIds);
        return $cards;
    }

    public function getAnyCard(string $location, ?int $location_arg = 0): ?array
    {
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE card_location='{$location}' LIMIT 1";
        if ($location_arg) {
            $sql = str_replace("LIMIT 1", " AND card_location_arg={$location_arg} LIMIT 1", $sql);
        }

        $card = $this->game->getObjectFromDB($sql);
        $this->castCard($card);
        return $card;
    }

    protected function getAnyCardId(string $location, ?int $location_arg = 0): int
    {
        $sql = "SELECT card_id FROM `{$this->dbTable}` WHERE card_location='{$location}' LIMIT 1";
        if ($location_arg) {
            $sql = str_replace("LIMIT 1", " AND card_location_arg={$location_arg} LIMIT 1", $sql);
        }

        $cardId = (int) $this->game->getUniqueValueFromDB($sql);
        return $cardId;
    }

    public function moveAnyCard(
        string $from_location,
        string $to_location,
        ?int $from_location_arg = 0,
        ?int $to_location_arg = 0
    ): array {
        $cardId = $this->getAnyCardId($from_location, $from_location_arg);
        $card = $this->moveCard($cardId, $to_location, $to_location_arg);
        return $card;
    }

    protected function getAnyCardsIds(int $nbr, string $location, ?int $location_arg = 0): array
    {
        $sql = "SELECT card_id FROM `{$this->dbTable}` WHERE card_location='{$location}' LIMIT {$nbr}";
        if ($location_arg) {
            $sql = str_replace("LIMIT {$nbr}", " AND card_location_arg={$location_arg} LIMIT {$nbr}", $sql);
        }

        $cardsIds = $this->game->getObjectListFromDB($sql, true);
        return $cardsIds;
    }

    public function moveAnyCards(
        int $nbr,
        string $from_location,
        string $to_location,
        ?int $from_location_arg = 0,
        ?int $to_location_arg = 0
    ): array {
        $cardsIds = $this->getAnyCardsIds($nbr, $from_location, $from_location_arg);
        $cards = $this->moveCards($cardsIds, $to_location, $to_location_arg);
        return $cards;
    }

    public function getCardsInLocation(
        string $location,
        ?int $location_arg = 0,
        ?bool $includeKeys = false
    ): array {
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE card_location='{$location}'";
        if ($location_arg) {
            $sql .= " AND card_location_arg={$location_arg}";
        }

        $cards = $includeKeys ? $this->game->getCollectionFromDB($sql) : $this->game->getObjectListFromDB($sql);
        $this->castCards($cards);
        return $cards;
    }

    public function moveAllCardsInLocation(
        string $from_location,
        string $to_location,
        ?int $from_location_arg = null,
        ?int $to_location_arg = 0
    ): array {
        $this->deck->moveAllCardsInLocation($from_location, $to_location, $from_location_arg, $to_location_arg);
        $cards = $this->getCardsInLocation($to_location, $to_location_arg);
        return $cards;
    }

    public function getPublic(bool $includeKeys = false, array $locations = ["board", "discard"]): array
    {
        $locations = implode("', '", $locations);
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE `card_location` IN ('{$locations}')";

        $cards = $includeKeys ? $this->game->getCollectionFromDB($sql) : $this->game->getObjectListFromDB($sql);
        $this->castCards($cards);
        return $cards;
    }

    public function getHand(int $playerId, ?bool $includeKeys = false): array
    {
        return $this->getCardsInLocation("hand", $playerId, $includeKeys);
    }

    public function getBoard(?bool $includeKeys = false): array
    {
        return $this->getCardsInLocation("board", 0, $includeKeys);
    }

    public function countCardsInLocation(string $location, ?int $location_arg = null): int
    {
        return (int) $this->deck->countCardsInLocation($location, $location_arg);
    }

    public function pickCardForLocation(string $from_location, string $to_location, ?int $location_arg = 0): array
    {
        $card = $this->deck->pickCardForLocation($from_location, $to_location, $location_arg);
        $this->castCard($card);
        return $card;
    }

    public function pickCardsForLocation(int $nbr, string $from_location, string $to_location, ?int $location_arg = 0): array
    {
        $cards = $this->deck->pickCardsForLocation($nbr, $from_location, $to_location, $location_arg);
        $this->castCards($cards);
        return array_values($cards);
    }
}
