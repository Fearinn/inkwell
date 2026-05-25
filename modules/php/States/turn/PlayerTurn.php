<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class PlayerTurn extends GameState
{
    protected readonly Inkwells $Inkwells;
    protected readonly Pages $Pages;
    protected readonly Workspaces $Workspaces;
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 5,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take an inkwell or turn his Page'),
            descriptionMyTurn: clienttranslate('${you} may take an inkwell or turn your Page'),
            updateGameProgression: true,
        );

        $this->Inkwells = new Inkwells($this->game);
        $this->Pages = new Pages($this->game);
        $this->Workspaces = new Workspaces($this->game);
        $this->Cubes = new Cubes($this->game);
    }

    public function onEnteringState(): void
    {
        $this->Inkwells->refill();
        $this->game->undoSavepoint();
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableInkwellsIds = $this->Inkwells->getSelectableInkwellsIds($activePlayerId);
        $mayDiscardTechnique = $this->Workspaces->mayDiscardTechnique($activePlayerId);

        $round = $this->globals->get(gRound);
        $level = ($round - 1) / 3;

        $PAGE = $this->Pages->getPlayerPage($activePlayerId);
        $forcedToTurn = $level >= $PAGE["level"];

        return [
            "selectableInkwellsIds" => $selectableInkwellsIds,
            "mayDiscardTechnique" => $mayDiscardTechnique,
            "mustTurn" => !$selectableInkwellsIds || $forcedToTurn,
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        array $args
    ): string {
        $selectableInkwellsIds = $args["selectableInkwellsIds"];

        if (!in_array($inkwellId, $selectableInkwellsIds)) {
            throw new VisibleSystemException(cErrorMessage . "(code 4)");
        }

        $this->Inkwells->take($activePlayerId, $inkwellId);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    public function actTurnPage(int $activePlayerId): string
    {
        $this->globals->set(gLastInkwellShape, null);
        $this->globals->set(gVoluntaryTurn, true);
        
        $this->Cubes->takeByColorId($activePlayerId, 6);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    public function actDiscardTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $this->Workspaces->scoreDiscardedTechnique($activePlayerId, $cardId);
        return PlayerTurn::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableInkwellsIds = $args["selectableInkwellsIds"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwellsIds);
        return $this->actTakeInkwell($playerId, $inkwellId, $args);
    }
}
