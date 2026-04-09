<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Verificar si el usuario ha iniciado sesión
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

$usuario_id = $_SESSION['user_id'];

$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

// Crear conexión a la base de datos
$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    die("Error en la conexión a la base de datos: " . $conn->connect_error);
}

// Verificar si se recibió un ID de formulario
if (isset($_GET['id'])) {
    $id = intval($_GET['id']);

    // Obtener los datos del formulario
    $stmt = $conn->prepare("SELECT * FROM formulario_parte1 WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $formulario = $result->fetch_assoc();
    } else {
        echo "Formulario no encontrado.";
        exit;
    }

    // Obtener la última firma del usuario desde la tabla 'firmas'
    $stmt_firma = $conn->prepare("SELECT ruta_firma FROM firmas WHERE usuario_id = ? ORDER BY created_at DESC LIMIT 1");
    $stmt_firma->bind_param("i", $usuario_id);
    $stmt_firma->execute();
    $result_firma = $stmt_firma->get_result();
    $firma_usuario = $result_firma->num_rows > 0 ? $result_firma->fetch_assoc()['ruta_firma'] : null;
} else {
    echo "Error: Parámetro 'id' del formulario faltante en la URL.";
    exit;
}

// Procesar la actualización del formulario (si se envió el formulario)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $observaciones = $_POST['supervisor_observaciones'];
    $firma_path = $firma_usuario;

    if (isset($_FILES['firma']) && $_FILES['firma']['error'] === UPLOAD_ERR_OK) {
        $target_dir = "uploads/";
        $target_file = $target_dir . uniqid() . "_" . basename($_FILES["firma"]["name"]);
        if (move_uploaded_file($_FILES["firma"]["tmp_name"], $target_file)) {
            $stmt_insert_firma = $conn->prepare("INSERT INTO firmas (usuario_id, ruta_firma) VALUES (?, ?)");
            $stmt_insert_firma->bind_param("is", $usuario_id, $target_file);
            $stmt_insert_firma->execute();
            $stmt_insert_firma->close();
            $firma_path = $target_file;
        }
    }

    // Actualizar el formulario con las observaciones, firma y cambiar el estado a COMPLETADO
    $stmt_update = $conn->prepare("UPDATE formulario_parte1 SET supervisor_observaciones = ?, supervisor_firma = ?, estado = 'COMPLETADO' WHERE id = ?");
    $stmt_update->bind_param("ssi", $observaciones, $firma_path, $id);

    if ($stmt_update->execute()) {
        header("Location: dashboard.php");
        exit;
    } else {
        echo "Error al actualizar el formulario: " . $stmt_update->error;
    }

    $stmt_update->close();
}

$conn->close();
?>

<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Editar Formulario</title>
    <link rel="stylesheet" href="css/styles.css"> 
</head>
<body>
    <div class="form-container">
        <h1>Editar Formulario</h1>
        <form method="post" action="editar_formulario.php?id=<?php echo $id; ?>" enctype="multipart/form-data">
            <input type="hidden" name="id" value="<?php echo $formulario['id']; ?>">

            <?php if ($firma_usuario): ?>
                <p>Ya existe una firma asociada a su cuenta. Se usará esta firma de forma predeterminada.</p>
                <img src="<?php echo $firma_usuario; ?>" alt="Firma actual">
            <?php else: ?>
                <p>Por favor, adjunte su firma para futuros formularios.</p>
            <?php endif; ?>

            <label for="firma">Subir nueva firma (opcional):</label>
            <input type="file" name="firma" id="firma">

            <label for="supervisor_observaciones">Observaciones:</label>
            <textarea name="supervisor_observaciones"><?php echo $formulario['supervisor_observaciones'] ?? ''; ?></textarea>

            <button type="submit">Guardar</button>
        </form>
    </div>
</body>
</html>
