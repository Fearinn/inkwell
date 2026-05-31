<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\NotificationMessage;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Technique;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class PlayerTurn extends GameState
{
    protected readonly Inkwells $Inkwells;
    protected readonly Pages $Pages;
    protected readonly Workspaces $Workspaces;
    protected readonly Cubes $Cubes;
    protected readonly Techniques $Techniques;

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
        $this->Techniques = new Techniques($this->game);
    }

    public function onEnteringState(int $activePlayerId, array $args)
    {
        $this->Inkwells->refill();

        if ($args["hasFinished"]) {
            $this->playerScore->inc(
                $activePlayerId,
                3,
                new NotificationMessage('${player_name} scores ${absInc} bonus point(s)')
            );

            $round = $this->globals->get(gRound);

            if ($round < 10) {
                $round = $this->globals->inc(gRound, 1);

                $this->bga->notify->all(
                    "advanceAbbot",
                    clienttranslate('${player_name} advances the Abbot one space.'),
                    [
                        "round" => $round,
                    ]
                );
            }

            return BetweenTurns::class;
        }

        $this->game->undoSavepoint();
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableInkwellsIds = $this->Inkwells->getSelectableInkwellsIds($activePlayerId);
        $mayDiscardTechnique = $this->Workspaces->mayDiscardTechnique($activePlayerId);

        $round = $this->globals->get(gRound);
        $currentLevel = floor(($round - 1) / 3);

        $playerLevel = $this->game->getPlayerLevel($activePlayerId);
        $forcedToTurn = $currentLevel >= $playerLevel;

        $usableTechniqueCards = $this->Techniques->getUsableCards($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);

        return [
            "selectableInkwellsIds" => $selectableInkwellsIds,
            "mayDiscardTechnique" => $mayDiscardTechnique,
            "mustTurn" => !$selectableInkwellsIds || $forcedToTurn,
            "hasFinished" => $playerLevel === 4,
            "usableTechniqueCards" => $usableTechniqueCards,
            "selectableSpaces" => $selectableSpaces,
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        array $args
    ): string {
        $mustTurn = $args["mustTurn"];
        $selectableInkwellsIds = $args["selectableInkwellsIds"];

        if ($mustTurn || !in_array($inkwellId, $selectableInkwellsIds)) {
            throw new VisibleSystemException(cErrorMessage . "(code 4)");
        }

        $this->Inkwells->take($activePlayerId, $inkwellId);
        return PlaceCubes::class;
    }

    #[PossibleAction]
    public function actTurnPage(int $activePlayerId): string
    {
        $this->globals->set(gLastTakenShape, null);
        $this->globals->set(gVoluntaryTurn, true);

        $this->Pages->turn($activePlayerId);
        return ChoosePage::class;
    }

    #[PossibleAction]
    public function actDiscardTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $this->Workspaces->scoreDiscardedTechnique($activePlayerId, $cardId);
        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actUseTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $Technique = new Technique($this->game, $cardId);

        if (!$Technique->isUsable($activePlayerId)) {
            throw new VisibleSystemException(cErrorMessage . "(code 6)");
        }

        return $Technique->use($activePlayerId);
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
        return PlayerTurn::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        if ($args["mustTurn"]) {
            return $this->actTurnPage($playerId);
        }

        $selectableInkwellsIds = $args["selectableInkwellsIds"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwellsIds);
        return $this->actTakeInkwell($playerId, $inkwellId, $args);
    }
}
