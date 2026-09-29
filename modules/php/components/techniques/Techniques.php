<?php

namespace Bga\Games\Inkwell\components\techniques;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\States\techniques\TakeAbbotBonus;

class Techniques extends Cards
{
    protected readonly array $INKWELLS;
    protected readonly array $TECHNIQUES;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->technique_cards, "technique");
        $this->cardFields .= ", `uses`, `flipped`";
        $this->INKWELLS = $this->game->INKWELLS;
        $this->TECHNIQUES = $this->game->TECHNIQUES;
    }

    public function castCard(?array &$card): void
    {
        if (!$card) {
            return;
        }

        parent::castCard($card);
        $card["uses"] = isset($card["uses"]) ? (int) $card["uses"] : null;
        $card["flipped"] = isset($card["flipped"]) ? (int) $card["flipped"] : null;
    }

    public function setup(): void
    {
        $cards = [];
        $playerCount = $this->game->getPlayerCount();

        foreach ($this->TECHNIQUES as $techniqueId => $TECHNIQUE) {
            $cards[] = [
                "type" => "",
                "type_arg" => $techniqueId,
                "nbr" => $TECHNIQUE["nbr"]
            ];
        }

        $this->deck->createCards($cards);
        $this->deck->shuffle("deck");

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($INKWELL["shape"] === "diamond" && $playerCount >= $INKWELL["minPlayers"]) {
                $this->pickCardForLocation("deck", "board", $inkwellId);
            }
        }
    }

    public function take(int $playerId, int $inkwellId): ?string
    {
        $card = $this->moveStrayCard("board", "hand",  $inkwellId, $playerId);

        $this->bga->notify->all(
            "takeTechnique",
            clienttranslate('${player_name} takes a Technique'),
            [
                "playerId" => $playerId,
                "card" => $card,
            ]
        );

        $cardId = (int) $card["id"];
        $Technique = new Technique($this->game, $cardId);

        $this->bga->globals->set(tBlockedTechnique, $cardId);
        $this->bga->playerStats->inc(sTechniquesTaken, 1, $playerId);

        return $Technique->immediateUse($playerId);
    }

    public function clearWorkspace(int $playerId): array
    {
        $cards = $this->moveAllCardsInLocation("hand", "storage", $playerId, $playerId);

        $this->bga->notify->all(
            "clearWorkspace",
            "",
            [
                "playerId" => $playerId,
                "cards" => $cards,
            ]
        );

        return $cards;
    }

    public function getHandAndStorageCards(int $playerId, bool $includeKeys = true): array
    {
        return $this->getHand($playerId, $includeKeys)
            + $this->getCardsInLocation("storage", $playerId, $includeKeys);
    }

    public function getUsableCards(int $playerId, string $type = "active"): array
    {
        $cards = $this->getHandAndStorageCards($playerId, true);

        $cards = array_filter(
            $cards,
            function ($cardId) use ($playerId, $type) {
                $Technique = new Technique($this->game, $cardId);
                return $Technique->isUsable($playerId, $type);
            },
            ARRAY_FILTER_USE_KEY
        );

        return array_values($cards);
    }

    public function getStorageCards(int $playerId): array
    {
        $usableCards = $this->getHandAndStorageCards($playerId, true);

        $storageTechniques = array_filter($usableCards, function ($card) {
            $Technique = new Technique($this->game, $card["id"]);
            return $Technique->id === 18;
        });

        return array_values($storageTechniques);
    }

    public function canIgnoreCubes(int $playerId): bool
    {
        $usableCards = $this->getUsableCards($playerId, "passive");

        return array_any($usableCards, function ($card) {
            $Technique = new Technique($this->game, $card["id"]);
            return $Technique->id === 14;
        });
    }

    public function getExchangeableCubeCount(int $playerId, ?int $inkwellId = null): int
    {
        $cards = $this->getHandAndStorageCards($playerId, true);
        $lastUsedTechniques = $this->bga->globals->get(tLastUsedTechniques);

        $exchangeableCubeCount = count(array_filter($cards, function ($card) use ($lastUsedTechniques) {
            return (int) $card["type_arg"] === 17
                && empty($card["flipped"])
                && !in_array($card["id"], $lastUsedTechniques);
        }));

        if ($inkwellId === null || count($this->getHand($playerId)) === 2) {
            return $exchangeableCubeCount;
        }

        $inkwellTechniques = $this->getCardsInLocation("board", $inkwellId, true);
        $hasExchangeableTechnique = array_any($inkwellTechniques, function ($card) {
            return (int) $card["type_arg"] === 17
                && empty($card["flipped"]);
        });

        return $exchangeableCubeCount + ($hasExchangeableTechnique ? 1 : 0);
    }

    public function canIgnoreTechnique(int $playerId): bool
    {
        $usableCards = $this->getUsableCards($playerId, "passive");

        return array_any($usableCards, function ($card) {
            $Technique = new Technique($this->game, $card["id"]);
            return $Technique->id === 15;
        });
    }

    public function canIgnoreSpaces(int $playerId): bool
    {
        $usableCards = $this->getUsableCards($playerId, "passive");
        return array_any($usableCards, function ($card) {
            $Technique = new Technique($this->game, $card["id"]);
            return $Technique->id === 19;
        });
    }

    public function abbotBonus(): ?string
    {
        $players = $this->game->loadPlayersBasicInfos();

        $players = array_filter($players, function ($playerId) {
            if ($this->game->getPlayerLevel($playerId) === 4) {
                return false;
            }

            $usableCards = $this->getUsableCards($playerId, "passive");

            return array_any($usableCards, function ($card) {
                $Technique = new Technique($this->game, $card["id"]);
                return $Technique->id === 20;
            });
        }, ARRAY_FILTER_USE_KEY);

        $abbotBonus = [];

        foreach ($players as $playerId => $player) {
            $usableCards = $this->getUsableCards($playerId, "passive");
            
            foreach ($usableCards as $card) {
                $Technique = new Technique($this->game, $card["id"]);
                if ($Technique->id === 20) {
                    $abbotBonus[] = $playerId;
                }
            }
        }

        $Cubes = new Cubes($this->game);
        $abbotBonus = array_values(array_filter(
            $abbotBonus,
            function (int $playerId) use ($Cubes): bool {
                return $Cubes->getSelectableColors($playerId) !== [];
            }
        ));

        uasort($abbotBonus, function ($a, $b) {
            return $this->game->getPlayerNoById($a)
                <=> $this->game->getPlayerNoById($b);
        });

        $this->bga->globals->set(tAbbotBonus, $abbotBonus);

        if ($abbotBonus) {
            $playerId = reset($abbotBonus);
            $this->game->gamestate->changeActivePlayer($playerId);
            return TakeAbbotBonus::class;
        }

        return null;
    }

    public function getPublicCards(
        bool $includeKeys = false,
        array $locations = ["board", "hand", "storage", "solo"]
    ): array {
        return parent::getPublicCards($includeKeys, $locations);
    }

    public function getGamedatatas(): array
    {
        return [
            "TECHNIQUES" => $this->TECHNIQUES,
            "publicTechniqueCards" => $this->getPublicCards(),
        ];
    }
}
