<?php

namespace App\Http\Controllers;

use Illuminate\Validation\ValidationException;

abstract class Controller
{
    /**
     * Hentikan proses dan kirim pesan error ke frontend (HTTP 422).
     * Dipakai untuk aturan bisnis, contoh: "Hanya Bill Draft yang bisa di-Post."
     * Kalau dipanggil di dalam DB::transaction(), semua perubahan dibatalkan (rollback).
     */
    protected function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => [$message]]);
    }
}
