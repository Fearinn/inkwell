<?php

namespace Bga\Games\Inkwell\components\dice;

use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\cubes\Cubes;
use Bga\Games\Inkwell\components\techniques\Techniques;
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
            clienttranslate('The monk rolls a ${face}'),
            [
                "dice" => $this->getDice(),
                "face" => $face,
            ]
        );

        return $this->moveBy($face);
    }

    private function moveBy(int $face): int
    {
        $prevInkwellId = $this->getDiceInkwell();
        $inkwellId = $prevInkwellId + $face;

        if ($inkwellId > 16) {
            $inkwellId -= 16;
        }

        $Techniques = new Techniques($this->game);

        if (
            $inkwellId >= 11 &&
            $Techniques->countCardsInLocation("solo") === 2
        ) {
            $inkwellId = 1;
        }

        $this->game->DbQuery("UPDATE {$this->dbTable} SET `card_location_arg`={$inkwellId}");
        $dice = $this->getDice();

        $this->bga->notify->all(
            "moveDice",
            "",
            [
                "dice" => $dice,
            ]
        );

        return $inkwellId;
    }

    private function getDiceInkwell(): int
    {
        $sql = "SELECT `card_location_arg` FROM {$this->dbTable} WHERE card_id=1";
        return $this->game->getUniqueValueFromDB($sql);
    }

    public function getGamedatas(): array
    {
        return [
            "dice" => $this->getDice(),
        ];
    }
}
