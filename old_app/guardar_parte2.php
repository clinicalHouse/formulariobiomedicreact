<?php
header('Content-Type: application/json');

// Conexión a la base de datos
$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

$conn = new mysqli($servername, $username, $password, $dbname);

// Verificar la conexión
if ($conn->connect_error) {
    die(json_encode(['success' => false, 'message' => 'Conexión fallida a la base de datos']));
}

// Obtener datos desde el JavaScript
$data = json_decode(file_get_contents('php://input'), true);
$id = $data['id'];
$observaciones = $data['observaciones'];
$firma = $data['firma'];

// Actualizar el formulario en la base de datos
$sql = "UPDATE formularios SET observaciones = ?, firma_supervisor = ?, estado = 'COMPLETADO', revisado_por = 'supervisor' WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ssi", $observaciones, $firma, $id);

if ($stmt->execute()) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'message' => 'Error al actualizar en la base de datos']);
}

$stmt->close();
$conn->close();
?>
