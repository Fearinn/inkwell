<?php

namespace Bga\Games\Inkwell\components\cubes;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;

class Cubes extends Cards
{
    protected readonly Game $game;
    protected readonly array $INKWELLS;
    protected readonly array $COLORS;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->cube_cards, "cube");
        $this->INKWELLS = $this->game->INKWELLS;
        $this->COLORS = $this->game->COLORS;
    }

    public function setup(): void
    {
        $cards = [];
        foreach ($this->COLORS as $colorId => $color) {
            if ($colorId === 6) {
                break;
            }

            $cards[] = [
                "type" => "normal",
                "type_arg" => $colorId,
                "nbr" => 30
            ];
        }

        $this->deck->createCards($cards);
        $this->deck->shuffle("deck");

        $playerCount = $this->game->getPlayerCount();
        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($playerCount < $INKWELL["minPlayers"]) {
                continue;
            }

            $this->deck->pickCardsForLocation(
                $INKWELL["cubeAmount"],
                "deck",
                "board",
                $inkwellId
            );
        }
    }

    public function getGamedatatas(): array
    {
        return [
            "COLORS" => $this->COLORS,
            "publicCubeCards" => $this->getPublic(),
        ];
    }
}
