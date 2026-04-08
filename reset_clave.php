<?php
session_start();
error_reporting(E_ALL);
ini_set('display_errors', 1);

include 'conexion.php';

/* =====================================================
   1) PROCESAR POST (UPDATE)
   ===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $user_id = intval($_POST['user_id'] ?? 0);
    $new_username = trim($_POST['new_username'] ?? '');
    $new_password = trim($_POST['new_password'] ?? '');
    $confirm_password = trim($_POST['confirm_password'] ?? '');

    if ($user_id <= 0) {
        $_SESSION['message'] = "Debe seleccionar un usuario válido.";
        header("Location: reset_clave.php");
        exit();
    }

    // Validación username duplicado
    if ($new_username !== '') {
        $stmt = $conn->prepare("SELECT id FROM usuarios WHERE username = ? AND id != ?");
        $stmt->bind_param("si", $new_username, $user_id);
        $stmt->execute();
        $stmt->store_result();

        if ($stmt->num_rows > 0) {
            $stmt->close();
            $_SESSION['message'] = "El nombre de usuario ya está en uso.";
            header("Location: reset_clave.php");
            exit();
        }

        $stmt->close();

        // Actualizar username
        $stmt = $conn->prepare("UPDATE usuarios SET username = ? WHERE id = ?");
        $stmt->bind_param("si", $new_username, $user_id);
        $stmt->execute();
        $stmt->close();
    }

    // Validar contraseña
    if ($new_password !== '') {
        if ($new_password !== $confirm_password) {
            $_SESSION['message'] = "Las contraseñas no coinciden.";
            header("Location: reset_clave.php");
            exit();
        }

        $hashed = password_hash($new_password, PASSWORD_BCRYPT);
        $stmt = $conn->prepare("UPDATE usuarios SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashed, $user_id);
        $stmt->execute();
        $stmt->close();
    }

    $_SESSION['message'] = "Datos actualizados exitosamente.";
    header("Location: reset_clave.php");
    exit();
}

/* =====================================================
   2) ENDPOINTS GET (AJAX)
   ===================================================== */
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    /* --- AUTOCOMPLETE: buscar usuarios --- */
    if (isset($_GET['query'])) {
        $query = trim($_GET['query']);
        $area_id = isset($_GET['area_id']) ? intval($_GET['area_id']) : null;

        $usuarioLogueado = strtolower($_SESSION['username'] ?? '');

        /* ==========================================================
            REGLA SUPERADMIN (sistemas):
            → Puede ver todos los usuarios
            → Ignora filtros de área
           ========================================================== */
        if ($usuarioLogueado === "sistemas") {

            $sql = "SELECT id, username, area, rol
                    FROM usuarios
                    WHERE username LIKE ?
                    ORDER BY username
                    LIMIT 50";

            $stmt = $conn->prepare($sql);
            $searchLike = "%$query%";
            $stmt->bind_param("s", $searchLike);

        } else {

            // Usuarios normales → solo su área
            $sql = "SELECT id, username, area, rol
                    FROM usuarios
                    WHERE area = ? AND username LIKE ?
                    ORDER BY username
                    LIMIT 50";

            $stmt = $conn->prepare($sql);
            $searchLike = "%$query%";
            $stmt->bind_param("is", $area_id, $searchLike);
        }

        $stmt->execute();
        $res = $stmt->get_result();

        $users = [];
        while ($r = $res->fetch_assoc()) {
            $users[] = $r;
        }

        echo json_encode($users);
        exit();
    }

    /* --- Validación de username duplicado --- */
    if (isset($_GET['check_username'])) {

        $name = trim($_GET['check_username']);
        $exclude_id = intval($_GET['exclude_id'] ?? 0);

        $stmt = $conn->prepare("SELECT id FROM usuarios WHERE username = ? AND id != ?");
        $stmt->bind_param("si", $name, $exclude_id);
        $stmt->execute();
        $stmt->store_result();
        $exists = $stmt->num_rows > 0;

        echo json_encode(['exists' => $exists]);
        exit();
    }
}

