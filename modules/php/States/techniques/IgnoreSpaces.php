<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class IgnoreSpaces extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 16,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may ignore up to 2 empty spaces'),
            descriptionMyTurn: clienttranslate('${you} may ignore up to 2 empty spaces'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
    }
    public function getArgs(int $activePlayerId): array
    {
        $selectableSpaces = $this->Cubes->getEmptySpaces($activePlayerId);

        return [
            "selectableSpaces" => $selectableSpaces,
        ];
    }

    #[PossibleAction]
    public function actIgnoreSpaces(
        int $activePlayerId,
        #[IntArrayParam(min: 1, max: 2)] array $spaceIds,
    ): string {
        $this->Pages->turn($activePlayerId, $spaceIds);
        return self::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlaceCubes = new PlaceCubes($this->game);
        return $PlaceCubes->actUndoTurn();
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableSpaces = $args["selectableSpaces"];
        $spaceIds = array_slice($selectableSpaces, 0, count($selectableSpaces));
        return $this->actIgnoreSpaces($playerId, $spaceIds);
    }
}
