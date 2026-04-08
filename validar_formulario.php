<?php
include 'conexion.php';

if (isset($_POST['responsable']) && isset($_POST['fecha']) && isset($_POST['area']) && isset($_POST['aseo_rutinario'])) {
    $responsable = $_POST['responsable'];
    $fecha = $_POST['fecha'];
    $areas = explode(',', $_POST['area']);
    $aseo_rutinario = $_POST['aseo_rutinario'];

    $exists = false;
    foreach ($areas as $area_id) {
        $sql_check = "SELECT COUNT(*) as count FROM formulario_parte1 WHERE responsable = ? AND fecha = ? AND area_id = ? AND aseo_rutinario = ?";
        $stmt_check = $conn->prepare($sql_check);
        $stmt_check->bind_param("isss", $responsable, $fecha, $area_id, $aseo_rutinario);
        $stmt_check->execute();
        $result_check = $stmt_check->get_result();
        $row_check = $result_check->fetch_assoc();
        
        if ($row_check['count'] >= 1) {
            $exists = true;
            break;
        }
    }

    echo json_encode(['exists' => $exists]);
} else {
    echo json_encode(['exists' => false]);
}

$conn->close();
?>