<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

require_once 'vendor/autoload.php'; // Esto cargará automáticamente TCPDF si fue instalado con Composer

$pdf = new TCPDF();
$pdf->AddPage();
$pdf->SetFont('Helvetica', '', 12);
$pdf->Write(0, 'Hola Mundo en PDF');
$pdf->Output('hello_world.pdf', 'D');
exit;
