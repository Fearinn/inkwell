<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class ManageStorage extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 9,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may manage his storage'),
            descriptionMyTurn: clienttranslate('${you} may manage your storage'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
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
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);

        return [
            "selectableSpaces" => $selectableSpaces,
            "storageId" => $this->bga->globals->get(tStorageId),
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actStoreCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
    ): string {
        $this->Cubes->validateHand($activePlayerId, $cardId);
        $techniqueCardId = $this->globals->get(tStorageId);
        $this->Cubes->store($activePlayerId, $cardId, $techniqueCardId);
        return self::class;
    }

    #[PossibleAction]
    public function actMoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->Cubes->validateStorage($activePlayerId, $cardId);
        $this->Cubes->validatePlacement($activePlayerId, $cardId, $spaceId);
        $this->Cubes->place($activePlayerId, $cardId, $spaceId);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    public function actFinishStorage(): string
    {
        $this->bga->globals->set(tStorageId, null);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $this->game->checkPossibleAction("actUndoTurn");
        $this->game->undoRestorePoint();
        return PlaceCubes::class;
    }

    public function zombie(int $playerId): string
    {
        $hand = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardsIds);

        return $this->actStoreCube($playerId, $cardId);
    }
}
