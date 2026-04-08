<?php
$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

// Crear conexión
$conn = new mysqli($servername, $username, $password, $dbname);

// Comprobar conexión
if ($conn->connect_error) {
    die("Conexión fallida: " . $conn->connect_error);
}

// Preparar y enlazar
$stmt = $conn->prepare("INSERT INTO formulariobiomedica (fecha, nombre_responsable, aseo_rutinario) VALUES (?, ?, ?)");
$stmt->bind_param("sss", $fecha, $nombre_responsable, $aseo_rutinario);

// Establecer parámetros y ejecutar
$fecha = $_POST['fecha'];
$nombre_responsable = $_POST['nombre_responsable'];
$aseo_rutinario = implode(",", $_POST['aseo_rutinario']); // Combina los valores seleccionados

$stmt->execute();

echo "Formulario guardado correctamente";

$stmt->close();
$conn->close();
?>