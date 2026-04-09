<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap/app_config.php';

$config = app_config();

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

error_reporting(E_ALL);
ini_set('display_errors', $config['app_debug'] ? '1' : '0');

try {
    $conn = new mysqli(
        $config['db']['host'],
        $config['db']['username'],
        $config['db']['password'],
        $config['db']['database'],
        $config['db']['port']
    );
    $conn->set_charset($config['db']['charset']);
} catch (Throwable $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo $config['app_debug']
        ? 'Error de conexión: ' . $e->getMessage()
        : 'Hubo un problema al conectar con la base de datos. Por favor, intenta más tarde.';
    exit;
}
