<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

api_handle_cors();

api_json([
    'ok' => true,
    'service' => 'formulariobiomedicreact-api',
    'version' => 'v1',
    'endpoints' => [
        'POST /api/v1/auth/login',
        'GET /api/v1/inventario',
        'GET /api/v1/inventario/{id}',
    ],
]);
