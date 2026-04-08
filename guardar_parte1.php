<?php
// Iniciar la sesión para poder acceder al token CSRF
session_start();

// --- MEJORA 2: MANEJO DE ERRORES PARA PRODUCCIÓN ---
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

// Incluir la conexión a la base de datos
include 'conexion.php'; 

// --- MEJORA 3: PROTECCIÓN CONTRA CSRF ---
// Verificamos que el token enviado desde el formulario coincida con el guardado en la sesión.
// Se usa hash_equals para una comparación segura contra ataques de temporización.
if (!isset($_POST['csrf_token']) || !isset($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])) {
    // Si los tokens no coinciden, se detiene la ejecución.
    error_log("Fallo de validación CSRF."); // Registra el intento para monitoreo
    die("Error de seguridad: La petición no ha podido ser validada. Por favor, recargue la página y envíe el formulario de nuevo.");
}

// Una vez usado, eliminamos el token de la sesión para que no pueda ser reutilizado.
unset($_SESSION['csrf_token']);


// Función para limpiar datos (ya la tenías y es excelente)
function limpiarDatos($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}

// Validar que todos los campos obligatorios están presentes
if (
    isset($_POST['fecha']) &&
    isset($_POST['responsable']) &&
    isset($_POST['area']) &&
    isset($_POST['aseo_rutinario']) &&
    isset($_POST['sede'])
) {
    // Recoger y limpiar los valores del formulario
    $fecha = limpiarDatos($_POST['fecha']);
    $responsable = (int) $_POST['responsable']; // Se convierte a entero, lo que es una buena sanitización
    $areas = $_POST['area']; // Es un array, se valida más adelante
    $aseo_rutinario = limpiarDatos($_POST['aseo_rutinario']);
    $sede_id = (int) $_POST['sede']; // Se convierte a entero
    $estado = 'PENDIENTE';

    // --- Toda tu lógica de validación de permisos y duplicados se mantiene, ¡es muy buena! ---

    // Validar que la fecha no sea futura
    if ($fecha > date('Y-m-d')) {
        echo "No está permitido llenar formularios para fechas futuras. Para cualquier ajuste, por favor, avise a su jefe inmediato.";
        $conn->close();
        exit;
    }

    // Obtener las áreas permitidas para el usuario (lógica original)
    $sql_areas = "SELECT area FROM usuarios WHERE id = ?";
    $stmt_areas = $conn->prepare($sql_areas);
    if ($stmt_areas === false) {
        error_log("Error en la preparación de la consulta de áreas: " . $conn->error);
        echo "Error al obtener áreas permitidas.";
        $conn->close();
        exit;
    }
    $stmt_areas->bind_param("i", $responsable);
    $stmt_areas->execute();
    $result_areas = $stmt_areas->get_result();
    $areas_permitidas_nombres = [];
    if ($row = $result_areas->fetch_assoc()) {
        $areas_permitidas_nombres = array_map('trim', explode(',', $row['area']));
    } else {
        echo "No se pudieron obtener las áreas permitidas para el usuario.";
        $stmt_areas->close();
        $conn->close();
        exit;
    }
    $stmt_areas->close();
    
    // Convertir nombres de áreas permitidas a IDs
    if (!empty($areas_permitidas_nombres)) {
        $placeholders = implode(',', array_fill(0, count($areas_permitidas_nombres), '?'));
        $sql_area_ids = "SELECT id FROM areas WHERE nombre_area IN ($placeholders)";
        $stmt_area_ids = $conn->prepare($sql_area_ids);
        $stmt_area_ids->bind_param(str_repeat('s', count($areas_permitidas_nombres)), ...$areas_permitidas_nombres);
        $stmt_area_ids->execute();
        $result_area_ids = $stmt_area_ids->get_result();
        $areas_permitidas_ids = [];
        while ($row_id = $result_area_ids->fetch_assoc()) {
            $areas_permitidas_ids[] = $row_id['id'];
        }
        $stmt_area_ids->close();
    } else {
        $areas_permitidas_ids = [];
    }

    // Validar que las áreas seleccionadas estén permitidas para el usuario
    $areas_no_permitidas = array_diff($areas, $areas_permitidas_ids);
    if (!empty($areas_no_permitidas)) {
        echo "Error: No tienes permiso para llenar el formulario en una o más de las áreas seleccionadas.";
        $conn->close();
        exit;
    }

    // Validar que el formulario no haya sido llenado para el mismo turno/fecha/área
    $sql_check = "SELECT COUNT(*) as count FROM formulario_parte1 WHERE responsable = ? AND fecha = ? AND area_id = ? AND aseo_rutinario = ?";
    $stmt_check = $conn->prepare($sql_check);
    foreach ($areas as $area_id) {
        $stmt_check->bind_param("isss", $responsable, $fecha, $area_id, $aseo_rutinario);
        $stmt_check->execute();
        $row_check = $stmt_check->get_result()->fetch_assoc();

        if ($row_check['count'] >= 1) {
            echo "El formulario ya ha sido llenado para el turno, fecha y al menos una de las áreas seleccionadas.";
            $stmt_check->close();
            $conn->close();
            exit;
        }
    }
    $stmt_check->close();

    // Insertar un registro por cada área seleccionada
    $sql_insert = "INSERT INTO formulario_parte1 (fecha, responsable, aseo_rutinario, area_id, sede_id, estado) VALUES (?, ?, ?, ?, ?, ?)";
    $stmt_insert = $conn->prepare($sql_insert);
    if ($stmt_insert === false) {
        error_log("Error en la preparación de la inserción: " . $conn->error);
        echo "Error al preparar la inserción de datos.";
        $conn->close();
        exit;
    }

    $conn->begin_transaction();
    try {
        foreach ($areas as $area_id) {
            $stmt_insert->bind_param("siiiss", $fecha, $responsable, $aseo_rutinario, $area_id, $sede_id, $estado);
            $stmt_insert->execute();
        }
        $conn->commit();
        echo "Formulario guardado correctamente.";
        // header("Location: formulario_parte1.php?exito=1"); // Redirigir a una página de éxito
    } catch (mysqli_sql_exception $exception) {
        $conn->rollback();
        error_log("Error en la transacción de inserción: " . $exception->getMessage());
        echo "Error al guardar el formulario.";
    }
    $stmt_insert->close();

} else {
    echo "Por favor, completa todos los campos obligatorios.";
}

$conn->close();
exit;
?>