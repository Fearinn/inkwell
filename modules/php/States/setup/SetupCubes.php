<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class SetupCubes extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 4,
            type: StateType::PRIVATE,
            description: clienttranslate('Other player(s) must set up'),
            descriptionMyTurn: clienttranslate('You must place ${nbr} common cube(s) on your Page'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function onEnteringState(int $currentPlayerId): void
    {
        if ($this->Cubes->countCardsInHand($currentPlayerId) === 0) {
            $this->gamestate->setPlayerNonMultiactive($currentPlayerId, PlayerTurn::class);
        }
    }

    public function getArgs(int $currentPlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($currentPlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($currentPlayerId, null);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
        ];
    }

    #[PossibleAction]
    public function actSetupCube(
        int $currentPlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): void {
        $this->Cubes->validateHand($currentPlayerId, $cardId);
        $this->Cubes->validatePlacement($currentPlayerId, $cardId, $spaceId);
        $this->Cubes->place($currentPlayerId, $cardId, $spaceId, true);

        if ($this->Cubes->countCardsInHand($currentPlayerId) === 0) {
            $this->gamestate->setPlayerNonMultiactive($currentPlayerId, PlayerTurn::class);
            return;
        }

        $this->gamestate->nextPrivateState($currentPlayerId, SetupCubes::class);
    }

    #[PossibleAction]
    public function actUndoSetup(int $currentPlayerId): void
    {
        $Setup = new Setup($this->game);
        $Setup->actUndoSetup($currentPlayerId);
    }

    public function zombie(int $playerId): void
    {
        $hand = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardsIds);

        $spacesIds = $this->Cubes->getValidSpaces($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spacesIds);
        $this->actSetupCube($playerId, $cardId, $spaceId);
    }
}
