<?php

namespace Bga\Games\Inkwell\components\techniques;

use Bga\GameFramework\Bga;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;

class Technique
{
    protected readonly Game $game;
    protected readonly Bga $bga;

    protected readonly Techniques $Techniques;
    protected readonly Cubes $Cubes;

    protected readonly int $cardId;
    protected readonly int $id;

    public function __construct(Game $game, int $cardId)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->Techniques = new Techniques($this->game);
        $this->Cubes = new Cubes($this->game);

        $this->cardId = $cardId;
        $card = $this->getCard();
        $this->id = (int) $card["type_arg"];
    }

    protected function getCard(): array
    {
        return $this->Techniques->getCard($this->cardId);
    }

    private function isInHand(int $playerId): bool
    {
        $card = $this->getCard();
        return ($card["location"] === "hand" || $card["location"] === "permanent")
            && $card["location_arg"] === $playerId;
    }

    public function isUsable(int $playerId): bool
    {
        if (!$this->isInHand($playerId)) {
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
            16 => $this->canRearrange($playerId),
            17 => $this->canDiscardTaken($playerId),
            18 => $this->canStore($playerId),
            20 => $this->canTakeAbbotBonus($playerId),
            default => true,
        };
    }

    private function canTakeCommonBonus(int $playerId): bool
    {
        $colorId = $this->id;
        $lastTakenColorsIds = $this->bga->globals->get(gLastTakenColorsIds);

        if (!in_array($colorId, $lastTakenColorsIds)) {
            return false;
        }

        return $this->Cubes->canPlaceColor($playerId, $colorId);
    }

    private function canTakeGoldBonus(int $playerId): bool
    {
        $lastTakenColorsIds = $this->bga->globals->get(gLastTakenColorsIds);

        if (!in_array(6, $lastTakenColorsIds)) {
            return false;
        }

        $colorId = $this->id - 5;
        return $this->Cubes->canPlaceColor($playerId, $colorId);
    }

    private function canRearrange(int $playerId): bool
    {
        return $this->Cubes->countCardsInLocation("page", $playerId) > 0;
    }

    private function canDiscardTaken(int $playerId): bool
    {
        return $this->Cubes->countCardsInHand($playerId) >= 2;
    }

    private function canStore(int $playerId): bool
    {
        return $this->Cubes->countCardsInHand($playerId) > 0;
    }

    private function canTakeAbbotBonus(int $playerId): bool
    {
        return array_any(range(1, 5), function ($colorId) use ($playerId) {
            return $this->Cubes->canPlaceColor($playerId, $colorId);
        });
    }
}
