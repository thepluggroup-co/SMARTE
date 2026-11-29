<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('glomari_produits', function (Blueprint $table) {
            $table->uuid('id_smarte')->primary();
            $table->foreignId('product_id')->unique()->constrained('products')->cascadeOnDelete();
        });
        Schema::create('glomari_commandes', function (Blueprint $table) {
            $table->uuid('reference')->primary();
            $table->foreignId('order_id')->unique()->constrained('orders')->restrictOnDelete();
            $table->unsignedBigInteger('cart_id')->unique();
            $table->text('payload');
            $table->string('etat')->default('en_attente');
            $table->string('reference_smarte')->nullable()->unique();
            $table->string('statut_smarte')->nullable();
            $table->text('jeton_suivi')->nullable();
            $table->unsignedInteger('tentatives')->default(0);
            $table->timestamp('essayer_apres')->nullable();
            $table->timestamps();
            $table->index(['etat', 'essayer_apres']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('glomari_commandes');
        Schema::dropIfExists('glomari_produits');
    }
};
