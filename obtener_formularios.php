<?php
header('Content-Type: application/json');
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();

if (!isset($_SESSION['user_id'])) {
    echo json_encode([
        'error' => 'Usuario no autenticado',
        'session_data' => $_SESSION,
        'session_status' => session_status()
    ]);
    exit;
}

$supervisor_id = $_SESSION['user_id'];

// Información de conexión a la base de datos
$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    echo json_encode(['error' => 'Error en la conexión a la base de datos: ' . $conn->connect_error]);
    exit;
}

// Consultar las áreas supervisadas por el usuario
$areas_supervisadas = [];

// Verificar si el usuario es un supervisor específico
if ($supervisor_id == 122) {
    $areas_supervisadas = [
        'Consultorio 1',
        'Consultorio 2',
        'Consultorio 4',
        'Consultorio 5',
        'Consultorio 6',
        'Consultorio 7',
        'Plan Canguro'
    ];
} elseif ($supervisor_id == 130) {
    $areas_supervisadas = [
        'Consultorio 1',
        'Consultorio 2',
        'Consultorio 4',
        'Consultorio 5',
        'Consultorio 6',
        'Consultorio 7',
        'Rehabilitacion'
        
    ];
} elseif ($supervisor_id == 131) {
    $areas_supervisadas = [
        'Consultorio 1',
        'Consultorio 2',
        'Consultorio 4',
        'Consultorio 5',
        'Consultorio 6',
        'Consultorio 7',
        'Plan Canguro'
    ];
    
} elseif ($supervisor_id == 2) {
    $areas_supervisadas = [
        'Consultorio 1',
        'Consultorio 2',
        'Consultorio 4',
        'Consultorio 5',
        'Consultorio 6',
        'Consultorio 7',
        'Plan Canguro'
    ];
} elseif ($supervisor_id == 171) {
    $areas_supervisadas = [
        'Consultorio 1',
        'Consultorio 2',
        'Consultorio 4',
        'Consultorio 5',
        'Consultorio 6',
        'Consultorio 7',
        'Plan Canguro'
    ];
    
    
} else {
    // Obtener las áreas del supervisor normal desde la base de datos
    $sql_areas = "SELECT area FROM usuarios WHERE id = ?";
    $stmt_areas = $conn->prepare($sql_areas);
    $stmt_areas->bind_param("i", $supervisor_id);
    $stmt_areas->execute();
    $result_areas = $stmt_areas->get_result();

    if ($row = $result_areas->fetch_assoc()) {
        $areas_supervisadas = explode(',', $row['area']); // Asume que las áreas están en un formato separado por comas
    }

    $stmt_areas->close();
}

// Depuración: Imprimir las áreas supervisadas
file_put_contents('debug.log', "Áreas supervisadas por el usuario $supervisor_id: " . implode(', ', $areas_supervisadas) . "\n", FILE_APPEND);

// Si no hay áreas supervisadas, devolver una respuesta vacía
if (empty($areas_supervisadas)) {
    echo json_encode([]);
    $conn->close();
    exit;
}

// Construir la consulta para obtener formularios basados en las áreas supervisadas
$placeholders = implode(',', array_fill(0, count($areas_supervisadas), '?'));
$sql = "
    SELECT 
        formulario_parte1.id,
        formulario_parte1.fecha,
        usuarios.username AS responsable,
        areas.nombre_area,
        formulario_parte1.aseo_rutinario,
        formulario_parte1.estado
    FROM formulario_parte1
    LEFT JOIN usuarios ON formulario_parte1.responsable = usuarios.id
    LEFT JOIN areas ON formulario_parte1.area_id = areas.id
    WHERE areas.nombre_area IN ($placeholders)
    ORDER BY 
        (CASE WHEN formulario_parte1.estado = 'PENDIENTE' THEN 1 ELSE 2 END),
        formulario_parte1.fecha DESC";

$stmt = $conn->prepare($sql);
if ($stmt === false) {
    echo json_encode(['error' => 'Error en la preparación de la consulta: ' . $conn->error]);
    exit;
}

$stmt->bind_param(str_repeat('s', count($areas_supervisadas)), ...$areas_supervisadas);
$stmt->execute();
$result = $stmt->get_result();

$formularios = [];
while ($row = $result->fetch_assoc()) {
    $formularios[] = $row;
}

// Depuración: Imprimir los formularios obtenidos
file_put_contents('debug.log', "Formularios obtenidos: " . json_encode($formularios) . "\n", FILE_APPEND);

$stmt->close();
$conn->close();

// Respuesta con formularios
echo json_encode($formularios);
?>