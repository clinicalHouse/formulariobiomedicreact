<?php
// Conexión a la base de datos
$servername = "localhost"; // o el nombre del servidor de tu base de datos
$username = "u528159717_biomedica"; // tu usuario de la base de datos
$password = "Sistemas24@"; // tu contraseña de la base de datos
$dbname = "u528159717_formulariobiom"; // el nombre de tu base de datos

$conn = new mysqli($servername, $username, $password, $dbname);

// Verificar la conexión
if ($conn->connect_error) {
    die("Conexión fallida: " . $conn->connect_error);
}

// Nueva contraseña encriptada
$nueva_contraseña = '5678'; // Cambia esto por la nueva contraseña deseada
$hashedPassword = password_hash($nueva_contraseña, PASSWORD_DEFAULT);

// Actualizar la contraseña en la base de datos para el usuario PRUEBA2
$sql = "UPDATE usuarios SET password = ? WHERE username = 'PRUEBA2'";
$stmt = $conn->prepare($sql);
$stmt->bind_param("s", $hashedPassword);

if ($stmt->execute()) {
    echo "Contraseña actualizada correctamente.";
} else {
    echo "Error al actualizar la contraseña: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>
