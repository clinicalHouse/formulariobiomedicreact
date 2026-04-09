<?php
include 'conexion.php';

if (isset($_POST['nombre_area'])) {
    $nombre_area = $_POST['nombre_area'];

    // Insertar el nuevo área
    $stmt = $conn->prepare("INSERT INTO areas (nombre_area) VALUES (?)");
    $stmt->bind_param("s", $nombre_area);
    
    if ($stmt->execute()) {
        // Devolver el ID del nuevo área
        echo $conn->insert_id;
    } else {
        echo "error";
    }

    $stmt->close();
    $conn->close();
}
?>
