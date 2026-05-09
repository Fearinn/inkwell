<?php

$_inkwells = [
    1 => [
        "shape" => "star",
        "minPlayers" => 1,
    ],
    2 => [
        "shape" => "star",
        "minPlayers" => 1,
    ],
    3 => [
        "shape" => "star",
        "minPlayers" => 1,
    ],
    4 => [
        "shape" => "circle",
        "minPlayers" => 1,
    ],
    5 => [
        "shape" => "circle",
        "minPlayers" => 1,
    ],
    6 => [
        "shape" => "circle",
        "minPlayers" => 1,
    ],
    7 => [
        "shape" => "circle",
        "minPlayers" => 1,
    ],
    8 => [
        "shape" => "circle",
        "minPlayers" => 3,
    ],
    9 => [
        "shape" => "circle",
        "minPlayers" => 4,
    ],
    10 => [
        "shape" => "circle",
        "minPlayers" => 5,
    ],
    11 => [
        "shape" => "diamond",
        "minPlayers" => 1,
    ],
    12 => [
        "shape" => "diamond",
        "minPlayers" => 1,
    ],
    13 => [
        "shape" => "diamond",
        "minPlayers" => 1,
    ],
    14 => [
        "shape" => "diamond",
        "minPlayers" => 3,
    ],
    15 => [
        "shape" => "diamond",
        "minPlayers" => 4,
    ],
    16 => [
        "shape" => "diamond",
        "minPlayers" => 5,
    ],
];

$this->INKWELLS = array_map(function ($INKWELL) {
    $shapeToCubes = [
        "star" => 1,
        "circle" => 3,
        "diamond" => 2
    ];

    $shapeToLabels = [
        "star" => clienttranslate('star'),
        "circle" => clienttranslate('circle'),
        "diamond" => clienttranslate('diamond'),
    ];

    $shape = $INKWELL["shape"];
    $INKWELL["cubeAmount"] = $shapeToCubes[$shape];
    $INKWELL["shapeLabel"] = $shapeToLabels[$shape];

    return $INKWELL;
}, $_inkwells);
