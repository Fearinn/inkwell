<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\turn;

use Bga\GameFramework\Actions\Types\IntParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\Games\Inkwell\components\inkwells\Inkwells;
use Bga\Games\Inkwell\Game;

class TakeInkwell extends GameState
{
    protected readonly Inkwells $Inkwells;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 5,
            type: StateType::MULTIPLE_ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} must take an inkwell'),
            descriptionMyTurn: clienttranslate('${you} must take an inkwell'),
        );

        $this->Inkwells = new Inkwells($this->game);
    }

    public function getArgs(): array
    {
        $selectableInkwellsIds = $this->Inkwells->getNonEmptyIds();

        return [
            "selectableInkwellsIds" => $selectableInkwellsIds,
        ];
    }

    #[PossibleAction]
    public function actTakeInkwell(
        int $activePlayerId,
        #[IntParam(min: 1, max: 16)] int $inkwellId,
        array $args
    ): string {
        $selectableInkwellsIds = $args["selectableInkwellsIds"];

        if (!array_key_exists($inkwellId, $selectableInkwellsIds)) {
            throw new UserException(cErrorMessage . "(code 4)");
        }

        $this->Inkwells->take($activePlayerId, $inkwellId);
        return TakeInkwell::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableInkwellsIds = $args["selectableInkwellsIds"];
        $inkwellId = $this->getRandomZombieChoice($selectableInkwellsIds);
        return $this->actTakeInkwell($playerId, $inkwellId, $args);
    }
}
