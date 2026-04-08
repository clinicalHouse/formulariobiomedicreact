<?php
// Mostrar todos los errores para depuración
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Datos de conexión a la base de datos
$servername = "localhost";
$database = "u528159717_formulariobiom";
$username = "u528159717_biomedica";
$password = "Sistemas24@";

// Crear la conexión usando un bloque try-catch para mejor manejo de errores
try {
    // Crear la conexión
    $conn = new mysqli($servername, $username, $password, $database);

    // Verificar si hubo un error en la conexión
    if ($conn->connect_error) {
        throw new Exception("Error de conexión: " . $conn->connect_error);
    }

    // Si llegamos aquí, la conexión fue exitosa
    //echo "Conexión exitosa a la base de datos";
} catch (Exception $e) {
    // Manejo de error en caso de fallo en la conexión
    error_log($e->getMessage());  // Registrar error en los logs del servidor
    echo "Hubo un problema al conectar con la base de datos. Por favor, intenta más tarde.";
    exit; // Detener ejecución si no hay conexión
}
?>
