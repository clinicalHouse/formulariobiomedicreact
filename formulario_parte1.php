<?php
// --- MEJORA 3: INICIAR SESIÓN (NECESARIO PARA EL TOKEN CSRF) ---
// Debe ser la primera línea del archivo.
session_start();

/* ───────────────────────
   formulario_parte1.php
   ─────────────────────── */

// --- MEJORA 2: MANEJO DE ERRORES PARA PRODUCCIÓN ---
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);

/* 1. Conexión y Datos */
require_once 'conexion.php';
date_default_timezone_set('America/Bogota');
$hoy = date('Y-m-d');
$timestamp = date('Y-m-d H:i:s');

/* 2. Procesar envío del formulario (POST) */
$enviado_ok = false;
$error_msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // --- MEJORA 3: VERIFICACIÓN DEL TOKEN CSRF ---
    if (!isset($_POST['csrf_token']) || !isset($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'])) {
        $error_msg = "Error de seguridad. Por favor, intente enviar el formulario de nuevo.";
    } else {
        // El token es válido, procesamos el formulario.
        $fecha = $_POST['fecha'] ?? '';
        if ($fecha !== $hoy) {
            $error_msg = "La fecha debe ser la de hoy.";
        }

        $responsable = (int) ($_POST['responsable'] ?? 0);
        if ($responsable === 0) {
            $error_msg = "Debes seleccionar un responsable válido.";
        }

        if (empty($_POST['area'])) {
            $error_msg = "Debe seleccionar al menos un área.";
        }

        if (empty($error_msg)) {
            $sede_id = (int) $_POST['sede'];
            $turno = $_POST['aseo_rutinario'] ?? 'AM';
            $estado = 'PENDIENTE';
            $areas = $_POST['area'];

            $stmt = $conn->prepare(
                "INSERT INTO formulario_parte1 (fecha, responsable, aseo_rutinario, estado, area_id, created_at, sede_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
            );

            if ($stmt) {
                // Usar una transacción para asegurar que todos los registros se inserten o ninguno lo haga.
                $conn->begin_transaction();
                try {
                    foreach ($areas as $area_id) {
                        $area_id_int = (int) $area_id;
                        $stmt->bind_param('sissisi', $hoy, $responsable, $turno, $estado, $area_id_int, $timestamp, $sede_id);
                        $stmt->execute();
                    }
                    $conn->commit();
                    $enviado_ok = true;
                } catch (mysqli_sql_exception $exception) {
                    $conn->rollback();
                    error_log("Error en la transacción: " . $exception->getMessage());
                    $error_msg = "Ocurrió un error al guardar los datos.";
                }
                $stmt->close();
            } else {
                error_log("Error al preparar la consulta: " . $conn->error);
                $error_msg = "Ocurrió un error en la base de datos.";
            }
        }
    }
}

/* 3. Datos para los selects del formulario */
$sedes = $conn->query("SELECT id, nombre_sede FROM sedes")->fetch_all(MYSQLI_ASSOC);
$areas = $conn->query("SELECT id, nombre_area FROM areas")->fetch_all(MYSQLI_ASSOC);
$usuarios = $conn->query("SELECT id, username FROM usuarios WHERE rol='usuario'")->fetch_all(MYSQLI_ASSOC);

