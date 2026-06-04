<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class TakeExtraCommon extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 12,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take two common cubes from the mat'),
            descriptionMyTurn: clienttranslate('${you} may take two common cubes from the mat'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        return [
            "selectableCubeCards" => $this->Cubes->getSelectableCards($activePlayerId, false),
        ];
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 1, max: 2)] array $cardIds,
    ): string {
        if (count($cardIds) > 2) {
            throw new VisibleSystemException(cErrorMessage . "(code 8)");
        }

        if ($cardIds[0] === $cardIds[1]) {
            throw new VisibleSystemException(cErrorMessage . "(code 9)");
        }

        foreach ($cardIds as $cardId) {
            $this->Cubes->takeById($activePlayerId, $cardId);
        }

        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $this->game->checkPossibleAction("actUndoTurn");
        $this->game->undoRestorePoint();
        return PlayerTurn::class;
    }

    #[PossibleAction]
    public function actSkip(): string
    {
        $this->game->checkPossibleAction("actSkip");
        return PlaceCubes::class;
    }

    public function zombie(int $playerId, array $args): string
    {
        $cards = $this->Cubes->getSelectableCards($playerId, false);
        $cardIds = array_column($cards, "id");
        shuffle($cardIds);

        return $this->actTakeCubes($playerId, array_splice($cardIds, 0, 2));
    }
}
