<?php
include 'conexion.php';

$term = $_GET['term'];

$query = "SELECT id, username FROM usuarios WHERE rol = 'usuario' AND username LIKE ?";
$stmt = $conn->prepare($query);
$searchTerm = '%' . $term . '%';
$stmt->bind_param("s", $searchTerm);
$stmt->execute();
$result = $stmt->get_result();

$responsables = [];
while ($row = $result->fetch_assoc()) {
    $responsables[] = [
        'id' => $row['id'],
        'username' => $row['username']
    ];
}

$stmt->close();
$conn->close();

echo json_encode($responsables);
?>