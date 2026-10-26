<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\StateType;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\EndScore;
use Bga\Games\Inkwell\States\solo\MonkTurn;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class BetweenTurns extends \Bga\GameFramework\States\GameState
{
    protected readonly Inkwells $Inkwells;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 90,
            type: StateType::GAME,
        );

        $this->Inkwells = new Inkwells($this->game);
    }

    public function onEnteringState(): string
    {
        $players = $this->game->loadPlayersBasicInfos();

        $allFinished = array_all(
            $players,
            function ($player, $playerId) {
                return $this->game->getPlayerLevel($playerId) === 4;
            }
        );

        if ($allFinished) {
            return EndScore::class;
        }

        $this->globals->set(gUndo, false);
        $this->globals->set(gPerformedAction, false);
        $this->globals->set(gTookFromMat, false);
        $this->globals->set(gExtraCircleTurn, false);
        $this->globals->set(gPageBonus, false);
        $this->globals->set(tBlockedTechnique, null);
        $this->globals->set(tLastTakenColors, []);
        $this->globals->set(tLastUsedTechniques, []);

        $prevState = $this->globals->get(gPrevState);

        $playerId = $prevState === statePlaceAbbotBonus
            ? $this->globals->get(gNextPlayer)
            : $this->game->activeNextPlayer();      
            
        $this->gamestate->changeActivePlayer($playerId);
        $this->globals->set(gPrevState, null);
        $this->globals->set(gNextPlayer, $playerId);

        $nextState = $this->Inkwells->refill();

        if (!$nextState) {
            $nextState = PlayerTurn::class;

            if ($this->game->getPlayerCount() === 1) {
                $monkTurn = !$this->globals->get(gMonkTurn);
                $this->globals->set(gMonkTurn, $monkTurn);

                if ($monkTurn) {
                    $nextState = MonkTurn::class;
                }
            }
        }

        return $nextState;
    }
}
