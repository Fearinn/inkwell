<?php

namespace Bga\Games\Inkwell\components\techniques;

use Bga\Games\Inkwell\Game;
use Bga\Games\Inkwell\components\Cards;

class Techniques extends Cards
{
    protected readonly Game $game;
    protected readonly array $INKWELLS;
    protected readonly array $TECHNIQUES;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->technique_cards, "technique");
        $this->INKWELLS = $this->game->INKWELLS;
        $this->TECHNIQUES = $this->game->TECHNIQUES;
    }

    public function setup(): void
    {
        $cards = [];
        $playerCount = $this->game->getPlayerCount();

        foreach ($this->TECHNIQUES as $techniqueId => $TECHNIQUE) {
            $cards[] = [
                "type" => "",
                "type_arg" => $techniqueId,
                "nbr" => $TECHNIQUE["nbr"]
            ];
        }

        $this->deck->createCards($cards);
        $this->deck->shuffle("deck");

        foreach ($this->INKWELLS as $inkwellId => $INKWELL) {
            if ($INKWELL["shape"] === "diamond" && $playerCount >= $INKWELL["minPlayers"]) {
                $this->pickCardForLocation("deck", "board", $inkwellId);
            }
        }
    }

    public function getGamedatatas(): array
    {
        return [
            "TECHNIQUES" => $this->TECHNIQUES,
            "publicTechniqueCards" => $this->getPublic(),
        ];
    }
}
