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
        $commonCards = [];
        $playerCount = $this->game->getPlayerCount();

        foreach ($this->COLORS as $colorId => $color) {
            if ($colorId > 5) {
                break;
            }

            $commonCards[] = [
                "type" => "common",
                "type_arg" => $colorId,
                "nbr" => 30
            ];
        }

        $this->deck->createCards($commonCards);
        $this->deck->shuffle("deck");
        $this->deck->createCards([["type" => "gold", "type_arg" => 6, "nbr" => 20]], "gold");

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($playerCount < $INKWELL["minPlayers"]) {
                continue;
            }

            $this->pickCardsForLocation(
                $INKWELL["cubeAmount"],
                $INKWELL["shape"] === "star" ? "gold" : "deck",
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
