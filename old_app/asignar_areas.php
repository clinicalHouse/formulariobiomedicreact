<?php
session_start();

// Verificar si el usuario es un administrador o un rol con permiso para asignar áreas
if (!isset($_SESSION['rol']) || $_SESSION['rol'] != 'supervisor') {
    die('Acceso denegado');
}

// Conexión a la base de datos
$servername = "localhost";
$username = "u528159717_biomedica";
$password = "Sistemas24@";
$dbname = "u528159717_formulariobiom";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error) {
    die("Error en la conexión: " . $conn->connect_error);
}

// Obtener la lista de supervisores
$supervisores = $conn->query("SELECT id, username FROM usuarios WHERE rol = 'supervisor'");

// Obtener la lista de áreas
$areas = $conn->query("SELECT id, nombre_area FROM areas");

// Procesar el formulario de asignación de áreas
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $supervisor_id = $_POST['supervisor_id'];
    $areas_asignadas = $_POST['areas'];

    // Eliminar las áreas previamente asignadas
    $conn->query("DELETE FROM supervisor_areas WHERE supervisor_id = $supervisor_id");

    // Asignar nuevas áreas
    foreach ($areas_asignadas as $area_id) {
        $stmt = $conn->prepare("INSERT INTO supervisor_areas (supervisor_id, area_id) VALUES (?, ?)");
        $stmt->bind_param("ii", $supervisor_id, $area_id);
        $stmt->execute();
        $stmt->close();
    }

    echo "Áreas asignadas exitosamente.";
}

$conn->close();
?>

<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Asignar Áreas a Supervisores</title>
</head>
<body>
    <h2>Asignar Áreas a Supervisores</h2>
    <form method="post" action="">
        <label for="supervisor_id">Seleccione un Supervisor:</label>
        <select name="supervisor_id" id="supervisor_id" required>
            <?php while ($row = $supervisores->fetch_assoc()): ?>
                <option value="<?php echo $row['id']; ?>"><?php echo $row['username']; ?></option>
            <?php endwhile; ?>
        </select>
        <br><br>

        <label>Seleccione Áreas:</label><br>
        <?php while ($row = $areas->fetch_assoc()): ?>
            <input type="checkbox" name="areas[]" value="<?php echo $row['id']; ?>">
            <?php echo $row['nombre_area']; ?><br>
        <?php endwhile; ?>
        <br>
        <button type="submit">Asignar Áreas</button>
    </form>
</body>
</html>
