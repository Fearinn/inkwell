<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\BetweenTurns;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class PlaceAbbotBonus extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Workspaces $Workspaces;
    protected readonly Techniques $Techniques;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 15,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must place ${nbr} cube(s)'),
            descriptionMyTurn: clienttranslate('${you} must place ${nbr} cube(s)'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function onEnteringState(int $activePlayerId, array $args)
    {
        if ($args["_no_notify"]) {
            $abbotBonus = $this->removeAbbotBonus($activePlayerId);

            if ($abbotBonus) {
                $this->globals->set(tLastTakenColors, []);
                $playerId = reset($abbotBonus);
                $this->game->gamestate->changeActivePlayer($playerId);
                return TakeAbbotBonus::class;
            }

            $this->globals->set(gPrevState, statePlaceAbbotBonus);
            return BetweenTurns::class;
        }
    }

    public function getArgs(int $activePlayerId): array
    {
        $nbr = $this->Cubes->countCardsInHand($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);
        $usableTechniques = $this->Techniques->getUsableCards($activePlayerId);
        $storageTechniques = $this->Techniques->getStorageCards($activePlayerId);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => $selectableSpaces,
            "usableTechniques" => $usableTechniques,
            "storageTechniques" => $storageTechniques,
            "_no_notify" => $nbr === 0,
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actPlaceCube($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actStoreCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 32)] int $storageId,
        array $args,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actStoreCube($activePlayerId, $cardId, $storageId, $args);
        return $this::class;
    }

    #[PossibleAction]
    public function actMoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->actMoveCube($activePlayerId, $cardId, $spaceId);
        return $this::class;
    }

    #[PossibleAction]
    public function actUseTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $PlaceCubes = new PlaceCubes($this->game);
        $nextState = $PlaceCubes->actUseTechnique($activePlayerId, $cardId);

        if ($nextState !== PlaceCubes::class) {
            return $nextState;
        }

        return $this::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $PlaceCubes = new PlaceCubes($this->game);
        $PlaceCubes->zombie($playerId, $args);
        return $this::class;
    }

    public function removeAbbotBonus(int $playerId): array
    {
        $abbotBonus = $this->bga->globals->get(tAbbotBonus);

        $abbotBonus = array_filter(
            $abbotBonus,
            function ($pId) use ($playerId) {
                return $pId !== $playerId;
            }
        );

        $this->bga->globals->set(tAbbotBonus, $abbotBonus);
        return $abbotBonus;
    }
}
