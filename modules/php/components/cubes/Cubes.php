<?php

namespace Bga\Games\Inkwell\components\cubes;

use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;

class Cubes extends Cards
{
    protected readonly array $INKWELLS;
    protected readonly array $COLORS;
    private array $canAssignMemo = [];

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->cube_cards, "cube");
        $this->cardFields .= ", `spaceId`, `storageId`";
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
                "nbr" => 28,
            ];
        }

        $this->deck->createCards($commonCards);
        $this->deck->shuffle("deck");
        $this->deck->createCards([["type" => "gold", "type_arg" => 6, "nbr" => 20]], "goldSupply");

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($playerCount < $INKWELL["minPlayers"]) {
                continue;
            }

            $this->pickCardsForLocation(
                $INKWELL["cubeAmount"],
                $INKWELL["shape"] === "star" ? "goldSupply" : "deck",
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

    protected function castCard(?array &$card): void
    {
        parent::castCard($card);

        if (!$card) {
            return;
        }

        $card["spaceId"] = isset($card["spaceId"]) ? (int) $card["spaceId"] : null;
        $card["storageId"] = isset($card["storageId"]) ? (int) $card["storageId"] : null;
    }

    public function place(
        int $playerId,
        int $cardId,
        int $spaceId,
        ?bool $silent = false
    ): void {
        $this->game->DbQuery("UPDATE `cube` SET `card_location`='page', `card_location_arg`={$playerId}, 
        `spaceId`={$spaceId} WHERE `card_id`={$cardId}");

        $card = $this->getCard($cardId);

        $colorId = (int) $card["type_arg"];
        $colorLabel = $this->COLORS[$colorId]["label"];

        $this->bga->notify->all(
            "placeCube",
            $silent ? "" : clienttranslate('${player_name} places a ${colorLabel} cube on his Page'),
            [
                "i18n" => ["colorLabel"],
                "playerId" => $playerId,
                "card" => $card,
                "colorLabel" => $colorLabel,
            ]
        );


        if ($colorId === 6) {
            $this->bga->playerStats->inc(sGoldUsed, 1, $playerId);
        }
    }

    public function isSpaceOccupied(int $playerId, int $spaceId): bool
    {
        return $this->game->getUniqueValueFromDB("SELECT COUNT(card_id) FROM `{$this->dbTable}`
       WHERE `card_location`='page' AND `card_location_arg`={$playerId} AND `spaceId`={$spaceId}") > 0;
    }

    public function getEmptySpaces(int $playerId): array
    {
        $Pages = new Pages($this->game);
        $PAGE = $Pages->getPlayerPage($playerId);

        $SPACES = $PAGE["spaces"];

        $occupiedSpaceIds = $this->game->getObjectListFromDB(
            "SELECT `spaceId` FROM `{$this->dbTable}`
            WHERE `card_location`='page' AND `card_location_arg`={$playerId}",
            true
        );

        $occupiedSpaceIds = array_map("intval", $occupiedSpaceIds);
        $emptySpaces = array_diff(array_keys($SPACES), $occupiedSpaceIds);

        return array_values($emptySpaces);
    }

    private function isValidSpace(int $playerId, int $cardId, int $spaceId): bool
    {
        if ($this->isSpaceOccupied($playerId, $spaceId)) {
            return false;
        }

        $Pages = new Pages($this->game);
        $PAGE = $Pages->getPlayerPage($playerId);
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

    public function getValidSpaces(int $playerId, ?int $cardId): array
    {
        $spaceIds = [];

        if ($cardId) {
            for ($spaceId = 1; $spaceId <= 24; $spaceId++) {
                if ($this->isValidSpace($playerId, $cardId, $spaceId)) {
                    $spaceIds[] = $spaceId;
                }
            }
            return $spaceIds;
        }

        $cards = $this->getHand($playerId, true)
            + $this->getCardsInLocation("storage", $playerId, true);

        foreach ($cards as $cubeCardId => $card) {
            $spaceIds[$cubeCardId] = [];

            for ($spaceId = 1; $spaceId <= 24; $spaceId++) {
                if ($this->isValidSpace($playerId, $cubeCardId, $spaceId)) {
                    $spaceIds[$cubeCardId][] = $spaceId;
                }
            }
        }

        return $spaceIds;
    }

    public function getCardsInLocation(
        string $location,
        ?int $locationArg = 0,
        ?bool $includeKeys = false,
    ): array {
        if ($location === "pageAndStorage") {
            $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE card_location IN ('page', 'storage')";
            if ($locationArg) {
                $sql .= " AND card_location_arg={$locationArg}";
            }

            $cards = $includeKeys ? $this->game->getCollectionFromDB($sql) : $this->game->getObjectListFromDB($sql);
            $this->castCards($cards);
            return $cards;
        }

        return parent::getCardsInLocation($location, $locationArg, $includeKeys);
    }

    public function countCardsInLocation(string $location, ?int $locationArg = null): int
    {
        if ($location === "pageAndStorage") {
            $sql = "SELECT COUNT(card_id) FROM `{$this->dbTable}` WHERE card_location IN ('page', 'storage')";

            if ($locationArg) {
                $sql .= " AND card_location_arg={$locationArg}";
            }

            return (int) $this->game->getUniqueValueFromDB($sql);
        }

        return parent::countCardsInLocation($location, $locationArg);
    }

    public function validatePlacement(int $playerId, int $cardId, int $spaceId): void
    {
        if (!$this->isValidSpace($playerId, $cardId, $spaceId)) {
            throw new VisibleSystemException(cErrorMessage . "(code 3)");
        }
    }

    private function isValidSpaceByColor(int $playerId, int $colorId, int $spaceId): bool
    {
        if ($this->isSpaceOccupied($playerId, $spaceId)) {
            return false;
        }

        $Pages = new Pages($this->game);
        $PAGE = $Pages->getPlayerPage($playerId);
        $SPACES = $PAGE["spaces"];

        if (!array_key_exists($spaceId, $SPACES)) {
            return false;
        }

        $spaceColorId = $SPACES[$spaceId]["colorId"];

        if (
            $spaceColorId !== 0
            && $colorId !== 6
            && $spaceColorId !== $colorId
        ) {
            return false;
        }

        return true;
    }

    public function getValidSpacesByColor(
        int $playerId,
        int $colorId,
        array $excludedCards = []
    ): array {
        $candidateSpaces = [];

        foreach (range(1, 24) as $spaceId) {
            if ($this->isValidSpaceByColor($playerId, $colorId, $spaceId)) {
                $candidateSpaces[] = $spaceId;
            }
        }

        if (empty($candidateSpaces)) {
            return [];
        }

        $baseColorDemands = $this->getHandColorDemands($playerId, $excludedCards);

        if (!array_key_exists($colorId, $baseColorDemands)) {
            $baseColorDemands[$colorId] = 0;
        }

        $baseColorDemands[$colorId]++;
        $validSpaces = [];

        foreach ($candidateSpaces as $forcedSpaceId) {
            $remainingDemands = $baseColorDemands;
            $remainingDemands[$colorId]--;

            if ($remainingDemands[$colorId] === 0) {
                unset($remainingDemands[$colorId]);
            }

            $usedSpaces = [$forcedSpaceId => true];

            if ($this->canAssignColorsToSpaces($playerId, $remainingDemands, $usedSpaces)) {
                $validSpaces[] = $forcedSpaceId;
            }
        }

        return $validSpaces;
    }

    private function countFreeStorageSlots(int $playerId, ?int $inkwellId = null): int
    {
        $Techniques = new Techniques($this->game);
        $cards = $Techniques->getHandAndStorageCards($playerId, true);

        $storageTechniques = array_filter(
            $cards,
            function ($card) {
                return $card["type_arg"] === 18
                    && ($card["flipped"] ?? 0) === 0;
            }
        );

        $freeSlots = 0;

        foreach ($storageTechniques as $storageCard) {
            $storageId = (int) $storageCard["id"];
            $storedCubes = $this->getByStorage($playerId, $storageId);
            $used = count($storedCubes);
            $freeSlots += max(0, 3 - $used);
        }

        if ($inkwellId !== null) {
            $inkwellTechniques = $Techniques->getCardsInLocation("board", $inkwellId, true);

            $hasStorageTechnique = array_any(
                $inkwellTechniques,
                function ($card) {
                    return (int) $card["type_arg"] === 18
                        && ($card["flipped"] ?? 0) === 0;
                }
            );

            if ($hasStorageTechnique) {
                $freeSlots += 3;
            }
        }

        return $freeSlots;
    }

    private function canAssignColorsToSpaces(
        int $playerId,
        array $colorDemands,
        array $usedSpaces = [],
        ?int $freeStorageSlots = null,
        ?int $inkwellId = null,
    ): bool {
        ksort($usedSpaces);
        
        $cacheKey = json_encode([
            "playerId" => $playerId,
            "colorDemands" => $colorDemands,
            "usedSpaces" => $usedSpaces,
            "freeStorageSlots" => $freeStorageSlots,
            "inkwellId" => $inkwellId,
        ]);

        if (array_key_exists($cacheKey, $this->canAssignMemo)) {
            return $this->canAssignMemo[$cacheKey];
        }

        if ($freeStorageSlots === null) {
            $freeStorageSlots = $this->countFreeStorageSlots($playerId, $inkwellId);
        }

        if (empty($colorDemands)) {
            $this->canAssignMemo[$cacheKey] = true;
            return true;
        }

        $totalDemand = array_sum($colorDemands);
        if ($totalDemand <= $freeStorageSlots) {
            $this->canAssignMemo[$cacheKey] = true;
            return true;
        }

        $options = [];

        foreach ($colorDemands as $colorId => $count) {
            $spaces = [];

            foreach (range(1, 24) as $spaceId) {
                if (array_key_exists($spaceId, $usedSpaces)) {
                    continue;
                }

                if ($this->isValidSpaceByColor($playerId, $colorId, $spaceId)) {
                    $spaces[] = $spaceId;
                }
            }

            if (count($spaces) + $freeStorageSlots < $count) {
                $this->canAssignMemo[$cacheKey] = false;
                return false;
            }

            $options[$colorId] = $spaces;
        }

        uasort($options, function (array $a, array $b) {
            return count($a) <=> count($b);
        });

        $colorIds = array_keys($options);
        $colorId = (int) $colorIds[0];

        if ($freeStorageSlots > 0) {
            $nextDemands = $colorDemands;
            $nextDemands[$colorId]--;

            if ($nextDemands[$colorId] === 0) {
                unset($nextDemands[$colorId]);
            }

            if ($this->canAssignColorsToSpaces(
                $playerId,
                $nextDemands,
                $usedSpaces,
                $freeStorageSlots - 1,
                $inkwellId
            )) {
                $this->canAssignMemo[$cacheKey] = true;
                return true;
            }
        }

        $spaces = $options[$colorId];

        foreach ($spaces as $spaceId) {
            if (array_key_exists($spaceId, $usedSpaces)) {
                continue;
            }

            $nextUsedSpaces = $usedSpaces;
            $nextUsedSpaces[$spaceId] = true;

            $nextDemands = $colorDemands;
            $nextDemands[$colorId]--;

            if ($nextDemands[$colorId] === 0) {
                unset($nextDemands[$colorId]);
            }

            if ($this->canAssignColorsToSpaces(
                $playerId,
                $nextDemands,
                $nextUsedSpaces,
                $freeStorageSlots,
                $inkwellId
            )) {
                $this->canAssignMemo[$cacheKey] = true;
                return true;
            }
        }

        $this->canAssignMemo[$cacheKey] = false;
        return false;
    }

    public function canTakeColor(int $playerId, int $colorId, array $excludedCards = []): bool
    {
        $colorDemands = $this->getHandColorDemands($playerId, $excludedCards);

        if (!array_key_exists($colorId, $colorDemands)) {
            $colorDemands[$colorId] = 0;
        }

        $colorDemands[$colorId]++;

        return $this->canAssignColorsToSpaces($playerId, $colorDemands);
    }

    public function canTakeColorWithExchange(int $playerId, int $colorId): bool
    {
        $colorDemands = $this->getHandColorDemands($playerId);
        $colorDemands[$colorId] = ($colorDemands[$colorId] ?? 0) + 1;

        if ($this->canAssignColorsToSpaces($playerId, $colorDemands)) {
            return true;
        }

        $Techniques = new Techniques($this->game);
        $exchangeCount = $Techniques->getExchangeableCubeCount($playerId);

        return $this->canAssignColorsWithExchange(
            $playerId,
            $colorDemands,
            null,
            $exchangeCount,
        );
    }

    public function getSelectableColors(int $playerId, array $excludedCards = []): array
    {
        $colorIds = range(1, 5);

        $selectableColors = array_filter(
            $colorIds,
            function ($colorId) use ($excludedCards, $playerId) {
                return $this->canTakeColor($playerId, $colorId, $excludedCards);
            }
        );

        return array_values($selectableColors);
    }

    public function getSelectableCards(int $playerId, bool $includeGold = false): array
    {
        $boardCards = $this->getCardsInLocation("board", null, false);
        $baseColorDemands = $this->getHandColorDemands($playerId);

        $selectableCards = array_filter(
            $boardCards,
            function ($card) use ($playerId, $includeGold, $baseColorDemands) {
                $colorId = (int) $card["type_arg"];

                if (!$includeGold && $colorId === 6) {
                    return false;
                }

                $colorDemands = $baseColorDemands;

                if (!array_key_exists($colorId, $colorDemands)) {
                    $colorDemands[$colorId] = 0;
                }

                $colorDemands[$colorId]++;

                return $this->canAssignColorsToSpaces($playerId, $colorDemands);
            }
        );

        return array_values($selectableCards);
    }

    public function canTakeCards(int $playerId, array $selectedCardIds, ?int $inkwellId = null): bool
    {
        $board = $this->getCardsInLocation("board", null, true);
        $colorDemands = $this->getHandColorDemands($playerId);

        foreach ($selectedCardIds as $cardId) {
            if (!array_key_exists($cardId, $board)) {
                return false;
            }

            $colorId = (int) $board[$cardId]["type_arg"];

            if (!array_key_exists($colorId, $colorDemands)) {
                $colorDemands[$colorId] = 0;
            }

            $colorDemands[$colorId]++;
        }

        return $this->canAssignColorsToSpaces($playerId, $colorDemands, [], null, $inkwellId);
    }

    public function canTakeCardsWithExchange(
        int $playerId,
        array $selectedCardIds,
        int $inkwellId,
    ): bool
    {
        $board = $this->getCardsInLocation("board", null, true);
        $handColorDemands = $this->getHandColorDemands($playerId);

        foreach ($selectedCardIds as $cardId) {
            if (!array_key_exists($cardId, $board)) {
                return false;
            }

            $card = $board[$cardId];
            $colorId = (int) $card["type_arg"];
            $handColorDemands[$colorId] = ($handColorDemands[$colorId] ?? 0) + 1;
        }

        if ($this->canAssignColorsToSpaces($playerId, $handColorDemands, [], null, $inkwellId)) {
            return true;
        }

        $Techniques = new Techniques($this->game);
        $exchangeCount = $Techniques->getExchangeableCubeCount($playerId, $inkwellId);

        return $this->canAssignColorsWithExchange(
            $playerId,
            $handColorDemands,
            $inkwellId,
            $exchangeCount,
        );
    }

    private function canAssignColorsWithExchange(
        int $playerId,
        array $colorDemands,
        ?int $inkwellId,
        int $exchangeCount,
    ): bool {
        if ($exchangeCount === 0) {
            return false;
        }

        $colorIds = array_keys($colorDemands);
        $colorCount = count($colorIds);

        for ($i = 0; $i < $colorCount; $i++) {
            for ($j = $i; $j < $colorCount; $j++) {
                $firstColorId = $colorIds[$i];
                $secondColorId = $colorIds[$j];

                if ($firstColorId === $secondColorId && $colorDemands[$firstColorId] < 2) {
                    continue;
                }

                $remainingColorDemands = $colorDemands;
                $remainingColorDemands[$firstColorId]--;
                $remainingColorDemands[$secondColorId]--;

                if ($remainingColorDemands[$firstColorId] === 0) {
                    unset($remainingColorDemands[$firstColorId]);
                }

                if (
                    $firstColorId !== $secondColorId
                    && $remainingColorDemands[$secondColorId] === 0
                ) {
                    unset($remainingColorDemands[$secondColorId]);
                }

                foreach (range(1, 5) as $replacementColorId) {
                    $finalColorDemands = $remainingColorDemands;
                    $finalColorDemands[$replacementColorId] = ($finalColorDemands[$replacementColorId] ?? 0) + 1;

                    if ($this->canAssignColorsToSpaces($playerId, $finalColorDemands, [], null, $inkwellId)) {
                        return true;
                    }

                    if ($this->canAssignColorsWithExchange(
                        $playerId,
                        $finalColorDemands,
                        $inkwellId,
                        $exchangeCount - 1,
                    )) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    private function getHandColorDemands(int $playerId, array $excludedCards = []): array
    {
        $cards = $this->getHand($playerId, true);
        $colorDemands = [];

        foreach ($cards as $cardId => $card) {
            if (in_array($cardId, $excludedCards)) {
                continue;
            }

            $colorId = (int) $card["type_arg"];

            if (!array_key_exists($colorId, $colorDemands)) {
                $colorDemands[$colorId] = 0;
            }

            $colorDemands[$colorId]++;
        }

        return $colorDemands;
    }

    public function getShapeForCards(array $cardIds): ?string
    {
        if (empty($cardIds)) {
            return null;
        }

        $firstCard = $this->getCard($cardIds[0]);
        $inkwellId = (int) $firstCard["location_arg"];

        return $this->INKWELLS[$inkwellId]["shape"] ?? null;
    }

    public function scoreWorkspaceBonuses(int $playerId, ?string $shape = null): void
    {
        if ($shape === null) {
            return;
        }

        $Workspaces = new Workspaces($this->game);
        $Workspaces->scoreRefill($playerId);
        $Workspaces->scoreLastShape($playerId, $shape);
    }

    public function takeById(int $playerId, int $cardId): array
    {
        $card = $this->moveCard($cardId, "hand", $playerId);

        $this->bga->notify->all(
            "takeCubes",
            "",
            [
                "playerId" => $playerId,
                "cards" => [$card],
                "fromSupply" => false,
            ]
        );

        $tLastTakenColors = $this->bga->globals->get(tLastTakenColors);
        $tLastTakenColors[] = (int) $card["type_arg"];

        $this->bga->globals->set(
            tLastTakenColors,
            array_unique($tLastTakenColors)
        );

        $this->bga->globals->set(tBlockedTechnique, null);
        $this->bga->playerStats->inc(sCubesTaken, 1, $playerId);

        return $card;
    }

    public function countByIllustrations(int $playerId, ?array $PAGE = null): array
    {
        if ($PAGE === null) {
            $Pages = new Pages($this->game);
            $PAGE = $Pages->getPlayerPage($playerId);
        }

        $SPACES = $PAGE["spaces"];

        $cards = $this->getCardsInLocation("page", $playerId);
        $counts = [];

        foreach ($cards as $card) {
            $spaceId = $card["spaceId"];

            if (
                $card["location"] === "storage"
                || $spaceId === 0
            ) {
                continue;
            }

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

    public function getPageMultiplierId(int $playerId): int
    {
        return (int) $this->game->getUniqueValueFromDB("SELECT `card_type_arg` FROM `{$this->dbTable}`
        WHERE `card_location`='page' AND `card_location_arg`={$playerId} AND `spaceId`=1");
    }

    public function countByColorId(
        int $colorId,
        bool $includeGold,
        string $fromLocation,
        ?int $fromLocationArg,
    ): int {
        $locations = $fromLocation === "pageAndStorage" ? "('page', 'storage')" : "('{$fromLocation}')";
        $sql = "SELECT COUNT(card_id) FROM `{$this->dbTable}` WHERE `card_location` IN {$locations} AND ";

        if ($fromLocationArg !== null) {
            $sql .= "`card_location_arg`={$fromLocationArg} AND ";
        }
        $sql .= $includeGold ? "(`card_type_arg`={$colorId} OR `card_type_arg`=6)" : "`card_type_arg`={$colorId}";
        return (int) $this->game->getUniqueValueFromDB($sql);
    }

    public function countByColorIds(
        array $colorIds,
        bool $includeGold,
        string $fromLocation,
        ?int $fromLocationArg,
    ): array {
        if (!$colorIds) {
            return [];
        }

        $locations = $fromLocation === "pageAndStorage" ? "('page', 'storage')" : "('{$fromLocation}')";
        $colorIds = implode(",", $colorIds);
        $sql = "SELECT `card_type_arg`, COUNT(card_id) count FROM `{$this->dbTable}`
        WHERE `card_location` IN {$locations} AND ";

        if ($fromLocationArg !== null) {
            $sql .= "`card_location_arg`={$fromLocationArg} AND ";
        }

        $sql .= $includeGold
            ? "(`card_type_arg` IN ({$colorIds}) OR `card_type_arg`=6)"
            : "`card_type_arg` IN ({$colorIds})";
        $sql .= " GROUP BY `card_type_arg`";

        $rows = $this->game->getCollectionFromDB($sql);
        $counts = [];

        foreach ($rows as $row) {
            $colorId = (int) $row["card_type_arg"];
            $counts[$colorId] = (int) $row["count"];
        }

        return $counts;
    }

    public function clearPage(int $playerId): void
    {
        $cards = $this->getCardsInLocation("page", $playerId, true);
        $cardIds = array_keys($cards);

        $nbr = count($cards);
        $spacePercentage = round($nbr / 65 * 100, 1);
        $this->bga->playerStats->inc(sSpacesFilled, $spacePercentage, $playerId);

        $this->discard($cardIds);
    }

    public function getByColor(int $colorId, string $location, int $locationArg = 0): array
    {
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE 
        `card_location`='{$location}' AND `card_type_arg`={$colorId}";

        if ($locationArg) {
            $sql .= " AND card_location_arg={$locationArg}";
        }

        $cards = $this->game->getObjectListFromDB($sql);
        $this->castCards($cards);
        return $cards;
    }

    public function takeByColorId(int $playerId, int $colorId): array
    {
        $cardId = $this->game->getUniqueValueFromDB("SELECT `card_id` FROM `{$this->dbTable}` 
        WHERE `card_location` IN ('deck', 'goldSupply') AND `card_type_arg`={$colorId} LIMIT 1");

        $this->game->DbQuery("UPDATE `{$this->dbTable}` SET `card_location`='hand', `card_location_arg`={$playerId} 
        WHERE `card_id`={$cardId}");

        $card = $this->getCard($cardId);

        $this->bga->notify->all(
            "takeCubes",
            clienttranslate('${player_name} takes a ${colorLabel} cube from the bag'),
            [
                "i18n" => ["colorLabel"],
                "playerId" => $playerId,
                "colorLabel" => $this->COLORS[$colorId]["label"],
                "cards" => [$card],
                "fromSupply" => true,
            ]
        );

        $tLastTakenColors = $this->bga->globals->get(tLastTakenColors);
        $tLastTakenColors[] = $colorId;

        $this->bga->globals->set(
            tLastTakenColors,
            array_unique($tLastTakenColors)
        );

        $this->bga->globals->set(tBlockedTechnique, null);
        $this->bga->playerStats->inc(sCubesTaken, 1, $playerId);

        return $card;
    }

    public function store(int $playerId, int $cardId, int $techniqueCardId): void
    {
        $this->game->DbQuery("UPDATE `cube` SET `card_location`='storage', `card_location_arg`={$playerId}, 
        `storageId`={$techniqueCardId}, `spaceId`=0 WHERE `card_id`={$cardId}");

        $card = $this->getCard($cardId);

        $colorId = (int) $card["type_arg"];
        $colorLabel = $this->COLORS[$colorId]["label"];

        $this->bga->notify->all(
            "storeCube",
            clienttranslate('${player_name} stores a ${colorLabel} cube'),
            [
                "i18n" => ["colorLabel"],
                "playerId" => $playerId,
                "colorLabel" => $colorLabel,
                "card" => $card,
                "techniqueCardId" => $techniqueCardId,
            ]
        );
    }

    public function validateInStorage(int $playerId, int $cardId): void
    {
        $this->validateInLocation($cardId, "storage", $playerId);
    }

    public function getByStorage(int $playerId, int $storageId): array
    {
        $sql = "SELECT {$this->cardFields} FROM `{$this->dbTable}` WHERE `card_location`='storage'
        AND `card_location_arg`={$playerId} AND `storageId`={$storageId}";

        $cards = $this->game->getCollectionFromDB($sql);
        $this->castCards($cards);

        return $cards;
    }

    public function discard(array $cardIds): array
    {
        if (!$cardIds) {
            return [];
        }

        $cards = $this->getCards($cardIds, true);
        $commonCardIds = [];
        $goldCardIds = [];

        foreach ($cards as $cardId => $card) {
            if ($card["type_arg"] === 6) {
                $goldCardIds[] = $cardId;
                continue;
            }

            $commonCardIds[] = $cardId;
        }

        $movedCards = [];
        
        if ($commonCardIds) {
            $this->deck->moveCards($commonCardIds, "deck");
            $movedCards += $this->getCards($commonCardIds, true);
        }

        if ($goldCardIds) {
            $this->deck->moveCards($goldCardIds, "goldSupply");
            $movedCards += $this->getCards($goldCardIds, true);
        }

        $cards = [];
        foreach ($cardIds as $cardId) {
            $cards[] = $movedCards[$cardId];
        }

        $this->bga->notify->all("discardCubes", "", [
            "cards" => $cards,
        ]);

        $this->deck->shuffle("deck");
        return $cards;
    }

    public function getPublicCards(
        ?bool $includeKeys = false,
        array $locations = ["board", "discard", "hand", "page"]
    ): array {
        return parent::getPublicCards($includeKeys, $locations);
    }

    public function getGamedatatas(
        int $playerId
    ): array {
        return [
            "COLORS" => $this->COLORS,
            "publicCubeCards" => $this->getPublicCards(),
            "storageCubeCards" => $this->getCardsInLocation("storage"),
        ];
    }
}
