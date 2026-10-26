<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\NotificationMessage;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Technique;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\components\workspaces\Workspaces;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\IgnoreSpaces;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class PlayerTurn extends GameState
{
    protected readonly Inkwells $Inkwells;
    protected readonly array $INKWELLS;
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
        $this->INKWELLS = $this->game->INKWELLS;
        $this->Pages = new Pages($this->game);
        $this->Workspaces = new Workspaces($this->game);
        $this->Cubes = new Cubes($this->game);
        $this->Techniques = new Techniques($this->game);
    }

    public function onEnteringState(int $activePlayerId, array $args)
    {
        $extraCircleTurn = $this->globals->get(gExtraCircleTurn);
        $this->globals->set(gExtraCircleTurn, false);

        if ($extraCircleTurn) {
            $this->globals->set(gTookFromMat, false);
        } elseif ($this->globals->get(gTookFromMat)) {
            return BetweenTurns::class;
        }

        if (!$args["hasFinished"]) {
            $this->game->giveExtraTime($activePlayerId);

            if (!$this->globals->get(gUndo)) {
                $this->game->undoSavepoint();
                $this->globals->set(gUndo, true);
            }

            return;
        }

        $this->playerScore->inc(
            $activePlayerId,
            3,
            new NotificationMessage('${player_name} scores ${absInc} bonus point(s)')
        );

        $round = $this->globals->get(gRound);

        if ($round === 10) {
            return BetweenTurns::class;
        }

        $this->game->advanceAbbot();
        $nextPlayer = $this->game->getPlayerAfter($activePlayerId);
        $this->globals->set(gNextPlayer, $nextPlayer);

        $nextState = $this->Techniques->abbotBonus();

        if (!$nextState) {
            $nextState = BetweenTurns::class;
        }

        return $nextState;
    }

    public function getArgs(int $activePlayerId): array
    {
        $playerLevel = $this->game->getPlayerLevel($activePlayerId);
        $hasFinished = $playerLevel === 4;

        if ($hasFinished) {
            return [
                "hasFinished" => $hasFinished,
                "_no_notify" => true,
            ];
        }

        $selectableInkwells = $this->Inkwells->getSelectable($activePlayerId);
        $mayDiscardTechnique = $this->Workspaces->mayDiscardTechnique($activePlayerId);

        $round = $this->globals->get(gRound);
        $currentLevel = floor(($round - 1) / 3);
        $forcedToTurn = $currentLevel >= $playerLevel;

        $usableTechniques = $this->Techniques->getUsableCards($activePlayerId);
        $selectableSpaces = $this->Cubes->getValidSpaces($activePlayerId, null);

        $canIgnoreCubes = $this->Techniques->canIgnoreCubes($activePlayerId);
        $selectableCubes = $canIgnoreCubes ? $this->Cubes->getSelectableCards($activePlayerId, true) : [];

        $canIgnoreTechnique = $this->Techniques->canIgnoreTechnique($activePlayerId);
        $canIgnoreSpaces = $this->Techniques->canIgnoreSpaces($activePlayerId);
        $isWorkspaceFull = $this->Techniques->countCardsInHand($activePlayerId) === 2;

        $mustTurn = (!$selectableInkwells && !$selectableCubes) || $forcedToTurn;

        $args = [
            "selectableInkwells" => $selectableInkwells,
            "mayDiscardTechnique" => $mayDiscardTechnique,
            "forcedToTurn" => $forcedToTurn,
            "mustTurn" => $mustTurn,
            "hasFinished" => $hasFinished,
            "usableTechniques" => $usableTechniques,
            "selectableSpaces" => $selectableSpaces,
            "canIgnoreCubes" => $canIgnoreCubes,
            "selectableCubes" => $selectableCubes,
            "canIgnoreTechnique" => $canIgnoreTechnique,
            "canIgnoreSpaces" => $canIgnoreSpaces,
            "isWorkspaceFull" => $isWorkspaceFull,
        ];

        return $args;
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        bool $withTechnique,
        array $args
    ): string {
        $hasTechnique = $this->Techniques->countCardsInLocation("board", $inkwellId) > 0;

        if (!$hasTechnique) {
            $withTechnique = false;
        }

        $this->globals->set(gPerformedAction, true);
        $this->globals->set(gTookFromMat, true);

        $mustTurn = !empty($args["mustTurn"]);
        $isWorkspaceFull = !empty($args["isWorkspaceFull"]);
        $canIgnoreTechnique = !empty($args["canIgnoreTechnique"]);
        $selectableInkwells = $args["selectableInkwells"];

        if ($mustTurn || !in_array($inkwellId, $selectableInkwells)) {
            throw new VisibleSystemException(cErrorMessage . "(code 4)");
        }

        if ($withTechnique && $isWorkspaceFull) {
            throw new VisibleSystemException(cErrorMessage . "(code 19)");
        }

        if (!$canIgnoreTechnique && $hasTechnique) {
            $withTechnique = true;
        }

        $techniqueState = $this->Inkwells->take($activePlayerId, $inkwellId, $withTechnique);

        if ($techniqueState) {
            return $techniqueState;
        }

        return PlaceCubes::class;
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam] ?array $cardIds,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        ?bool $withTechnique,
        array $args
    ): string {
        $hasTechnique = $this->Techniques->countCardsInLocation("board", $inkwellId) > 0;

        if (!$hasTechnique) {
            $withTechnique = false;
        }

        $this->globals->set(gPerformedAction, true);
        $this->globals->set(gTookFromMat, true);

        $isWorkspaceFull = !empty($args["isWorkspaceFull"]);
        $canIgnoreCubes = !empty($args["canIgnoreCubes"]);
        $canIgnoreTechnique = !empty($args["canIgnoreTechnique"]);

        if (($withTechnique && $isWorkspaceFull) || !$canIgnoreCubes) {
            throw new VisibleSystemException(cErrorMessage . "(code 19)");
        }

        $nextState = PlaceCubes::class;
        $shape = $this->INKWELLS[$inkwellId]["shape"];

        if ($shape === "diamond") {
            if ((!$canIgnoreTechnique || $withTechnique) && $hasTechnique) {
                $techniqueState = $this->Techniques->take($activePlayerId, $inkwellId);

                if ($techniqueState) {
                    $nextState = $techniqueState;
                }
            }

            if (!$withTechnique && !$cardIds) {
                throw new VisibleSystemException(cErrorMessage . "(code 11)");
            }
        } else if (!$cardIds) {
            throw new VisibleSystemException(cErrorMessage . "(code 12)");
        }

        if (!$cardIds) {
            return $nextState;
        }

        if (array_any($cardIds, function ($cardId) use ($inkwellId) {
            $card = $this->Cubes->getCard($cardId);
            return $card["location_arg"] !== $inkwellId;
        })) {
            throw new VisibleSystemException(cErrorMessage . "(code 13)");
        }

        if (!$this->Cubes->canTakeCards($activePlayerId, $cardIds)) {
            throw new UserException(clienttranslate("You cannot take these cubes together"));
        };

        foreach ($cardIds as $cardId) {
            $this->Cubes->takeById($activePlayerId, $cardId);
        }

        $this->Cubes->scoreWorkspaceBonuses($activePlayerId, $shape);

        $this->notify->all(
            "message",
            clienttranslate('${player_name} takes ${nbr} cube(s) from the mat'),
            [
                "playerId" => $activePlayerId,
                "nbr" => count($cardIds),
            ]
        );

        return $nextState;
    }

    #[PossibleAction]
    public function actTurnPage(int $activePlayerId, array $args): string
    {
        $this->globals->set(gPerformedAction, true);

        if (empty($args["forcedToTurn"])) {
            $this->globals->set(gPageBonus, true);
        }

        if (!empty($args["canIgnoreSpaces"])) {
            return IgnoreSpaces::class;
        }

        $this->globals->set(gLastTakenShape, null);
        $this->Pages->turn($activePlayerId);

        return ChoosePage::class;
    }

    #[PossibleAction]
    public function actDiscardTechnique(
        int $activePlayerId,
        #[IntParam(min: 1, max: 32)] int $cardId
    ): string {
        $this->globals->set(gPerformedAction, true);
        $this->Workspaces->discardTechnique($activePlayerId, $cardId);
        return $this::class;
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

        $nextState = $Technique->use($activePlayerId);
        if ($nextState) {
            return $nextState;
        }

        return $this::class;
    }

    #[PossibleAction]
    public function actMoveCube(
        int $activePlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): string {
        $this->globals->set(gPerformedAction, true);

        $this->Cubes->validateInStorage($activePlayerId, $cardId);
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

    public function zombie(int $playerId, array $args): string
    {
        if (!empty($args["mustTurn"])) {
            return $this->actTurnPage($playerId, $args);
        }

        $selectableInkwells = $args["selectableInkwells"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwells);
        return $this->actTakeInkwell($playerId, $inkwellId, true, $args,);
    }
}
