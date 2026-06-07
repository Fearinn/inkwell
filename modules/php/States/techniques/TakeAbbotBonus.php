<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\techniques;

use Bga\GameFramework\Actions\CheckAction;
use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\GameFramework\VisibleSystemException;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\techniques\PlaceExtraCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;
use Bga\Games\Inkwell\States\turn\PlaceCubes;

class TakeAbbotBonus extends GameState
{
    protected readonly Cubes $Cubes;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 14,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may take a common cube from the bag'),
            descriptionMyTurn: clienttranslate('${you} may take a common cube from the bag'),
        );

        $this->Cubes = new Cubes($this->game);
    }

    public function getArgs(int $activePlayerId): array
    {
        $selectableColors = $this->Cubes->getSelectableColors($activePlayerId);

        return [
            "selectableColors" => $selectableColors,
        ];
    }

    #[PossibleAction]
    public function actTakeCubes(
        int $activePlayerId,
        #[IntArrayParam(min: 1, max: 2)] array $cardsIds,
    ): string {
        if (count($cardsIds) > 2) {
            throw new VisibleSystemException(cErrorMessage . "(code 8)");
        }

        if ($cardsIds[0] === $cardsIds[1]) {
            throw new VisibleSystemException(cErrorMessage . "(code 9)");
        }

        if (!$this->Cubes->canTakeCards($activePlayerId, $cardsIds)) {
            throw new UserException(clienttranslate("You cannot take these cubes together"));
        };

        foreach ($cardsIds as $cardId) {
            $this->Cubes->takeById($activePlayerId, $cardId);
        }

        return PlaceExtraCubes::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlaceCubes = new PlaceCubes($this->game);
        return $PlaceCubes->actUndoTurn();
    }

    #[PossibleAction]
    public function actSkip(): string
    {
        $this->game->checkPossibleAction("actSkip");
        return PlaceCubes::class;
    }

    public function zombie(int $playerId): string
    {
        $cards = $this->Cubes->getSelectableCards($playerId, false);
        $cardsIds = array_column($cards, "id");
        shuffle($cardsIds);

        return $this->actTakeCubes($playerId, array_slice($cardsIds, 0, 2));
    }
}
