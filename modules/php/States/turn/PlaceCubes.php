<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;

class PlaceCubes extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 6,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must place ${nbr} cubes on your page'),
            descriptionMyTurn: clienttranslate('${you} must place ${nbr} cubes on your page'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function onEnteringState(array $args)
    {
        if ($args["_no_notify"]) {
            return PlaceCubes::class;
        }
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpacesIds = $this->Cubes->getValidSpacesIds($activePlayerId, null);

        return [
            "nbr" => $nbr,
            "selectableSpacesIds" => $selectableSpacesIds,
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->Cubes->validatePlacement($activePlayerId, $cardId, $spaceId);
        $this->Cubes->place($activePlayerId, $cardId, $spaceId, true);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(int $activePlayerId): void
    {
        $this->game->checkPossibleAction("actUndoTurn");

        $this->bga->notify->all(
            "undoTurn",
            clienttranslate('${player_name} restarts his turn'),
            [
                "playerId" => $activePlayerId,
            ]
        );

        $this->game->undoRestorePoint();
    }

    public function zombie(int $playerId): string
    {
        $hand = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardsIds);

        $spacesIds = $this->Cubes->getValidSpacesIds($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spacesIds);
        return $this->actPlaceCube($playerId, $cardId, $spaceId);
    }
}
