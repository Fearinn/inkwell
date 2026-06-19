<?php

namespace Bga\Games\Inkwell\components\dice;

use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\Game;

class Dice extends Cards
{
    public function __construct(Game $game)
    {
        parent::__construct($game, $game->dice_cards, "dice");
        $this->cardFields .= ", `face`";
    }

    public function setup(): void
    {
        if ($this->game->getPlayerCount() > 1) {
            return;
        }

        $dice = ["type" => "", "type_arg" => 0, "nbr" => 1];
        $this->deck->createCards([$dice], "board", 1);
    }

    public function getDice(): ?array
    {
        return $this->game->getPlayerCount() === 1 ? $this->getCard(1) : null;
    }

    public function roll(): int
    {
        $face = bga_rand(1, 6);
        $this->game->DbQuery("UPDATE {$this->dbTable} SET `face`={$face} WHERE card_id=1");

        $this->bga->notify->all(
            "rollDice",
            clienttranslate('The monk rolls a ${faceLabel}'),
            [
                "dice" => $this->getDice(),
                "faceLabel" => $face,
            ]
        );

        return $face;
    }

    public function getGamedatas(): array
    {
        return [
            "dice" => $this->getDice(),
        ];
    }
}