$conn->close();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Formulario moderno de registro de actividades de limpieza y desinfección para IPS Clinical House">
    <title>Formulario de Limpieza y Desinfección – Parte 1</title>
    
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    
    <style>
        :root {
            --primary: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
            --glass: rgba(59, 130, 246, 0.15);
            --glass-border: rgba(59, 130, 246, 0.25);
        }
        body {
            font-family: 'Inter', sans-serif;
            background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #0ea5e9 100%);
            background-size: 400% 400%;
            animation: gradientShift 15s ease infinite;
            min-height: 100vh;
            overflow-x: hidden;
        }
        @keyframes gradientShift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        .glass-morphism { background: var(--glass); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--glass-border); box-shadow: 0 8px 32px rgba(31, 38, 135, 0.37); }
        .modern-input { background: rgba(255, 255, 255, 0.9); border: 2px solid transparent; border-radius: 16px; padding: 16px 20px; font-size: 16px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); backdrop-filter: blur(10px); color: #1f2937; }
        .modern-input:focus { outline: none; background: rgba(255, 255, 255, 0.95); border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15), 0 8px 25px rgba(59, 130, 246, 0.2); transform: translateY(-2px); }
        .modern-label { position: absolute; left: 20px; top: 16px; color: #4b5563; font-size: 16px; font-weight: 500; pointer-events: none; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .modern-input:focus + .modern-label, .modern-input:not(:placeholder-shown) + .modern-label, .modern-input[type="date"] + .modern-label { top: -12px; left: 16px; font-size: 12px; font-weight: 600; padding: 0 8px; background: white; border-radius: 4px; color: #1e3a8a; }
        select.modern-input + .modern-label { top: -12px; left: 16px; font-size: 12px; font-weight: 600; padding: 0 8px; background: white; border-radius: 4px; color: #1e3a8a; }
        .modern-button { background: var(--primary); border: none; border-radius: 16px; padding: 18px 36px; color: white; font-size: 16px; font-weight: 600; cursor: pointer; transition: all 0.3s; }
        .modern-button:hover { transform: translateY(-3px); box-shadow: 0 15px 35px rgba(59, 130, 246, 0.4); }
        .checkbox-modern { display: flex; align-items: center; padding: 16px 20px; background: rgba(255, 255, 255, 0.8); border: 2px solid transparent; border-radius: 12px; cursor: pointer; transition: all 0.3s; }
        .checkbox-modern:hover { border-color: #3b82f6; transform: translateX(8px); }
        .custom-checkbox { width: 24px; height: 24px; border: 2px solid #d1d5db; border-radius: 6px; margin-right: 16px; position: relative; transition: all 0.3s; flex-shrink: 0; }
        .checkbox-modern input:checked ~ .custom-checkbox { background: var(--primary); border-color: #3b82f6; }
        .custom-checkbox::after { content: '✓'; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0); color: white; font-weight: bold; transition: transform 0.2s ease; }
        .checkbox-modern input:checked ~ .custom-checkbox::after { transform: translate(-50%, -50%) scale(1); }
        .radio-option { display: flex; align-items: center; padding: 16px 24px; background: rgba(255, 255, 255, 0.8); border: 2px solid transparent; border-radius: 12px; cursor: pointer; transition: all 0.3s; }
        .radio-option:hover { border-color: #3b82f6; transform: translateY(-2px); }
        .custom-radio { width: 20px; height: 20px; border: 2px solid #d1d5db; border-radius: 50%; margin-right: 12px; position: relative; transition: all 0.3s; flex-shrink: 0; }
        .radio-option input:checked ~ .custom-radio { border-color: #3b82f6; }
        .custom-radio::after { content: ''; position: absolute; top: 50%; left: 50%; width: 8px; height: 8px; border-radius: 50%; background: var(--primary); transform: translate(-50%, -50%) scale(0); transition: transform 0.2s ease; }
        .radio-option input:checked ~ .custom-radio::after { transform: translate(-50%, -50%) scale(1); }
        .autocomplete-modern { background: rgba(255, 255, 255, 0.95); backdrop-filter: blur(20px); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 16px; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1); overflow: hidden; }
        .autocomplete-item-modern { padding: 16px 20px; cursor: pointer; transition: all 0.2s ease; color: #1f2937; }
        .autocomplete-item-modern:hover { background: var(--primary); color: white; transform: translateX(8px); }
    </style>
</head>
<body class="text-gray-800">
    <div class="min-h-screen py-8 px-4 relative">
        <main class="max-w-4xl mx-auto">
            <div class="glass-morphism rounded-3xl p-6 sm:p-8 relative overflow-hidden">
                <header class="text-center mb-10">
                    <img src="images/logofinal.png" alt="IPS Clinical House Logo" class="mx-auto h-16 sm:h-20 mb-6">
                    <h1 class="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                        Formulario de Limpieza y Desinfección
                    </h1>
                    <p class="text-md sm:text-lg text-white/80 font-medium mt-2">Parte 1 - Registro de Actividades ✨</p>
                </header>

                <?php if ($enviado_ok): ?>
                <div class="mb-8 glass-morphism rounded-2xl p-6 text-center text-white">
                    <div class="text-2xl mb-2">🎉</div>
                    <div class="font-semibold">¡Formulario enviado correctamente!</div>
                </div>
                <?php endif; ?>
                
                <?php if (!empty($error_msg)): ?>
                <div class="mb-8 bg-gradient-to-r from-red-500 to-pink-500 rounded-2xl p-6 text-center text-white">
                    <div class="text-2xl mb-2">⚠️</div>
                    <div class="font-semibold"><?= htmlspecialchars($error_msg) ?></div>
                </div>
                <?php endif; ?>

                <?php if (!$enviado_ok): ?>
                <form id="cleaningForm" action="formulario_parte1.php" method="post" class="space-y-8">
                    
                    <div class="form-section">
                        <h2 class="text-xl sm:text-2xl font-bold text-white mb-6 flex items-center">📋 Información Básica</h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="relative">
                                <select id="sede" name="sede" class="modern-input w-full" required>
                                    <option value="" disabled selected>Seleccione una sede...</option>
                                    <?php foreach ($sedes as $sede): ?>
                                    <option value="<?= $sede['id'] ?>"><?= htmlspecialchars($sede['nombre_sede']) ?></option>
                                    <?php endforeach; ?>
                                </select>
                                <label for="sede" class="modern-label">Sede *</label>
                            </div>
                            <div class="relative">
                                <input type="date" id="fecha" name="fecha" class="modern-input w-full" value="<?= $hoy ?>" required>
                                <label for="fecha" class="modern-label">Fecha *</label>
                            </div>
                        </div>
                        <div class="relative mt-6 autocomplete-container">
                            <input type="text" id="responsable_search" class="modern-input w-full" placeholder=" " autocomplete="off" required>
                            <label for="responsable_search" class="modern-label">Buscar Responsable *</label>
                            <input type="hidden" id="responsable" name="responsable">
                            <div id="autocomplete-results" class="autocomplete-modern absolute top-full left-0 right-0 mt-2 hidden z-50 max-h-60 overflow-y-auto"></div>
                        </div>
                    </div>
                    
                    <div class="form-section">
                        <h2 class="text-xl sm:text-2xl font-bold text-white mb-6 flex items-center">🏥 Áreas a Limpiar</h2>
                        <div class="space-y-3">
                            <?php foreach ($areas as $area): ?>
                            <label class="checkbox-modern">
                                <input type="checkbox" name="area[]" value="<?= $area['id'] ?>" class="hidden">
                                <div class="custom-checkbox"></div>
                                <div class="checkbox-content font-medium text-gray-800"><?= htmlspecialchars($area['nombre_area']) ?></div>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </div>

                    <div class="form-section">
                        <h2 class="text-xl sm:text-2xl font-bold text-white mb-6 flex items-center">🕐 Turno</h2>
                        <div class="flex flex-col md:flex-row gap-4">
                            <label class="radio-option flex-1">
                                <input type="radio" name="aseo_rutinario" value="AM" class="hidden" required checked>
                                <div class="custom-radio"></div>
                                <div class="radio-content font-medium text-gray-800">🌅 Mañana (AM)</div>
                            </label>
                            <label class="radio-option flex-1">
                                <input type="radio" name="aseo_rutinario" value="PM" class="hidden" required>
                                <div class="custom-radio"></div>
                                <div class="radio-content font-medium text-gray-800">🌆 Tarde (PM)</div>
                            </label>
                        </div>
                    </div>
                    
                    <?php
                    // --- MEJORA 3: GENERACIÓN DEL TOKEN CSRF ---
                    // Generamos un nuevo token en cada carga del formulario.
                    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
                    ?>
                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token']) ?>">

                    <div class="pt-4">
                        <button type="submit" class="modern-button w-full text-lg">✨ Enviar Formulario</button>
                    </div>
                </form>
                <?php endif; ?>
            </div>
        </main>
    </div>

    <script>
        const usuarios = <?= json_encode($usuarios) ?>;
        
        // Autocompletado
        (function(){
            const inp = document.getElementById('responsable_search');
            const hid = document.getElementById('responsable');
            const res = document.getElementById('autocomplete-results');
            if (!inp) return;

            inp.addEventListener('input', () => {
                const query = inp.value.trim().toLowerCase();
                res.innerHTML = '';
                hid.value = ''; // Limpiar el ID si el usuario modifica el texto

                if (!query) {
                    res.classList.add('hidden');
                    return;
                }
                const filtered = usuarios.filter(u => u.username.toLowerCase().includes(query));
                if(filtered.length > 0){
                    filtered.forEach(u => {
                        const div = document.createElement('div');
                        div.className = 'autocomplete-item-modern';
                        div.textContent = u.username;
                        div.onclick = () => {
                            inp.value = u.username;
                            hid.value = u.id;
                            res.classList.add('hidden');
                        };
                        res.appendChild(div);
                    });
                    res.classList.remove('hidden');
                } else {
                    res.classList.add('hidden');
                }
            });
            document.addEventListener('click', e => {
                if (!e.target.closest('.autocomplete-container')) {
                    res.classList.add('hidden');
                }
            });
        })();

        // Validación de Formulario
        const form = document.getElementById('cleaningForm');
        if(form) {
            form.addEventListener('submit', function(event) {
                const areasChecked = document.querySelectorAll('input[name="area[]"]:checked').length;
                if (areasChecked === 0) {
                    alert('Por favor, seleccione al menos un área para limpiar.');
                    event.preventDefault();
                    return;
                }
                const responsableId = document.getElementById('responsable').value;
                if (!responsableId) {
                    alert('Por favor, seleccione un responsable válido de la lista.');
                    event.preventDefault();
                    return;
                }
            });
        }
    </script>
</body>
</html>