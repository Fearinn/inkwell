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

        $card = $this->getCard();
        $this->cardId = $cardId;
        $this->id = (int) $card["type_arg"];

        $this->Techniques = new Techniques($this->game);
        $this->Cubes = new Cubes($this->game);
    }

    protected function getCard(): array
    {
        return $this->Techniques->getCard($this->cardId);
    }

    private function isInHand(int $playerId): bool
    {
        $card = $this->getCard();
        return $card["location"] === "hand" && $card["location_arg"] === $playerId;
    }

    public function isUsable(int $playerId): bool
    {
        return match ($this->id) {
            1 => $this->canUseCommonBonus($playerId),
            2 => $this->canUseCommonBonus($playerId),
            3 => $this->canUseCommonBonus($playerId),
            4 => $this->canUseCommonBonus($playerId),
            5 => $this->canUseCommonBonus($playerId),
            6 => $this->canUseGoldBonus($playerId),
            7 => $this->canUseGoldBonus($playerId),
            8 => $this->canUseGoldBonus($playerId),
            9 => $this->canUseGoldBonus($playerId),
            10 => $this->canUseGoldBonus($playerId),
            default => false,
        };
    }

    private function canUseCommonBonus(int $playerId): bool
    {
        $colorId = $this->id;
        $lastTakenColorsIds = $this->bga->globals->get(gLastTakenColorsIds);

        if (!$this->isInHand($playerId) || !in_array($colorId, $lastTakenColorsIds)) {
            return false;
        }

        return $this->Cubes->canPlaceColor($playerId, $colorId);
    }

    private function canUseGoldBonus(int $playerId): bool
    {
        $lastTakenColorsIds = $this->bga->globals->get(gLastTakenColorsIds);

        if (!$this->isInHand($playerId) || !in_array(6, $lastTakenColorsIds)) {
            return false;
        }

        $colorId = $this->id - 5;
        return $this->Cubes->canPlaceColor($playerId, $colorId);
    }
}
