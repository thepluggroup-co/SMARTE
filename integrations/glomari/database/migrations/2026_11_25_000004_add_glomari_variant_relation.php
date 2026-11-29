<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('glomari_produits', function (Blueprint $table) {
            $table->uuid('parent_smarte')->nullable()->index();
            $table->json('attributs')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('glomari_produits', function (Blueprint $table) {
            $table->dropIndex(['parent_smarte']);
            $table->dropColumn(['parent_smarte', 'attributs']);
        });
    }
};
