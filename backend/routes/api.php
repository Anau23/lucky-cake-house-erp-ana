<?php

/*
| Semua alamat API. Laravel otomatis menambahkan awalan /api,
| jadi Route::apiResource('products') = /api/products.
|
| apiResource membuat 5 alamat sekaligus:
|   GET /products, POST /products, GET /products/{id}, PUT /products/{id}, DELETE /products/{id}
*/

use App\Http\Controllers\BillController;
use App\Http\Controllers\BomController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DeliveryController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\ManufacturingOrderController;
use App\Http\Controllers\MaterialController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PurchaseOrderController;
use App\Http\Controllers\SalesOrderController;
use App\Http\Controllers\VendorController;
use Illuminate\Support\Facades\Route;

// ── Manufacturing (Tugas 2 sampai 5) ──
Route::apiResource('products', ProductController::class);
Route::apiResource('materials', MaterialController::class);
Route::apiResource('boms', BomController::class);
Route::apiResource('manufacturing-orders', ManufacturingOrderController::class);

// ── Purchase (Tugas 6 sampai 8) ──
Route::apiResource('vendors', VendorController::class);
Route::apiResource('purchase-orders', PurchaseOrderController::class);
Route::post('purchase-orders/{id}/receive', [PurchaseOrderController::class, 'receive']);
Route::apiResource('bills', BillController::class);
Route::post('bills/{id}/post', [BillController::class, 'post']);
Route::post('bills/{id}/payments', [BillController::class, 'payments']);

// ── Sales (Tugas 9 sampai 11) ──
Route::apiResource('customers', CustomerController::class);
Route::apiResource('sales-orders', SalesOrderController::class);
Route::get('deliveries', [DeliveryController::class, 'index']);
Route::get('deliveries/{id}', [DeliveryController::class, 'show']);
Route::post('deliveries/{id}/validate', [DeliveryController::class, 'validateDelivery']);
Route::apiResource('invoices', InvoiceController::class)->except('update');
Route::post('invoices/{id}/confirm', [InvoiceController::class, 'confirm']);
Route::post('invoices/{id}/payments', [InvoiceController::class, 'payments']);
