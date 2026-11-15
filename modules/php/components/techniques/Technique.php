<?php

namespace Bga\Games\Inkwell\components\techniques;

use Bga\GameFramework\Bga;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\ExchangeCubes;
use Bga\Games\Inkwell\States\techniques\RearrangeCubes;
use Bga\Games\Inkwell\States\techniques\TakeExtraCircle;
use Bga\Games\Inkwell\States\techniques\TakeExtraGold;
use Bga\Games\Inkwell\States\techniques\TakeExtraCommon;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class Technique
{
    protected readonly Game $game;
    protected readonly Bga $bga;
    protected readonly string $dbTable;

    protected readonly Techniques $Techniques;
    protected readonly Cubes $Cubes;
    protected readonly Inkwells $Inkwells;

    protected readonly int $cardId;
    public readonly int $id;
    protected readonly int $useLimit;

    protected readonly int $currentStateId;

    public function __construct(Game $game, int $cardId)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;
        $this->dbTable = "technique";

        $this->Techniques = new Techniques($this->game);
        $this->Cubes = new Cubes($this->game);
        $this->Inkwells = new Inkwells($this->game);

        $this->cardId = $cardId;
        $card = $this->getCard();
        $this->id = (int) $card["type_arg"];

        $TECHNIQUE = $this->game->TECHNIQUES[$this->id];
        $this->useLimit = $TECHNIQUE["useLimit"];

        $this->currentStateId = $this->game->gamestate->getCurrentMainStateId();
    }

    protected function getCard(): ?array
    {
        return $this->Techniques->getCard($this->cardId);
    }

    private function isWithPlayer(int $playerId): bool
    {
        $card = $this->getCard();

        return ($card["location"] === "hand" || $card["location"] === "storage")
            && $card["location_arg"] === $playerId;
    }

    private function isFlipped(): bool
    {
        $flipped = (int) $this->game->getUniqueValueFromDB("SELECT `flipped` FROM `{$this->dbTable}` 
        WHERE `card_id`={$this->cardId}");

        return !!$flipped;
    }

    public function isUsable(int $playerId, string $type = "active"): bool
    {
        if ($this->isFlipped()) {
            return false;
        }

        if (!$this->isWithPlayer($playerId)) {
            return false;
        }

        if (
            in_array($this->id, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 17]) &&
            in_array($this->cardId, $this->bga->globals->get(tLastUsedTechniques))
        ) {
            return false;
        }

        if ($type === "immediate" && !in_array($this->id, [12, 13])) {
            return false;
        }

        if ($type === "passive" && !in_array($this->id, [14, 15, 17, 18, 19, 20])) {
            return false;
        }


        return match ($this->id) {
            1 => $this->canTakeCommonBonus($playerId),
            2 => $this->canTakeCommonBonus($playerId),
            3 => $this->canTakeCommonBonus($playerId),
            4 => $this->canTakeCommonBonus($playerId),
            5 => $this->canTakeCommonBonus($playerId),
            6 => $this->canTakeGoldBonus($playerId),
            7 => $this->canTakeGoldBonus($playerId),
            8 => $this->canTakeGoldBonus($playerId),
            9 => $this->canTakeGoldBonus($playerId),
            10 => $this->canTakeGoldBonus($playerId),
            11 => $this->canTakeExtraCircle($playerId),
            12 => $this->canTakeExtraGold($playerId, $type),
            13 => $this->canTakeExtraCommon($playerId, $type),
            14 => $this->canIgnoreCubes($playerId, $type),
            15 => $this->canIgnoreTechnique($playerId, $type),
            16 => $this->canRearrangeCubes($playerId),
            17 => $this->canExchangeCubes($playerId),
            18 => $this->canStoreCube($playerId, $type),
            19 => $this->canIgnoreSpaces($playerId, $type),
            20 => $this->canTakeAbbotBonus($playerId, $type),
            default => throw new VisibleSystemException(cErrorMessage . "(code 18)"),
        };
    }

    private function canTakeCommonBonus(int $playerId): bool
    {
        if (
            !in_array($this->currentStateId, [statePlaceCubes, statePlaceExtraCubes, statePlaceAbbotBonus])
            || !in_array($this->id, $this->bga->globals->get(tLastTakenColors))
        ) {
            return false;
        }

        return $this->Cubes->canTakeColor($playerId, $this->id);
    }

    private function canTakeGoldBonus(int $playerId): bool
    {
        if (
            !in_array($this->currentStateId, [statePlaceCubes, statePlaceExtraCubes, statePlaceAbbotBonus]) ||
            !in_array(6, $this->bga->globals->get(tLastTakenColors))
        ) {
            return false;
        }

        $colorId = $this->id - 5;
        return $this->Cubes->canTakeColor($playerId, $colorId);
    }

    private function canTakeExtraCircle(int $playerId): bool
    {
        if ($this->currentStateId !== statePlayerTurn || $this->bga->globals->get(gPerformedAction)) {
            return false;
        }

        return $this->Inkwells->canTakeShape($playerId, "circle");
    }

    private function canTakeExtraGold(int $playerId, string $type): bool
    {
        if ($this->currentStateId !== statePlayerTurn) {
            return false;
        }

        if ($type === "active" && $this->bga->globals->get(gPerformedAction)) {
            return false;
        }

        return $this->Cubes->canTakeColorWithExchange($playerId, 6);
    }

    private function canTakeExtraCommon(int $playerId, string $type): bool
    {
        if ($this->currentStateId !== statePlayerTurn) {
            return false;
        }

        if ($type === "active" && $this->bga->globals->get(gPerformedAction)) {
            return false;
        }

        return !!$this->Cubes->getSelectableCards($playerId, false);
    }

    private function canIgnoreCubes(int $playerId, string $type): bool
    {
        return $type === "passive"
            && in_array($this->currentStateId, [statePlayerTurn, stateTakeExtraCircle]);
    }

    private function canIgnoreTechnique(int $playerId, string $type): bool
    {
        return $type === "passive" && $this->currentStateId === statePlayerTurn;
    }

    private function canRearrangeCubes(int $playerId): bool
    {
        return $this->currentStateId === statePlayerTurn
            && $this->Cubes->countCardsInLocation("page", $playerId) > 0;
    }

    private function canExchangeCubes(int $playerId): bool
    {
        if (!in_array(
            $this->currentStateId,
            [statePlaceCubes, statePlaceExtraCubes, statePlaceAbbotBonus]
        )) {
            return false;
        }

        $ExchangeCubes = new ExchangeCubes($this->game);
        $exchangeableCubes = $ExchangeCubes->getExchangeableCubes($playerId);

        return !!$exchangeableCubes && $this->Cubes->countCardsInHand($playerId) >= 2;
    }

    private function canStoreCube(int $playerId, string $type): bool
    {
        if (
            $type !== "passive" ||
            !in_array(
                $this->currentStateId,
                [statePlaceCubes, statePlaceExtraCubes, statePlaceAbbotBonus]
            )
        ) {
            return false;
        }

        $cards = $this->Cubes->getByStorage($playerId, $this->cardId);
        return count($cards) < 3;
    }

    private function canIgnoreSpaces(int $playerId, string $type): bool
    {
        if (!in_array($this->currentStateId, [statePlayerTurn, stateIgnoreSpaces])) {
            return false;
        }

        return $type === "passive" && !!$this->Cubes->getEmptySpaces($playerId);
    }

    private function canTakeAbbotBonus(int $playerId, string $type): bool
    {
        $selectableColors = $this->Cubes->getSelectableColors($playerId);
        return $type === "passive" && !!$selectableColors;
    }

    public function use(int $playerId): ?string
    {
        $this->registerUse($playerId);

        $nextState = match ($this->id) {
            1 => $this->takeCommonBonus($playerId),
            2 => $this->takeCommonBonus($playerId),
            3 => $this->takeCommonBonus($playerId),
            4 => $this->takeCommonBonus($playerId),
            5 => $this->takeCommonBonus($playerId),
            6 => $this->takeGoldBonus($playerId),
            7 => $this->takeGoldBonus($playerId),
            8 => $this->takeGoldBonus($playerId),
            9 => $this->takeGoldBonus($playerId),
            10 => $this->takeGoldBonus($playerId),
            11 => $this->takeExtraCircle($playerId),
            12 => $this->takeExtraGold($playerId),
            13 => $this->takeExtraCommon($playerId),
            16 => $this->rearrangeCubes($playerId),
            17 => $this->exchangeCubes($playerId),
            default => null,
        };

        $this->bga->globals->set(gPerformedAction, true);
        return $nextState;
    }

    private function registerUse(int $playerId): void
    {
        $lastUsedTechniques = $this->bga->globals->get(tLastUsedTechniques);
        $lastUsedTechniques[] = $this->cardId;
        $this->bga->globals->set(tLastUsedTechniques, $lastUsedTechniques);

        $this->game->DbQuery("UPDATE `{$this->dbTable}` SET `uses`=`uses`+1 WHERE `card_id`={$this->cardId}");
        $uses = (int) $this->game->getUniqueValueFromDB("SELECT `uses` FROM {$this->dbTable} WHERE `card_id`={$this->cardId}");

        if ($this->useLimit === 0) {
            return;
        }

        if ($uses === $this->useLimit) {
            $this->game->DbQuery("UPDATE `{$this->dbTable}` SET `flipped`=1 WHERE `card_id`={$this->cardId}");
        }

        $this->bga->notify->all(
            "registerUse",
            "",
            [
                "playerId" => $playerId,
                "card" => $this->getCard(),
            ]
        );
    }

    public function immediateUse(int $playerId): ?string
    {
        if ($this->isUsable($playerId, "immediate")) {
            return $this->use($playerId);
        }

        if (
            in_array($this->id, [12, 13])
            && $this->currentStateId === statePlayerTurn
            && !$this->isFlipped()
            && $this->isWithPlayer($playerId)
            && !in_array($this->cardId, $this->bga->globals->get(tLastUsedTechniques))
        ) {
            $this->registerUse($playerId);
        }

        return null;
    }

    private function takeCommonBonus(int $playerId): string
    {
        $this->Cubes->takeByColorId($playerId, $this->id);
        return PlaceCubes::class;
    }

    private function takeGoldBonus(int $playerId): string
    {
        $this->Cubes->takeByColorId($playerId, $this->id - 5);
        return PlaceCubes::class;
    }

    private function takeExtraCircle(int $playerId): string
    {
        return TakeExtraCircle::class;
    }

    private function takeExtraGold(int $playerId): string
    {
        return TakeExtraGold::class;
    }

    private function takeExtraCommon(int $playerId): string
    {
        return TakeExtraCommon::class;
    }

    private function exchangeCubes(int $playerId): string
    {
        return ExchangeCubes::class;
    }

    private function rearrangeCubes(int $playerId): string
    {
        $this->bga->notify->all(
            "message",
            clienttranslate('${player_name} starts rearranging his cubes'),
            [
                "playerId" => $playerId,
            ]
        );

        return RearrangeCubes::class;
    }
}
