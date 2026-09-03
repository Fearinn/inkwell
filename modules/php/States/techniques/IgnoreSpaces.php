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
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\ChoosePage;
use Bga\Games\Inkwell\States\turn\PlaceCubes;
use Bga\Games\Inkwell\States\turn\PlayerTurn;

class IgnoreSpaces extends GameState
{
    protected readonly Cubes $Cubes;
    protected readonly Pages $Pages;
    protected readonly Techniques $Techniques;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 16,
            type: StateType::ACTIVE_PLAYER,
            description: clienttranslate('${actplayer} may ignore up to ${nbr} empty spaces'),
            descriptionMyTurn: clienttranslate('${you} may ignore up to ${nbr} empty spaces'),
        );

        $this->Cubes = new Cubes($this->game);
        $this->Pages = new Pages($this->game);
        $this->Techniques = new Techniques($this->game);
    }
    public function getArgs(int $activePlayerId): array
    {
        $emptySpaces = $this->Cubes->getEmptySpaces($activePlayerId);

        $PAGE = $this->Pages->getPlayerPage($activePlayerId);
        $SPACES = $PAGE["spaces"];

        $selectableSpaces = array_filter(
            $emptySpaces,
            function ($spaceId) use ($SPACES) {
                $SPACE = $SPACES[$spaceId];
                return $SPACE["illustrationId"] !== 0;
            }
        );

        $techniqueCards = $this->Techniques->getUsableCards($activePlayerId, "passive");
        $nbr = 2 * count($techniqueCards);

        return [
            "nbr" => $nbr,
            "selectableSpaces" => array_values($selectableSpaces),
        ];
    }

    #[PossibleAction]
    public function actIgnoreSpaces(
        int $activePlayerId,
        array $args,
        #[IntArrayParam(max: 4)] array $spaceIds = [],
    ): string {
        $nbr = $args["nbr"];
        $selectableSpaces = $args["selectableSpaces"];

        if (count($spaceIds) > $nbr) {
            throw new VisibleSystemException(cErrorMessage . "(code 16)");
        }

        foreach ($spaceIds as $spaceId) {
            if (!in_array($spaceId, $selectableSpaces)) {
                throw new VisibleSystemException(cErrorMessage . "(code 17)");
            }
        }

        $this->Pages->turn($activePlayerId, $spaceIds);
        return ChoosePage::class;
    }

    #[PossibleAction]
    #[CheckAction(false)]
    public function actUndoTurn(): string
    {
        $PlayerTurn = new PlayerTurn($this->game);
        return $PlayerTurn->actUndoTurn();
    }

    public function zombie(int $playerId, array $args): string
    {
        $selectableSpaces = $args["selectableSpaces"];
        $spaceIds = array_slice($selectableSpaces, 0, count($selectableSpaces));
        return $this->actIgnoreSpaces($playerId, $args, $spaceIds);
    }
}
