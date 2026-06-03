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
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class PlaceExtraCubes extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Workspaces $Workspaces;
    protected readonly Pages $Pages;
    protected readonly Techniques $Techniques;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 11,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must place ${nbr} cube(s) on his Page'),
            descriptionMyTurn: clienttranslate('${you} must place ${nbr} cube(s) on your Page'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function onEnteringState(array $args)
    {
        if ($args["_no_notify"]) {
            return PlayerTurn::class;
        }
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);
        $usableTechniqueCards = $this->Techniques->getUsableCards($activePlayerId);
        $passiveTechniqueCards = $this->Techniques->getUsableCards($activePlayerId, "passive");

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
            "usableTechniqueCards" => $usableTechniqueCards,
            "passiveTechniqueCards" => $passiveTechniqueCards,
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->Cubes->validateHand($activePlayerId, $cardId);
        $this->Cubes->validatePlacement($activePlayerId, $cardId, $spaceId);
        $this->Cubes->place($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actStoreCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 32)] int $storageId,
    ): string {
        $this->Cubes->validateHand($activePlayerId, $cardId);
        $this->Cubes->store($activePlayerId, $cardId, $storageId);
        return $this::class;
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
        return $this::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $this->game->checkPossibleAction("actUndoTurn");
        $this->game->undoRestorePoint();
        return PlayerTurn::class;
    }

    public function zombie(int $playerId): string
    {
        $hand = $this->Cubes->getHand($playerId, true);
        $cardsIds = array_keys($hand);
        $cardId = $this->getRandomZombieChoice($cardsIds);

        $spacesIds = $this->Cubes->getValidSpaces($playerId, $cardId);
        $spaceId = $this->getRandomZombieChoice($spacesIds);
        return $this->actPlaceCube($playerId, $cardId, $spaceId);
    }
}
