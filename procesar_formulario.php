<?php
// Incluir archivo de conexión
include 'conexion.php';

// Mostrar el contenido de $_POST para depurar
echo "<pre>";
print_r($_POST);
echo "</pre>";

// Verificar si los formularios se enviaron
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Validación de datos
    if (empty($_POST['fecha']) || empty($_POST['nombre_responsable'])) {
        echo "Por favor, completa todos los campos obligatorios.";
        exit;
    }

    // Recibir datos del primer formulario
    $fecha = $_POST['fecha'];
    $nombre_responsable = $_POST['nombre_responsable'];
    $aseo_rutinario = $_POST['aseo_rutinario'];

    // Verificar si es el primer o segundo formulario
    if (isset($_POST['observaciones']) && isset($_FILES['firma'])) {
        // Datos del supervisor
        $observaciones = $_POST['observaciones'];

        // Manejar la subida de la firma
        $target_dir = "uploads/";
        $target_file = $target_dir . uniqid() . "_" . basename($_FILES["firma"]["name"]);
        $uploadOk = 1;
        $imageFileType = strtolower(pathinfo($target_file, PATHINFO_EXTENSION));

        if ($uploadOk == 0) {
            echo "Lo sentimos, tu archivo no se pudo subir.";
        } else {
            if (move_uploaded_file($_FILES["firma"]["tmp_name"], $target_file)) {
                $firma = $target_file;
            } else {
                echo "Error al subir el archivo.";
            }
        }

        // Insertar segunda parte del formulario
        $sql = "INSERT INTO formulario_parte1 (supervisor_observaciones, supervisor_firma, estado) VALUES (?, ?, 'COMPLETADO')";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("ss", $observaciones, $firma);
        if ($stmt->execute()) {
            echo "Segunda parte del formulario guardada exitosamente.";
        } else {
            echo "Error al guardar: " . $conn->error;
        }
    } else {
        // Insertar primera parte del formulario
        $sql = "INSERT INTO formulario_parte1 (fecha, responsable, aseo_rutinario) VALUES (?, ?, ?)";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("sss", $fecha, $nombre_responsable, $aseo_rutinario);
        if ($stmt->execute()) {
            echo "Primera parte del formulario guardada exitosamente.";
        } else {
            echo "Error al guardar: " . $conn->error;
        }
    }

    $stmt->close();
    $conn->close();

    // Redirigir a otra página después de guardar los datos
    header('Location: dashboard.html');
    exit;
}
?>
