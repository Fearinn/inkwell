<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\setup;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\Actions\Types\StringParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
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
            descriptionMyTurn: clienttranslate('You must place ${nbr} common cube(s) on your page'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(?int $currentPlayerId): array
    {
        if (!$currentPlayerId) {
            return [];
        }

        return [
            "nbr" => $this->Cubes->countCardsInLocation("hand", $currentPlayerId),
        ];
    }

    #[PossibleAction]
    public function actPlaceCube(
        int $currentPlayerId,
        #[IntParam(min: 1, max: 170)] int $cardId,
        #[IntParam(min: 1, max: 24)] int $spaceId,
    ): void {
        $this->Cubes->place($currentPlayerId, $cardId, $spaceId);
        $this->gamestate->setPlayerNonMultiactive($currentPlayerId, Setup::class);
    }

    public function zombie(int $playerId): void {}
}
