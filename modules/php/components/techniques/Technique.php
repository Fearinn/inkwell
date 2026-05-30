<?php

namespace Bga\Games\Inkwell\components\techniques;

use Bga\GameFramework\Bga;
use Bga\GameFramework\GameState;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\RearrangeCubes;
use Bga\Games\Inkwell\States\techniques\ManageStorage;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class Technique
{
    protected readonly Game $game;
    protected readonly Bga $bga;

    protected readonly Techniques $Techniques;
    protected readonly Cubes $Cubes;

    protected readonly int $cardId;
    protected readonly int $id;

    protected readonly GameState $currentState;

    public function __construct(Game $game, int $cardId)
    {
        $this->game = $game;
        $this->bga = $this->game->bga;

        $this->Techniques = new Techniques($this->game);
        $this->Cubes = new Cubes($this->game);

        $this->cardId = $cardId;
        $card = $this->getCard();
        $this->id = (int) $card["type_arg"];

        $this->currentState = $this->game->gamestate->getCurrentMainState();
    }

    protected function getCard(): array
    {
        return $this->Techniques->getCard($this->cardId);
    }

    private function isInHand(int $playerId): bool
    {
        $card = $this->getCard();
        return ($card["location"] === "hand" || $card["location"] === "storage")
            && $card["location_arg"] === $playerId;
    }

    public function isUsable(int $playerId): bool
    {
        if (!$this->isInHand($playerId)) {
            return false;
        }

        if (
            in_array($this->cardId, range(1, 10)) &&
            in_array(
                $this->cardId,
                $this->bga->globals->get(tLastUsedTechniques)
            )
        ) {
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
            16 => $this->canRearrangeCubes($playerId),
            17 => $this->canDiscardCubes($playerId),
            18 => $this->canManageStorage($playerId),
            20 => $this->canTakeAbbotBonus($playerId),
            default => false,
        };
    }

    private function canTakeCommonBonus(int $playerId): bool
    {
        $canTake = $this->currentState::class === PlaceCubes::class
            && in_array($this->cardId, $this->bga->globals->get(tLastTakenTechnique))
            && in_array($this->id, $this->bga->globals->get(tLastTakenColors));

        if (!$canTake) {
            return false;
        }

        return $this->Cubes->canPlaceColor($playerId, $this->id);
    }

    private function canTakeGoldBonus(int $playerId): bool
    {
        $canTake = $this->currentState::class === PlaceCubes::class &&
            in_array(6, $this->bga->globals->get(tLastTakenColors));

        if (!$canTake) {
            return false;
        }

        $colorId = $this->id - 5;
        return $this->Cubes->canPlaceColor($playerId, $colorId);
    }

    private function canRearrangeCubes(int $playerId): bool
    {
        if ($this->currentState::class !== PlayerTurn::class) {
            return false;
        }

        return $this->Cubes->countCardsInLocation("page", $playerId) > 0;
    }

    private function canDiscardCubes(int $playerId): bool
    {
        return $this->Cubes->countCardsInHand($playerId) >= 2;
    }

    private function canManageStorage(int $playerId): bool
    {
        return $this->currentState::class === PlaceCubes::class;
    }

    private function canTakeAbbotBonus(int $playerId): bool
    {
        return array_any(range(1, 5), function ($colorId) use ($playerId) {
            return $this->Cubes->canPlaceColor($playerId, $colorId);
        });
    }

    public function use(int $playerId): string
    {
        $lastUsedTechniques = $this->bga->globals->get(tLastUsedTechniques);
        $lastUsedTechniques[] = $this->cardId;
        $this->bga->globals->set(tLastUsedTechniques, $lastUsedTechniques);

        return match ($this->id) {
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
            16 => $this->rearrangeCubes($playerId),
            18 => $this->storeCubes($playerId),
            default => $this->currentState::class,
        };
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

    private function rearrangeCubes(int $playerId): string
    {
        $cards = $this->Cubes->moveAllCardsInLocation("page", "hand", $playerId, $playerId);

        $this->bga->notify->all(
            "rearrangeCubes",
            clienttranslate('${player_name} starts rearranging his cubes'),
            [
                "playerId" => $playerId,
                "cards" => $cards,
            ]
        );

        return RearrangeCubes::class;
    }

    private function storeCubes(int $playerId): string
    {
        $this->bga->globals->set(tStorageId, $this->cardId);
        return ManageStorage::class;
    }
}
