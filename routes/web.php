<?php

use App\Http\Controllers\AppController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ExportController;
use Illuminate\Support\Facades\Route;

Route::get('/', [AuthController::class, 'landing'])->name('landing');
Route::get('/verify/{code}', [DocumentController::class, 'verify'])->name('documents.verify');
Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
Route::post('/demo-login', [AuthController::class, 'demoSwitch'])->name('login.demo');
Route::post('/theme', [AppController::class, 'updateTheme'])->name('theme.update');

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    Route::get('/app', [AppController::class, 'dashboard'])->name('app.home');
    Route::get('/workspace', [AppController::class, 'workspace'])->name('app.workspace');

    Route::get('/purchase-orders', [AppController::class, 'purchaseOrders'])->name('po.index');
    Route::post('/purchase-orders', [AppController::class, 'storePurchaseOrder'])->name('po.store');
    Route::post('/purchase-orders/{purchaseOrder}/duplicate', [AppController::class, 'duplicatePurchaseOrder'])->name('po.duplicate');
    Route::post('/purchase-orders/{purchaseOrder}/convert-to-po', [AppController::class, 'convertPrToPo'])->name('po.convert');
    Route::post('/purchase-orders/{purchaseOrder}/revise', [AppController::class, 'revisePurchaseOrder'])->name('po.revise');
    Route::get('/purchase-orders/{purchaseOrder}/print', [DocumentController::class, 'printPo'])->name('po.print');

    Route::get('/approvals', [AppController::class, 'approvals'])->name('approvals.index');
    Route::post('/approvals/{approval}/decide', [AppController::class, 'decideApproval'])->name('approvals.decide');

    Route::get('/receiving', [AppController::class, 'receiving'])->name('receiving.index');
    Route::post('/receipts/scan-ocr', [AppController::class, 'scanReceiptOcr'])->name('receipts.ocr');
    Route::post('/cash-advances', [AppController::class, 'storeCashAdvance'])->name('kasbon.store');
    Route::post('/purchase-orders/{purchaseOrder}/receipts', [AppController::class, 'storeReceipt'])->name('receipts.store');
    Route::get('/receipts/{receipt}/print', [DocumentController::class, 'printReceipt'])->name('receipts.print');
    Route::post('/purchase-orders/{purchaseOrder}/daily-logs', [AppController::class, 'storeDailyLog'])->name('daily-logs.store');

    Route::get('/finance', [AppController::class, 'finance'])->name('finance.index');
    Route::post('/invoices/{invoice}/pay', [AppController::class, 'payInvoice'])->name('invoices.pay');
    Route::post('/reminders', [AppController::class, 'sendReminder'])->name('reminders.store');
    Route::get('/exports/{type}', [ExportController::class, 'download'])->name('exports.download');

    Route::get('/vendors', [AppController::class, 'vendors'])->name('vendors.index');
    Route::post('/vendors', [AppController::class, 'storeVendor'])->name('vendors.store');

    Route::get('/catalog', [AppController::class, 'catalog'])->name('catalog.index');

    Route::get('/policy', [AppController::class, 'policy'])->name('policy.index');
    Route::post('/policy', [AppController::class, 'updatePolicy'])->name('policy.update');
    Route::post('/onboarding/company', [AppController::class, 'updateCompanyProfile'])->name('company.update');
});
