<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;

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
            descriptionMyTurn: clienttranslate('You must place ${nbr} common cube(s) on your page'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function onEnteringState(int $currentPlayerId): void
    {
        if ($this->Cubes->countCardsInHand($currentPlayerId) === 0) {
            $this->notify->all(
                "message",
                "",
                ["playerId" => $currentPlayerId]
            );
            $this->gamestate->setPlayerNonMultiactive($currentPlayerId, Setup::class);
        }
    }

    public function getArgs(int $currentPlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($currentPlayerId);
        $selectableSpacesIds = $this->Cubes->getValidSpacesIds($currentPlayerId, null);

        return [
            "nbr" => $nbr,
            "selectableSpacesIds" => $selectableSpacesIds,
        ];
    }

    #[PossibleAction]
    public function actSetupCube(
        int $currentPlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): void {
        $this->Cubes->validatePlacement($currentPlayerId, $cardId, $spaceId);
        $this->Cubes->place($currentPlayerId, $cardId, $spaceId, true);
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

        $spacesIds = $this->Cubes->getValidSpacesIds($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spacesIds);

        $this->actSetupCube($playerId, $cardId, $spaceId);
    }
}
