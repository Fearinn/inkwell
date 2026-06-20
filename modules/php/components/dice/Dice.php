<?php

namespace Bga\Games\Inkwell\components\dice;

use Bga\Games\Inkwell\components\Cards;
use Bga\Games\Inkwell\components\techniques\Techniques;
use Bga\Games\Inkwell\Game;

class Dice extends Cards
{
    protected readonly Techniques $Techniques;

    public function __construct(Game $game)
    {
        parent::__construct($game, $game->dice_cards, "dice");
        $this->cardFields .= ", `face`";

        $this->Techniques = new Techniques($this->game);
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

    public function roll(int $playerId): int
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

        return $this->moveBy($playerId, $face);
    }

    private function getDiceInkwell(): int
    {
        $sql = "SELECT `card_location_arg` FROM {$this->dbTable} WHERE card_id=1";
        return $this->game->getUniqueValueFromDB($sql);
    }

    private function moveBy(int $playerId, int $face): int
    {
        $currentInkwellId = $this->getDiceInkwell();
        $newInkwellId = $currentInkwellId + $face;

        if ($newInkwellId > 16) {
            $newInkwellId -= 16;
        }

        if (
            $newInkwellId >= 11 &&
            $this->Techniques->countCardsInLocation("solo") === 2
        ) {
            $newInkwellId = 1;
        }

        $this->game->DbQuery("UPDATE {$this->dbTable} SET card_location_arg={$newInkwellId}");
        $dice = $this->getDice();

        $this->bga->notify->all(
            "moveDice",
            "",
            [
                "playerId" => $playerId,
                "dice" => $dice,
            ]
        );

        return $newInkwellId;
    }

    public function getGamedatas(): array
    {
        return [
            "dice" => $this->getDice(),
        ];
    }
}
