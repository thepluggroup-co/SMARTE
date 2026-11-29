<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('glomari_categories', function (Blueprint $table) {
            $table->uuid('id_smarte')->primary();
            $table->foreignId('category_id')->unique()->constrained('categories')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('glomari_categories');
    }
};
