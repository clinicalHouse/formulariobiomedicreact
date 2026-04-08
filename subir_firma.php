<?php
// Configuración de la base de datos
$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

// Crear conexión
$conn = new mysqli($servername, $username, $password, $dbname);

// Verificar conexión
if ($conn->connect_error) {
    die("Error de conexión: " . $conn->connect_error);
}

// Obtener el ID del formulario desde el formulario HTML
$id = $_POST['id'];

// Carpeta de destino para las imágenes
$target_dir = "uploads/";

// Obtener información sobre el archivo subido
$target_file = $target_dir . uniqid() . "_" . basename($_FILES["firma"]["name"]);
$uploadOk = 1;
// ... (resto de las validaciones)

// Si todo está bien, subir el archivo
if ($uploadOk == 1) {
    if (move_uploaded_file($_FILES["firma"]["tmp_name"], $target_file)) {
        echo "El archivo ". basename($_FILES["firma"]["name"]). " ha sido subido. Imagen guardada en la base de datos";

        // Preparar y ejecutar la consulta SQL para actualizar la base de datos
        $sql = "UPDATE formulario_parte1 SET supervisor_firma = ? WHERE id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("si", $target_file, $id);

        if ($stmt->execute()) {
            echo "<p>Imagen guardada en la base de datos</p>";
            // Mostrar la imagen para verificar
            $ruta_completa = "https://formulariobiomedica.clinicalhouse.co/uploads/" . $target_file;
            echo "<img src='$ruta_completa' alt='Firma'>";

            // Agregar un botón personalizado con Bootstrap (opcional)
            echo '<a href="dashboard.html" class="btn btn-primary">Volver al Dashboard</a>';
        } else {
            echo "Error al guardar la imagen en la base de datos: " . $stmt->error;
            // **Registrar el error en un log para análisis posterior**
            error_log("Error al actualizar la base de datos: " . $stmt->error);
        }

        $stmt->close();
    } else {
        echo "Error al subir el archivo.";
    }
} else {
    echo "La subida del archivo ha fallado.";
}

$conn->close();
?>