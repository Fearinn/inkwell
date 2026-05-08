<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;

class Setup extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 2,
            type: StateType::MULTIPLE_ACTIVE_PLAYER,
            initialPrivate: 3,
            description: clienttranslate('Other player(s) must set up'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function onEnteringState(): void
    {
        $this->gamestate->unsetPrivateStateForAllPlayers();
        $this->gamestate->setAllPlayersMultiactive();
        $this->gamestate->initializePrivateStateForAllActivePlayers();
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoSetup(int $currentPlayerId): void
    {
        $this->game->checkPossibleAction("actUndoSetup");
        $cards = $this->Cubes->moveAllCardsInLocation("page", "hand", $currentPlayerId, $currentPlayerId);

        $this->notify->all(
            "undoSetup",
            "",
            [
                "playerId" => $currentPlayerId,
                "cards" => $cards,
            ]
        );

        $this->gamestate->setPlayersMultiactive([$currentPlayerId], "");
        $this->gamestate->nextPrivateState($currentPlayerId, ChooseSide::class);
    }
}
