<?php
declare(strict_types=1);

if (!function_exists('app_base_path')) {
    function app_base_path(string $path = ''): string
    {
        $base = dirname(__DIR__);
        return $path === '' ? $base : $base . DIRECTORY_SEPARATOR . ltrim($path, DIRECTORY_SEPARATOR);
    }
}

if (!function_exists('load_env_file')) {
    function load_env_file(string $filePath): void
    {
        static $loaded = [];

        if (isset($loaded[$filePath]) || !is_file($filePath) || !is_readable($filePath)) {
            return;
        }

        $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                continue;
            }

            $parts = explode('=', $trimmed, 2);
            if (count($parts) !== 2) {
                continue;
            }

            $name = trim($parts[0]);
            $value = trim($parts[1]);

            if ($value !== '' && (
                (str_starts_with($value, '"') && str_ends_with($value, '"')) ||
                (str_starts_with($value, "'") && str_ends_with($value, "'"))
            )) {
                $value = substr($value, 1, -1);
            }

            if (getenv($name) === false) {
                putenv($name . '=' . $value);
                $_ENV[$name] = $value;
                $_SERVER[$name] = $value;
            }
        }

        $loaded[$filePath] = true;
    }
}

load_env_file(app_base_path('.env'));
load_env_file(app_base_path('.env.local'));

if (!function_exists('env_value')) {
    function env_value(string $key, ?string $default = null): ?string
    {
        $value = getenv($key);
        if ($value === false) {
            return $default;
        }

        return $value;
    }
}

if (!function_exists('app_config')) {
    function app_config(): array
    {
        static $config;

        if ($config !== null) {
            return $config;
        }

        $appEnv = env_value('APP_ENV', 'production') ?? 'production';
        $appDebug = filter_var(env_value('APP_DEBUG', 'false') ?? 'false', FILTER_VALIDATE_BOOLEAN);
        $rawOrigins = env_value('APP_ALLOWED_ORIGINS', '') ?? '';
        $allowedOrigins = array_values(array_filter(array_map('trim', explode(',', $rawOrigins))));

        $config = [
            'app_env' => $appEnv,
            'app_debug' => $appDebug,
            'app_url' => env_value('APP_URL', ''),
            'app_key' => env_value('APP_KEY', 'change-me'),
            'db' => [
                'host' => env_value('DB_HOST', 'localhost') ?? 'localhost',
                'database' => env_value('DB_DATABASE', '') ?? '',
                'username' => env_value('DB_USERNAME', '') ?? '',
                'password' => env_value('DB_PASSWORD', '') ?? '',
                'port' => (int) (env_value('DB_PORT', '3306') ?? '3306'),
                'charset' => env_value('DB_CHARSET', 'utf8mb4') ?? 'utf8mb4',
            ],
            'cors' => [
                'allowed_origins' => $allowedOrigins,
            ],
            'local_demo' => [
                'username' => env_value('LOCAL_DEMO_USERNAME', 'demo.dashboard') ?? 'demo.dashboard',
                'password' => env_value('LOCAL_DEMO_PASSWORD', 'demo1234') ?? 'demo1234',
                'role' => env_value('LOCAL_DEMO_ROLE', 'supervisor') ?? 'supervisor',
                'area' => env_value('LOCAL_DEMO_AREA', 'Biomedica') ?? 'Biomedica',
            ],
        ];

        return $config;
    }
}
