<?php

declare(strict_types=1);

namespace Bga\Games\Inkwell\States\solo;

use Bga\GameFramework\StateType;
use Bga\GameFramework\States\GameState;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\dice\Dice;
use Bga\Games\Inkwell\components\pages\Pages;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\States\turn\BetweenTurns;

class MonkTurn extends GameState
{
    protected readonly Pages $Pages;
    protected readonly Cubes $Cubes;
    protected readonly Techniques $Techniques;
    protected readonly array $INKWELLS;

    function __construct(
        protected Game $game,
    ) {
        parent::__construct(
            $game,
            id: 20,
            type: StateType::GAME,
            description: "Rolling and moving the die...",
        );

        $this->Pages = new Pages($this->game);
        $this->Techniques = new Techniques($this->game);
        $this->Cubes = new Cubes($this->game);
        $this->INKWELLS = $this->game->INKWELLS;
    }

    public function onEnteringState(): string
    {
        $Dice = new Dice($this->game);
        $inkwellId = $Dice->roll();

        $shape = $this->INKWELLS[$inkwellId]["shape"];
        $this->globals->set(gLastTakenShape, $shape);

        $cubeCards = $this->Cubes->getCardsInLocation("board", $inkwellId);

        if ($cubeCards) {
            $cubeCardIds = array_column($cubeCards, "id");
            $this->Cubes->discard($cubeCardIds);

            $this->notify->all(
                "discardCubes",
                clienttranslate('Brother Dicelius discards ${nbr} cubes from an inkwell'),
                [
                    "cards" => $cubeCards,
                    "nbr" => count($cubeCards),
                ],
            );
        }

        $techniqueCard = $this->Techniques->moveStrayCard("board", "solo", $inkwellId);

        if ($techniqueCard) {
            $this->notify->all(
                "takeTechniqueSolo",
                clienttranslate('Brother Dicelius takes a technique card'),
                [
                    "card" => $techniqueCard,
                ],
            );
        }

        $this->globals->get(gMonkTurn, false);
        return BetweenTurns::class;
    }
}