/* =====================================================
   3) HTML + FORM
   ===================================================== */

$areas = $conn->query("SELECT id, nombre_area FROM areas")->fetch_all(MYSQLI_ASSOC);

?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Gestión de Usuarios — Reseteo y Actualización</title>
<link rel="stylesheet" href="css/styles.css">

<style>
/* ---------- AUTOCOMPLETE ---------- */
.autocomplete-wrap { position: relative; }
.autocomplete-list {
    position: absolute;
    top: 100%; left: 0; right: 0;
    background: #fff;
    border: 1px solid #ddd;
    max-height: 260px;
    overflow-y: auto;
    z-index: 1000;
    border-radius: 5px;
}
.autocomplete-item {
    padding: 10px;
    cursor: pointer;
}
.autocomplete-item:hover { background: #eef4ff; }

/* ---------- USER PANEL ---------- */
.user-panel {
    background: #fff;
    border-left: 4px solid #0057b4;
    padding: 12px;
    margin: 12px 0;
    border-radius: 6px;
}
.row { margin-bottom: 6px; }
.badge {
    padding: 3px 8px;
    background: #eef4ff;
    border-radius: 6px;
    color: #0057b4;
    font-size: 13px;
}
.input-error { border-color: #d9534f !important; }
.small-note { font-size: 12px; color: #777; }

/* Mensaje superior */
.success-note {
    background: #d4edda;
    padding: 10px;
    border-radius: 6px;
    margin-bottom: 12px;
    color: #155724;
}
</style>
</head>

<body>

<div class="form-container">
    <a href="dashboard.php" class="btn" 
   style="display:inline-block; margin-bottom:15px; background:#0057b4; color:#fff; padding:8px 15px; border-radius:5px; text-decoration:none;">
    ← Volver al Dashboard
</a>

    
    <h2 style="text-align:center;">Gestión de Usuarios — Reseteo y Actualización</h2>

    <?php if (isset($_SESSION['message'])): ?>
        <div class="success-note"><?= htmlspecialchars($_SESSION['message']); ?></div>
        <?php unset($_SESSION['message']); ?>
    <?php endif; ?>

    <form id="user-form" method="POST">

        <div class="form-group">
            <label>Área</label>
            <select id="area">
                <option value="">Todas las áreas</option>
                <?php foreach ($areas as $a): ?>
                    <option value="<?= $a['id'] ?>"><?= htmlspecialchars($a['nombre_area']) ?></option>
                <?php endforeach; ?>
            </select>
        </div>

        <div class="form-group autocomplete-wrap">
            <label>Buscar usuario</label>
            <input type="text" id="user-search" placeholder="Escribe el nombre..." autocomplete="off">
            <input type="hidden" name="user_id" id="user_id">
            <div id="autocomplete" class="autocomplete-list" style="display:none;"></div>
            <div class="small-note">Haz clic en un usuario para seleccionarlo.</div>
        </div>

        <div id="user-panel" class="user-panel" style="display:none;">
            <div class="row"><strong>ID:</strong> <span id="panel-id"></span></div>
            <div class="row"><strong>Usuario:</strong> <span id="panel-username"></span></div>
            <div class="row"><strong>Área:</strong> <span id="panel-area"></span></div>
            <div class="row"><strong>Rol:</strong> <span id="panel-role" class="badge"></span></div>
        </div>

        <div class="form-group">
            <label>Nuevo nombre de usuario</label>
            <input type="text" id="new_username" name="new_username">
            <div id="username-check" class="small-note" style="display:none;"></div>
        </div>

        <div class="form-group">
            <label>Nueva contraseña</label>
            <input type="password" id="new_password" name="new_password">
        </div>

        <div class="form-group">
            <label>Confirmar contraseña</label>
            <input type="password" id="confirm_password" name="confirm_password">
        </div>

        <button type="submit">Actualizar datos</button>
    </form>

</div>

<script>
/* ===========================================
   FRONTEND AUTOCOMPLETE + PANEL
   =========================================== */
const userSearch = document.getElementById('user-search');
const areaSelect = document.getElementById('area');
const autocomplete = document.getElementById('autocomplete');
const userPanel = document.getElementById('user-panel');
const hidUserId = document.getElementById('user_id');
const panelId = document.getElementById('panel-id');
const panelUsername = document.getElementById('panel-username');
const panelArea = document.getElementById('panel-area');
const panelRole = document.getElementById('panel-role');
const newUsername = document.getElementById('new_username');
const usernameCheck = document.getElementById('username-check');

let lastToken = 0;

/* --- Eventos --- */
userSearch.addEventListener('focus', () => fetchUsers(userSearch.value));
userSearch.addEventListener('input', () => fetchUsers(userSearch.value));
areaSelect.addEventListener('change', () => fetchUsers(userSearch.value));

/* --- Fetch usuarios --- */
function fetchUsers(q='') {
    const token = ++lastToken;
    const areaId = areaSelect.value;

    fetch(`reset_clave.php?query=${encodeURIComponent(q)}&area_id=${encodeURIComponent(areaId)}`)
        .then(r => r.json())
        .then(list => {
            if (token !== lastToken) return;
            renderList(list);
        });
}

function renderList(list) {
    autocomplete.innerHTML = '';
    if (!list.length) {
        autocomplete.style.display = 'block';
        autocomplete.innerHTML = `<div class="autocomplete-item">No se encontraron usuarios</div>`;
        return;
    }
    list.forEach(u => {
        const div = document.createElement('div');
        div.className = 'autocomplete-item';
        div.textContent = `${u.username} (${u.rol})`;
        div.addEventListener('click', () => selectUser(u));
        autocomplete.appendChild(div);
    });
    autocomplete.style.display = 'block';
}

function selectUser(u) {
    userSearch.value = u.username;
    hidUserId.value = u.id;
    autocomplete.style.display = 'none';

    panelId.textContent = u.id;
    panelUsername.textContent = u.username;
    panelArea.textContent = getAreaName(u.area);
    panelRole.textContent = u.rol;
    userPanel.style.display = 'block';

    newUsername.value = u.username;
}

function getAreaName(id) {
    const opt = areaSelect.querySelector(`option[value="${id}"]`);
    return opt ? opt.textContent : id;
}

document.addEventListener('click', e => {
    if (!e.target.closest('.autocomplete-wrap')) autocomplete.style.display = 'none';
});

/* --- Validación en vivo de username duplicado --- */
let timer = null;
newUsername.addEventListener('input', () => {
    usernameCheck.style.display = 'none';
    newUsername.classList.remove('input-error');

    if (timer) clearTimeout(timer);

    timer = setTimeout(() => {
        const name = newUsername.value.trim();
        const exclude = hidUserId.value;

        if (!name) return;

        fetch(`reset_clave.php?check_username=${encodeURIComponent(name)}&exclude_id=${encodeURIComponent(exclude)}`)
            .then(r => r.json())
            .then(res => {
                usernameCheck.style.display = 'block';
                if (res.exists) {
                    usernameCheck.textContent = "El nombre ya existe.";
                    newUsername.classList.add('input-error');
                } else {
                    usernameCheck.textContent = "Disponible.";
                    usernameCheck.style.color = "#155724";
                }
            });

    }, 300);
});

/* --- Validación formulario --- */
document.getElementById('user-form').addEventListener('submit', e => {
    if (!hidUserId.value) {
        alert("Debes seleccionar un usuario.");
        e.preventDefault();
        return;
    }

    const p1 = document.getElementById('new_password').value;
    const p2 = document.getElementById('confirm_password').value;

    if (p1 !== '' && p1 !== p2) {
        alert("Las contraseñas no coinciden.");
        e.preventDefault();
        return;
    }

    if (newUsername.classList.contains('input-error')) {
        alert("El nombre de usuario ya está en uso.");
        e.preventDefault();
        return;
    }
});
</script>

</body>
</html>
